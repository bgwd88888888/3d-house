/** 地面材质：院内草土细节、碎石车辙，向外过渡为带树篱分界的田野。 */
import * as THREE from "three";
import { GROUND_GLSL, LANE_POINTS } from "@/lib/cottage/terrain";
import type { SharedUniforms } from "@/lib/cottage/grass";

export type GroundTextures = {
  grass: THREE.Texture;
  grassNormal: THREE.Texture;
  soil: THREE.Texture;
  soilNormal: THREE.Texture;
  gravel: THREE.Texture;
  gravelNormal: THREE.Texture;
};

const laneGlsl = LANE_POINTS.slice(1).map(([bx, bz], i) => {
  const [ax, az] = LANE_POINTS[i];
  return `d = min(d, segment(p, vec2(${ax.toFixed(2)}, ${az.toFixed(2)}), vec2(${bx.toFixed(2)}, ${bz.toFixed(2)})));`;
}).join("\n");

export function createGroundMaterial(shared: SharedUniforms, textures: GroundTextures) {
  const material = new THREE.MeshStandardMaterial({ roughness: 0.95, metalness: 0, envMapIntensity: 1 });
  material.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, shared, {
      tGrass: { value: textures.grass },
      tGrassNormal: { value: textures.grassNormal },
      tSoil: { value: textures.soil },
      tSoilNormal: { value: textures.soilNormal },
      tGravel: { value: textures.gravel },
      tGravelNormal: { value: textures.gravelNormal },
    });
    shader.vertexShader = shader.vertexShader
      .replace("#include <common>", "#include <common>\nvarying vec3 vGround;")
      .replace("#include <begin_vertex>", "#include <begin_vertex>\nvGround = (modelMatrix * vec4(position, 1.0)).xyz;");
    shader.fragmentShader = shader.fragmentShader
      .replace("#include <common>", /* glsl */ `#include <common>
        varying vec3 vGround;
        uniform sampler2D tGrass, tGrassNormal, tSoil, tSoilNormal, tGravel, tGravelNormal;
        ${GROUND_GLSL}
        vec3 groundNormal = vec3(0.0, 1.0, 0.0);
        float groundRough = 0.95;
        // 两份不同朝向的取样按噪声混合，消除贴图重复。
        vec4 untiled(sampler2D map, vec2 wp, float meters, float blend) {
          vec2 a = wp / meters;
          vec2 b = mat2(0.8, -0.6, 0.6, 0.8) * wp / (meters * 1.37) + 0.37;
          return mix(texture2D(map, a), texture2D(map, b), blend);
        }
        float segment(vec2 p, vec2 a, vec2 b) {
          vec2 pa = p - a, ba = b - a;
          return length(pa - ba * clamp(dot(pa, ba) / dot(ba, ba), 0.0, 1.0));
        }
        float laneAt(vec2 p) { float d = 1e4; ${laneGlsl} return d; }
        // 田块：扭曲的格子各自取色，部分带收割或耕作的条纹。
        vec3 fieldAlbedo(vec2 wp, out float hedge) {
          vec2 p = wp * 0.0062 + vec2(gNoise(wp * 0.004), gNoise(wp * 0.004 + 40.0)) * 0.7;
          p = mat2(0.94, -0.34, 0.34, 0.94) * p;
          p.x += floor(p.y) * 0.37;
          vec2 id = floor(p), f = fract(p);
          float kind = gHash(id + 3.0), tone = gHash(id + 19.0);
          vec3 pasture = mix(vec3(0.075, 0.112, 0.024), vec3(0.115, 0.15, 0.036), tone);
          vec3 hay = mix(vec3(0.24, 0.205, 0.09), vec3(0.19, 0.18, 0.07), tone);
          vec3 crop = mix(vec3(0.055, 0.092, 0.024), vec3(0.09, 0.115, 0.03), tone);
          vec3 col = kind < 0.52 ? pasture : kind < 0.76 ? crop : hay;
          float angle = tone * 3.14;
          float rows = sin(dot(wp, vec2(cos(angle), sin(angle))) * 1.6);
          float fade = 1.0 - smoothstep(120.0, 420.0, length(wp - cameraPosition.xz));
          col *= 1.0 + rows * 0.09 * step(0.52, kind) * fade;
          vec2 edge = min(f, 1.0 - f) / 0.0062;
          hedge = 1.0 - smoothstep(1.6, 3.4, min(edge.x, edge.y) + (gNoise(wp * 0.3) - 0.5) * 2.0);
          return col;
        }
      `)
      .replace("#include <map_fragment>", /* glsl */ `
        {
          vec2 wp = vGround.xz;
          float camDist = distance(vGround, cameraPosition);
          vec4 cover = groundCoverAt(wp);
          float yardR = length(wp - vec2(3.0, 3.5));
          float far = smoothstep(34.0, 90.0, yardR);
          float blend = smoothstep(0.35, 0.65, gNoise(wp * 0.55));

          vec3 grassTex = untiled(tGrass, wp, 1.7, blend).rgb;
          float grain = dot(grassTex, vec3(0.3, 0.6, 0.1)) / 0.19;
          vec3 grass = grassAlbedo(groundTonesAt(wp), cover.b) * mix(clamp(grain, 0.45, 1.8), 1.0, smoothstep(14.0, 70.0, camDist));
          // 近处有立体草叶覆盖，其下的地面应是阴暗的草根与枯叶；远处换回草面平均亮度。
          float under = mix(0.62, 1.08, smoothstep(12.0, 46.0, camDist));
          grass *= under;
          grass = mix(grass, vec3(0.085, 0.066, 0.034), (1.0 - smoothstep(3.0, 14.0, camDist)) * 0.35);

          if (far > 0.0) {
            float hedge = 0.0;
            vec3 field = fieldAlbedo(wp, hedge);
            field *= 0.82 + 0.36 * gFbm(wp * 0.05);
            // 中景草面的草丛起伏，再远则融进空气里。
            float tuft = gNoise(wp * 1.7) * 0.5 + gNoise(wp * vec2(4.1, 3.3)) * 0.5;
            field *= mix(1.0, 0.62 + 0.76 * tuft, 1.0 - smoothstep(90.0, 320.0, camDist));
            field = mix(field, vec3(0.022, 0.036, 0.012), hedge * 0.9);
            grass = mix(grass, field * 1.1, far);
          }

          vec4 soilTex = untiled(tSoil, wp, 1.35, blend);
          vec3 soil = mix(vec3(dot(soilTex.rgb, vec3(0.4, 0.5, 0.1))), soilTex.rgb, 0.25) * vec3(0.98, 0.84, 0.62) * mix(0.75, 1.25, gFbm(wp * 1.3));
          soil = mix(soil, vec3(0.095, 0.07, 0.045), 0.3);
          vec4 gravelTex = untiled(tGravel, wp, 1.9, blend);
          vec3 gravel = gravelTex.rgb * vec3(0.92, 0.84, 0.7) * mix(0.8, 1.15, gFbm(wp * 0.8 + 5.0));

          float soilW = smoothstep(0.32, 0.62, cover.g + (gNoise(wp * 7.0) - 0.5) * 0.35);
          float gravelW = smoothstep(0.3, 0.6, cover.a + (gNoise(wp * 5.0 + 9.0) - 0.5) * 0.4);
          // 遮罩窗口之外的乡道单独按线段计算。
          if (yardR > 34.0 && yardR < 420.0) {
            float lane = laneAt(wp);
            float rut = 1.0 - smoothstep(0.32, 0.75, abs(lane - 0.75) + (gNoise(wp * 1.5) - 0.5) * 0.4);
            gravelW = max(gravelW, mix(rut, 1.0 - smoothstep(0.9, 1.7, lane), smoothstep(40.0, 110.0, camDist)) * smoothstep(33.0, 36.0, yardR));
          }
          diffuseColor.rgb = mix(mix(grass, soil, soilW), gravel, gravelW);

          vec3 ng = untiled(tGrassNormal, wp, 1.7, blend).xyz * 2.0 - 1.0;
          vec3 ns = untiled(tSoilNormal, wp, 1.35, blend).xyz * 2.0 - 1.0;
          vec3 nr = untiled(tGravelNormal, wp, 1.9, blend).xyz * 2.0 - 1.0;
          vec3 n = mix(mix(ng * vec3(0.9, 0.9, 1.0), ns * vec3(1.2, 1.2, 1.0), soilW), nr * vec3(1.15, 1.15, 1.0), gravelW);
          n.xy *= 1.0 - smoothstep(10.0, 60.0, camDist);
          groundNormal = normalize(vec3(n.x, n.z, -n.y));
          groundRough = mix(mix(0.93, 0.97, soilW), 0.88, gravelW);
        }
      `)
      .replace("#include <roughnessmap_fragment>", "float roughnessFactor = groundRough;")
      .replace("#include <normal_fragment_maps>", /* glsl */ `
        {
          // 地形法线叠加切线扰动；世界系与视图系之间只差视图旋转。
          vec3 perturb = (viewMatrix * vec4(groundNormal - vec3(0.0, 1.0, 0.0), 0.0)).xyz;
          normal = normalize(normal + perturb);
        }
      `);
  };
  material.customProgramCacheKey = () => "cottage-ground";
  return material;
}
