/** 小屋材质：石墙、旧木、陶瓦与带室内视差的窗玻璃。风化全部按世界坐标计算，不增加贴图。 */
import * as THREE from "three";
import { HOUSE } from "@/lib/cottage/house";

export type HouseTextures = {
  stone: THREE.Texture;
  stoneNormal: THREE.Texture;
  stoneArm: THREE.Texture;
  ashlar: THREE.Texture;
  ashlarNormal: THREE.Texture;
  wood: THREE.Texture;
  woodNormal: THREE.Texture;
};

export type HouseUniforms = {
  /** 0 为白天，1 为室内亮灯。 */
  uLamps: { value: number };
  /** 白天照进室内的散射光，随天气变化。 */
  uInterior: { value: number };
};

const NOISE_GLSL = /* glsl */ `
  varying vec3 vWorldPoint;
  float wHash(vec3 p) {
    p = fract(p * 0.1031);
    p += dot(p, p.zyx + 31.32);
    return fract((p.x + p.y) * p.z);
  }
  float wNoise(vec3 p) {
    vec3 i = floor(p), f = fract(p);
    f = f * f * (3.0 - 2.0 * f);
    return mix(
      mix(mix(wHash(i), wHash(i + vec3(1, 0, 0)), f.x), mix(wHash(i + vec3(0, 1, 0)), wHash(i + vec3(1, 1, 0)), f.x), f.y),
      mix(mix(wHash(i + vec3(0, 0, 1)), wHash(i + vec3(1, 0, 1)), f.x), mix(wHash(i + vec3(0, 1, 1)), wHash(i + vec3(1, 1, 1)), f.x), f.y), f.z);
  }
  float wFbm(vec3 p) { return wNoise(p) * 0.55 + wNoise(p * 2.1 + 7.0) * 0.29 + wNoise(p * 4.4 - 3.0) * 0.16; }
`;

/** 在取色之后插入一段世界空间的风化着色；instanced 时一并处理实例矩阵。 */
export function weather<T extends THREE.MeshStandardMaterial>(material: T, key: string, color: string, rough = ""): T {
  material.onBeforeCompile = (shader) => {
    shader.vertexShader = shader.vertexShader
      .replace("#include <common>", "#include <common>\nvarying vec3 vWorldPoint;")
      .replace("#include <project_vertex>", /* glsl */ `#include <project_vertex>
        {
          vec4 point = vec4(transformed, 1.0);
          #ifdef USE_INSTANCING
            point = instanceMatrix * point;
          #endif
          vWorldPoint = (modelMatrix * point).xyz;
        }
      `);
    shader.fragmentShader = shader.fragmentShader
      .replace("#include <common>", `#include <common>\n${NOISE_GLSL}`)
      .replace("#include <color_fragment>", /* glsl */ `#include <color_fragment>
        vec3 wp = vWorldPoint;
        vec3 worldN = normalize(cross(dFdx(wp), dFdy(wp)));
        ${color}
      `)
      .replace("#include <roughnessmap_fragment>", `#include <roughnessmap_fragment>\n${rough}`);
  };
  material.customProgramCacheKey = () => `cottage-${key}`;
  return material;
}

const WALL_WEATHER = /* glsl */ `
  float broad = wFbm(wp * 0.55);
  float streak = wFbm(vec3(wp.x * 3.4, wp.y * 0.32, wp.z * 3.4));
  diffuseColor.rgb *= mix(vec3(0.82, 0.8, 0.78), vec3(1.12, 1.08, 1.0), smoothstep(0.25, 0.75, broad));
  // 檐口下常年淋不到雨、墙根返潮，两处都更深；中段有雨痕。
  float damp = 1.0 - smoothstep(0.05, 1.1, wp.y + (broad - 0.5) * 0.9);
  diffuseColor.rgb *= mix(vec3(1.0), vec3(0.56, 0.55, 0.47), damp * 0.85);
  float soot = smoothstep(${(HOUSE.eave - 1.1).toFixed(2)}, ${HOUSE.eave.toFixed(2)}, wp.y) * step(wp.y, ${(HOUSE.eave + 0.2).toFixed(2)});
  diffuseColor.rgb *= 1.0 - soot * 0.16 - smoothstep(0.55, 0.85, streak) * 0.2;
  float moss = smoothstep(0.52, 0.75, wFbm(wp * 2.6 + 9.0) + damp * 0.22 + step(0.6, worldN.y) * 0.16);
  diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.105, 0.118, 0.045), moss * (damp * 0.4 + step(0.6, worldN.y) * 0.22));
  // 压顶与烟囱长灰白地衣。
  float lichen = smoothstep(0.62, 0.7, wFbm(wp * 13.0 + 21.0)) * smoothstep(${(HOUSE.eave - 0.2).toFixed(2)}, ${(HOUSE.ridge - 1).toFixed(2)}, wp.y);
  diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.44, 0.42, 0.33), lichen * 0.5);
`;

/** 混凝土贴图只取明暗细节，底色换成蜜色石灰岩，逐石略有深浅。 */
export const ASHLAR_TONE = /* glsl */ `
  float detail = dot(diffuseColor.rgb, vec3(0.333)) / 0.2;
  float block = wHash(floor(vWorldPoint * vec3(1.1, 2.6, 1.1)));
  diffuseColor.rgb = mix(vec3(0.5, 0.375, 0.215), vec3(0.6, 0.485, 0.31), block) * clamp(mix(0.6, detail, 0.55) + 0.2, 0.55, 1.35);
`;

export const ROOF_WEATHER = /* glsl */ `
  float grain = wNoise(wp * 46.0) * 0.6 + wNoise(wp * 110.0) * 0.4;
  float broad = wFbm(wp * vec3(0.7, 0.35, 0.7));
  float run = wFbm(vec3(wp.x * 2.6, wp.y * 0.3, wp.z * 0.3) + 4.0);
  diffuseColor.rgb *= mix(0.78, 1.18, grain) * mix(0.72, 1.16, smoothstep(0.25, 0.75, broad));
  diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.075, 0.066, 0.055), smoothstep(0.5, 0.78, run) * 0.5);
  float lichen = smoothstep(0.64, 0.7, wFbm(wp * 19.0 + 3.0));
  diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.42, 0.4, 0.3), lichen * 0.55);
  float gold = smoothstep(0.69, 0.74, wFbm(wp * 23.0 + 40.0));
  diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.42, 0.26, 0.05), gold * 0.5);
  // 北坡背阴，苔藓更厚。
  float moss = smoothstep(0.5, 0.72, wFbm(wp * 1.9 + 15.0) + (wp.z < 0.0 ? 0.13 : 0.0));
  diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.085, 0.1, 0.03), moss * mix(0.35, 0.9, grain) * 0.75);
`;

export const WOOD_WEATHER = /* glsl */ `
  // 常年日晒的橡木褪成灰褐，只在背阴处留一点暖色。
  float tone = dot(diffuseColor.rgb, vec3(0.3, 0.5, 0.2)) / 0.14;
  diffuseColor.rgb = mix(vec3(0.17, 0.125, 0.082), vec3(0.2, 0.178, 0.145), wFbm(wp * 2.3 + 5.0)) * clamp(tone, 0.35, 1.7);
  float broad = wFbm(wp * 1.6);
  diffuseColor.rgb *= mix(0.7, 1.15, broad);
  diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.2, 0.19, 0.165), smoothstep(0.45, 0.8, wFbm(wp * vec3(4.0, 0.8, 4.0))) * 0.45);
  diffuseColor.rgb *= mix(0.6, 1.0, smoothstep(0.1, 0.8, wp.y));
`;

const PAINT_WEATHER = /* glsl */ `
  float broad = wFbm(wp * 3.1);
  diffuseColor.rgb *= mix(0.84, 1.05, broad);
  float worn = smoothstep(0.7, 0.78, wFbm(wp * vec3(17.0, 9.0, 17.0)));
  diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.2, 0.16, 0.115), worn * 0.55);
`;

/** 窗后的房间用射线与盒体求交得到，不需要真实的室内几何。 */
function glassMaterial(uniforms: HouseUniforms): THREE.MeshStandardMaterial {
  const material = new THREE.MeshStandardMaterial({ color: "#05070a", roughness: 0.03, metalness: 0, envMapIntensity: 2.2 });
  material.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, uniforms);
    shader.vertexShader = shader.vertexShader
      .replace("#include <common>", /* glsl */ `#include <common>
        attribute vec4 pane;
        attribute vec2 room;
        varying vec4 vPane;
        varying vec2 vRoom;
        varying vec3 vRay;
      `)
      .replace("#include <project_vertex>", /* glsl */ `#include <project_vertex>
        {
          vec3 n = normalize(vec3(normal.x, 0.0, normal.z));
          n = abs(n.x) > abs(n.z) ? vec3(sign(n.x), 0.0, 0.0) : vec3(0.0, 0.0, sign(n.z));
          vec3 u = cross(vec3(0.0, 1.0, 0.0), n);
          vec3 ray = (modelMatrix * vec4(transformed, 1.0)).xyz - cameraPosition;
          vRay = vec3(dot(ray, u), ray.y, dot(ray, n));
          vPane = pane;
          vRoom = room;
        }
      `);
    shader.fragmentShader = shader.fragmentShader
      .replace("#include <common>", /* glsl */ `#include <common>
        varying vec4 vPane;
        varying vec2 vRoom;
        varying vec3 vRay;
        uniform float uLamps, uInterior;
        float rHash(float n) { return fract(sin(n * 91.7) * 43758.5453); }
        vec3 roomRadiance() {
          float seed = vRoom.x;
          vec3 ray = normalize(vRay);
          ray.z = min(ray.z, -0.02);
          vec2 half2 = vPane.zw * 0.5;
          vec3 from = vec3(vPane.xy, 0.0);
          // 布帘挂在窗后 0.12 米，两侧收拢，带褶皱。
          vec2 veil = from.xy + ray.xy * (0.12 / -ray.z);
          float cover = 0.27 + 0.2 * rHash(seed + 1.3);
          float side = half2.x - abs(veil.x);
          float drape = vPane.z * cover * (0.72 + 0.28 * smoothstep(-half2.y, half2.y, veil.y));
          vec3 cloth = mix(vec3(0.62, 0.57, 0.47), vec3(0.5, 0.42, 0.34), rHash(seed + 4.0));
          float fold = 0.62 + 0.38 * sin(veil.x * 82.0 + sin(veil.y * 3.0 + seed) * 1.1);
          vec3 day = cloth * fold * uInterior * 1.35;
          vec3 night = cloth * vec3(1.0, 0.5, 0.16) * fold * 0.95 * uLamps;
          if (side < drape) return day + night;
          // 房间盒：宽于窗洞，进深 3.4 米。
          vec3 lo = vec3(-half2.x - 1.1, vRoom.y > 0.5 ? -1.0 : -1.55, -3.4);
          vec3 hi = vec3(half2.x + 1.0, half2.y + 0.42, 0.0);
          vec3 t = mix((lo - from) / ray, (hi - from) / ray, step(0.0, ray));
          t.z = lo.z / ray.z;
          float hit = min(t.x, min(t.y, t.z));
          vec3 at = from + ray * hit;
          vec3 wall = mix(vec3(0.52, 0.47, 0.38), vec3(0.4, 0.44, 0.4), rHash(seed + 2.0));
          vec3 surface = wall;
          if (hit == t.y) surface = ray.y < 0.0 ? vec3(0.23, 0.145, 0.085) * (0.8 + 0.2 * step(0.06, fract(at.x * 6.0))) : vec3(0.6, 0.57, 0.5) * (0.55 + 0.45 * step(0.2, fract(at.x * 1.6)));
          else if (hit == t.z) {
            // 后墙：画框、柜子与书架剪影。
            vec2 q = at.xy - vec2((rHash(seed) - 0.5) * 1.2, 0.18);
            float frame = max(abs(q.x) - 0.34, abs(q.y) - 0.25);
            if (frame < 0.0) surface = frame > -0.035 ? vec3(0.2, 0.12, 0.05) : mix(vec3(0.16, 0.2, 0.16), vec3(0.36, 0.33, 0.24), smoothstep(-0.1, 0.12, q.y + sin(q.x * 9.0) * 0.03));
            float shelf = max(abs(at.x - (rHash(seed + 8.0) - 0.5) * 2.0) - 0.75, at.y + 0.42);
            if (shelf < 0.0) surface = vec3(0.17, 0.1, 0.055) * (0.55 + 0.7 * rHash(floor(at.x * 17.0) + floor(at.y * 3.4) * 31.0));
          }
          float depth = -at.z;
          float falloff = 1.0 / (1.0 + depth * depth * 0.55);
          vec3 lamp = vec3((rHash(seed + 6.0) - 0.5) * 1.1, 0.05, -1.7);
          float glow = 1.0 / (0.35 + dot(at - lamp, at - lamp));
          vec3 light = vec3(uInterior) * mix(0.3, 1.0, falloff) + vec3(1.0, 0.5, 0.17) * glow * 2.1 * uLamps;
          vec3 result = surface * light;
          // 台灯灯罩直接可见。
          vec3 toLamp = lamp - from;
          float along = dot(toLamp, ray);
          vec3 miss = from + ray * along - lamp;
          float shade = max(abs(miss.x) - 0.15 + miss.y * 0.25, abs(miss.y) - 0.13);
          if (along < hit && shade < 0.0) result = vec3(0.6, 0.52, 0.38) * uInterior + vec3(1.0, 0.63, 0.28) * 5.0 * uLamps;
          return result;
        }
      `)
      .replace("#include <emissivemap_fragment>", "totalEmissiveRadiance += roomRadiance();");
  };
  material.customProgramCacheKey = () => "cottage-glass";
  return material;
}

export function createHouseMaterials(textures: HouseTextures, uniforms: HouseUniforms) {
  const wood = { map: textures.wood, normalMap: textures.woodNormal };
  return {
    stone: weather(new THREE.MeshStandardMaterial({
      map: textures.stone,
      normalMap: textures.stoneNormal,
      normalScale: new THREE.Vector2(1.15, 1.15),
      aoMap: textures.stoneArm,
      roughnessMap: textures.stoneArm,
    }), "wall", WALL_WEATHER),
    ashlar: weather(new THREE.MeshStandardMaterial({
      map: textures.ashlar,
      color: "#ffffff",
      normalMap: textures.ashlarNormal,
      normalScale: new THREE.Vector2(0.75, 0.75),
      roughness: 0.92,
    }), "ashlar", ASHLAR_TONE + WALL_WEATHER),
    paint: weather(new THREE.MeshStandardMaterial({
      color: "#d9d6c4", normalMap: textures.woodNormal, normalScale: new THREE.Vector2(0.18, 0.18), roughness: 0.52,
    }), "paint", PAINT_WEATHER),
    door: weather(new THREE.MeshStandardMaterial({
      color: "#4b625a", normalMap: textures.woodNormal, normalScale: new THREE.Vector2(0.4, 0.4), roughness: 0.5,
    }), "paint", PAINT_WEATHER),
    oak: weather(new THREE.MeshStandardMaterial({
      ...wood, color: "#ffffff", normalScale: new THREE.Vector2(0.9, 0.9), roughness: 0.86,
    }), "oak", WOOD_WEATHER),
    iron: new THREE.MeshStandardMaterial({ color: "#24272a", roughness: 0.55, metalness: 0.35 }),
    clay: weather(new THREE.MeshStandardMaterial({ color: "#a8623f", roughness: 0.9 }), "clay", ROOF_WEATHER),
    lead: new THREE.MeshStandardMaterial({ color: "#6d7175", roughness: 0.62, metalness: 0.3 }),
    dark: new THREE.MeshStandardMaterial({ color: "#191512", roughness: 1 }),
    glass: glassMaterial(uniforms),
    tile: weather(new THREE.MeshStandardMaterial({ color: "#ffffff", roughness: 0.88 }), "roof", ROOF_WEATHER),
  };
}
