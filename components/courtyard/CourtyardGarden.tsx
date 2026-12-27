"use client";

/** 院中水石与陈设：假山、锦鲤池、荷花缸、石桌凳与日用杂物。 */
import { useTexture } from "@react-three/drei";
import { useFrame, useThree } from "@react-three/fiber";
import { useEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import { LEAF_TRANSLUCENCY } from "@/lib/cottage/foliage";
import { WIND_GLSL, type SharedUniforms } from "@/lib/cottage/grass";
import { seeded } from "@/lib/cottage/random";
import { prepareTiledTextures } from "@/lib/cottage/textures";
import { useCourtyardMaterials } from "@/components/courtyard/CourtyardMaterials";
import { COMPOUND, KOI_POND, YARD_TREES } from "@/lib/courtyard/layout";
import { buildPond, koiGeometry, shoreRadius } from "@/lib/courtyard/pond";
import { buildProps, createWareTextures } from "@/lib/courtyard/props";
import { buildRockery } from "@/lib/courtyard/rockery";

const TEXTURES = {
  rock: "/textures/rock-023/Rock023_1K-JPG_Color.jpg",
  rockNormal: "/textures/rock-023/Rock023_1K-JPG_NormalGL.jpg",
  lake: "/textures/sword-flight/rock_face_03_diff.webp",
  lakeNormal: "/textures/sword-flight/rock_face_03_nor_gl.webp",
  waves: "/textures/waternormals.jpg",
};

const CROWNS = YARD_TREES.filter((tree) => tree.z < -23)
  .map(({ x, z, height, crown }) => `vec4(${x.toFixed(1)}, ${(height - crown * 0.8).toFixed(1)}, ${z.toFixed(1)}, ${crown.toFixed(1)})`);

/** 岩石、池底、水草共用的噪声。 */
const ROCK_NOISE = /* glsl */ `
  float gHash(vec3 p) {
    p = fract(p * 0.1031);
    p += dot(p, p.zyx + 31.32);
    return fract((p.x + p.y) * p.z);
  }
  float gNoise(vec3 p) {
    vec3 i = floor(p), f = fract(p);
    f = f * f * (3.0 - 2.0 * f);
    return mix(
      mix(mix(gHash(i), gHash(i + vec3(1, 0, 0)), f.x), mix(gHash(i + vec3(0, 1, 0)), gHash(i + vec3(1, 1, 0)), f.x), f.y),
      mix(mix(gHash(i + vec3(0, 0, 1)), gHash(i + vec3(1, 0, 1)), f.x), mix(gHash(i + vec3(0, 1, 1)), gHash(i + vec3(1, 1, 1)), f.x), f.y), f.z);
  }
  float gFbm(vec3 p) { return gNoise(p) * 0.55 + gNoise(p * 2.1 + 7.0) * 0.29 + gNoise(p * 4.4 - 3.0) * 0.16; }
`;

/** 池水吸收：越深越暗，红光先被吃掉；只在锦鲤池范围内生效。 */
const POND_ABSORB = /* glsl */ `
  vec3 pondAbsorb(vec3 wp) {
    vec2 d = (wp.xz - vec2(${KOI_POND.x.toFixed(2)}, ${KOI_POND.z.toFixed(2)})) / vec2(${(KOI_POND.radiusX + 0.6).toFixed(2)}, ${(KOI_POND.radiusZ + 0.6).toFixed(2)});
    float depth = max(0.0, ${KOI_POND.waterLevel.toFixed(2)} - wp.y) * step(dot(d, d), 1.0);
    return exp(-depth * vec3(2.6, 1.7, 2.3));
  }
`;

/** 三向投影的岩石材质：uv.x 为石质（0 太湖石、1 黄石），uv.y 为苔藓偏好。 */
function createRockMaterial(rock: THREE.Texture, rockNormal: THREE.Texture): THREE.MeshStandardMaterial {
  const material = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.92 });
  material.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, { tRock: { value: rock }, tRockNormal: { value: rockNormal } });
    shader.vertexShader = shader.vertexShader
      .replace("#include <common>", "#include <common>\nvarying vec3 vRockPoint;\nvarying vec3 vRockNormal;\nvarying vec2 vRock;")
      .replace("#include <begin_vertex>", /* glsl */ `#include <begin_vertex>
        vRockPoint = (modelMatrix * vec4(position, 1.0)).xyz;
        vRockNormal = normal;
        vRock = uv;
      `);
    shader.fragmentShader = shader.fragmentShader
      .replace("#include <common>", /* glsl */ `#include <common>
        varying vec3 vRockPoint;
        varying vec3 vRockNormal;
        varying vec2 vRock;
        uniform sampler2D tRock;
        uniform sampler2D tRockNormal;
        ${ROCK_NOISE}
        ${POND_ABSORB}
      `)
      .replace("#include <color_fragment>", /* glsl */ `
        vec3 wp = vRockPoint;
        vec3 axis = normalize(vRockNormal);
        vec3 share = pow(abs(axis), vec3(4.0));
        share /= share.x + share.y + share.z;
        float strata = vRock.x;
        vec3 rp = wp * mix(1.05, 0.62, strata);
        vec3 rockTex = texture2D(tRock, rp.zy).rgb * share.x + texture2D(tRock, rp.xz + 0.37).rgb * share.y + texture2D(tRock, rp.xy + 0.71).rgb * share.z;
        float grain = dot(rockTex, vec3(0.33)) / 0.19;
        float broad = gFbm(wp * 1.7);
        float fine = gFbm(wp * 9.0 + 3.0);
        float up = smoothstep(0.35, 0.85, axis.y + (fine - 0.5) * 0.5);
        // 太湖石青灰，凹处积尘发黑，雨水沿石面留下暗痕。
        vec3 pale = mix(vec3(0.15, 0.162, 0.168), vec3(0.33, 0.345, 0.345), smoothstep(0.25, 0.72, broad)) * mix(0.6, 1.2, saturate(grain * 0.6));
        float streak = gFbm(vec3(wp.x * 7.0, wp.y * 0.8, wp.z * 7.0));
        pale *= 1.0 - 0.5 * smoothstep(0.46, 0.78, streak);
        pale = mix(pale, vec3(0.2, 0.17, 0.125), 0.35 * smoothstep(0.52, 0.75, gFbm(wp * 3.3 + 11.0)));
        pale *= mix(0.72, 1.1, smoothstep(0.3, 0.65, fine));
        float gray = dot(rockTex, vec3(0.3, 0.5, 0.2));
        vec3 yellow = mix(vec3(gray) * vec3(0.98, 1.0, 1.0), rockTex, 0.55) * mix(0.62, 1.2, broad);
        diffuseColor.rgb = mix(pale, yellow, strata) * vColor.rgb;
        // 苔藓只长在朝上、近地与背阴的凹处，成片而不满铺。
        float shade = saturate(0.5 - axis.z * 0.5) * 0.14;
        float low = 1.0 - smoothstep(0.05, 0.8, wp.y);
        float turf = gFbm(wp * 26.0);
        float moss = smoothstep(0.6, 0.8, gFbm(wp * 2.3 + 5.0) * 0.8 + (turf - 0.5) * 0.34 + 0.12 + up * 0.07 + shade * 0.6 + low * 0.05 + (1.0 - vColor.r) * 0.1 + (vRock.y - 0.5) * 0.3);
        moss *= max(0.8 * up, 0.6 * low);
        diffuseColor.rgb = mix(diffuseColor.rgb, mix(vec3(0.014, 0.022, 0.006), vec3(0.075, 0.088, 0.022), turf) * (0.5 + 0.5 * vColor.r), moss * 0.9);
        float lichen = smoothstep(0.66, 0.74, gFbm(wp * 31.0 + 21.0)) * smoothstep(0.15, 0.5, wp.y);
        diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.34, 0.345, 0.3) * vColor.rgb, lichen * 0.4);
        // 水线上下的湿痕与藻色。
        vec3 absorb = pondAbsorb(wp);
        float inPond = step(length((wp.xz - vec2(${KOI_POND.x.toFixed(2)}, ${KOI_POND.z.toFixed(2)})) / vec2(${(KOI_POND.radiusX + 0.6).toFixed(2)}, ${(KOI_POND.radiusZ + 0.6).toFixed(2)})), 1.0);
        float wet = inPond * (1.0 - smoothstep(${(KOI_POND.waterLevel + 0.02).toFixed(2)}, ${(KOI_POND.waterLevel + 0.1).toFixed(2)}, wp.y + (fine - 0.5) * 0.06));
        diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * vec3(0.42, 0.45, 0.34), wet);
      `)
      .replace("#include <roughnessmap_fragment>", "#include <roughnessmap_fragment>\nroughnessFactor = mix(roughnessFactor, 0.35, wet * 0.8);")
      .replace("#include <normal_fragment_maps>", /* glsl */ `
        {
          vec2 a = texture2D(tRockNormal, rp.zy).xy - 0.5, c = texture2D(tRockNormal, rp.xz + 0.37).xy - 0.5, e = texture2D(tRockNormal, rp.xy + 0.71).xy - 0.5;
          vec3 bump = vec3(0.0, a.y, a.x) * share.x + vec3(c.x, 0.0, c.y) * share.y + vec3(e.x, e.y, 0.0) * share.z;
          float keep = mix(1.0, 0.45, moss) * 1.5;
          // 细小的麻坑，贴图给不出这一级起伏。
          float e0 = gFbm(wp * 24.0);
          bump += (e0 - vec3(gFbm(wp * 24.0 + vec3(0.35, 0, 0)), gFbm(wp * 24.0 + vec3(0, 0.35, 0)), gFbm(wp * 24.0 + vec3(0, 0, 0.35)))) * mix(0.55, 0.45, strata);
          normal = normalize((viewMatrix * vec4(normalize(axis + bump * keep), 0.0)).xyz);
        }
      `)
      .replace("#include <opaque_fragment>", "outgoingLight *= absorb;\n#include <opaque_fragment>");
  };
  material.customProgramCacheKey = () => "courtyard-rock";
  return material;
}

/** 环境贴图里只有天空；院墙、后罩房与树冠的倒影按后园尺寸求交补上。 */
const YARD_REFLECTION = /* glsl */ `
  vec3 yardReflection(vec3 p, vec3 r, vec3 sky, vec3 ambient, vec3 sunlight, vec3 toSun) {
    vec2 wall = mix(vec2(${(-COMPOUND.halfX + 0.44).toFixed(2)}, -36.4), vec2(${(COMPOUND.halfX - 0.44).toFixed(2)}, -22.3), step(0.0, r.xz));
    vec2 t = (wall - p.xz) / (r.xz + sign(r.xz) * 1e-4);
    bool side = t.x < t.y;
    vec3 hit = p + r * min(t.x, t.y);
    float eave = side ? 2.9 : r.z < 0.0 ? 3.2 : 4.4;
    float ridge = side ? 3.35 : r.z < 0.0 ? 5.7 : 7.0;
    vec3 n = side ? vec3(-sign(r.x), 0.0, 0.0) : vec3(0.0, 0.0, -sign(r.z));
    // 日头低时，倒座与院墙的影子会盖住对面墙身，倒影也得跟着暗。
    vec2 rim = mix(vec2(${(-COMPOUND.halfX).toFixed(2)}, -36.4), vec2(${COMPOUND.halfX.toFixed(2)}, -21.0), step(0.0, toSun.xz));
    vec2 climb = hit.y + max((rim - hit.xz) / (toSun.xz + sign(toSun.xz) * 1e-4), 0.0) * toSun.y;
    float open = smoothstep(-0.3, 0.3, climb.x - 3.35) * smoothstep(-0.3, 0.3, climb.y - (toSun.z > 0.0 ? 7.0 : 5.7));
    // 夕照经墙面漫反射后已不那么艳。
    sunlight = mix(vec3(dot(sunlight, vec3(0.2126, 0.7152, 0.0722))), sunlight, 0.6);
    vec3 lit = ambient * 0.5 + sunlight * max(dot(n, toSun), 0.0) * open;
    float bay = abs(fract(hit.x / 3.58 + 0.5) - 0.5);
    vec3 facade = mix(vec3(0.05, 0.02, 0.014), vec3(0.17, 0.15, 0.12), smoothstep(0.1, 0.16, bay) * step(1.2, hit.y));
    vec3 albedo = side || r.z > 0.0 ? vec3(0.15, 0.15, 0.145) : mix(vec3(0.16), facade, step(0.5, hit.y));
    albedo = mix(albedo, vec3(0.03), smoothstep(eave - 0.5, eave - 0.1, hit.y));
    albedo = mix(albedo, vec3(0.085, 0.09, 0.093), smoothstep(eave, eave + 0.12, hit.y));
    vec3 color = mix(albedo * RECIPROCAL_PI * lit, sky, smoothstep(ridge - 0.08, ridge + 0.08, hit.y));
    vec4 crowns[${CROWNS.length}] = vec4[](${CROWNS.join(", ")});
    for (int i = 0; i < ${CROWNS.length}; i += 1) {
      vec3 o = p - crowns[i].xyz;
      float b = dot(o, r), h = b * b - dot(o, o) + crowns[i].w * crowns[i].w;
      if (b > 0.0 || h < 0.0) continue;
      vec3 q = o - r * b;
      float leafy = smoothstep(0.42, 0.58, gFbm((q + crowns[i].xyz) * 2.4) + 0.32 * h / (crowns[i].w * crowns[i].w));
      color = mix(color, vec3(0.03, 0.045, 0.014) * RECIPROCAL_PI * (ambient * 0.7 + sunlight * 0.3), leafy);
    }
    return color;
  }
`;

/** 水面只负责反射与少量浑浊，水下物体各自按深度吸光；预乘透明度让反射不随浓淡衰减。 */
function createWaterMaterial(waves: THREE.Texture, shared: SharedUniforms): THREE.MeshStandardMaterial {
  const material = new THREE.MeshStandardMaterial({ color: new THREE.Color(0.026, 0.035, 0.022), roughness: 0.05, transparent: true });
  material.blending = THREE.CustomBlending;
  material.blendSrc = THREE.OneFactor;
  material.blendDst = THREE.OneMinusSrcAlphaFactor;
  material.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, { tWaves: { value: waves }, uTime: shared.uTime, uWind: shared.uWind });
    shader.vertexShader = shader.vertexShader
      .replace("#include <common>", "#include <common>\nvarying vec2 vPool;\nvarying vec3 vWater;")
      .replace("#include <begin_vertex>", "#include <begin_vertex>\nvPool = uv;\nvWater = (modelMatrix * vec4(position, 1.0)).xyz;");
    shader.fragmentShader = shader.fragmentShader
      .replace("#include <common>", "#include <common>\nvarying vec2 vPool;\nvarying vec3 vWater;\nuniform sampler2D tWaves;\nuniform float uTime;\nuniform float uWind;")
      .replace("#include <lights_pars_begin>", `#include <lights_pars_begin>\n${ROCK_NOISE}\n${YARD_REFLECTION}`)
      .replace("#include <normal_fragment_maps>", /* glsl */ `
        vec2 a = texture2D(tWaves, vWater.xz * 0.42 + vec2(0.012, 0.008) * uTime).xy;
        vec2 b = texture2D(tWaves, vWater.zx * 0.71 - vec2(0.009, 0.014) * uTime).xy;
        vec2 slope = (a + b - 1.0) * mix(0.03, 0.055, vPool.y) * (0.7 + 0.3 * uWind);
        normal = normalize((viewMatrix * vec4(slope.x, 1.0, slope.y, 0.0)).xyz);
      `)
      .replace("#include <opaque_fragment>", /* glsl */ `
        vec3 eye = normalize(vViewPosition);
        float fresnel = 0.02 + 0.98 * pow(1.0 - saturate(dot(normal, eye)), 5.0);
        // 缸里的水被缸沿与荷叶遮去大半天空。
        vec3 mirror = getIBLRadiance(eye, normal, 0.05) * mix(0.55, 1.0, vPool.y);
        #if NUM_DIR_LIGHTS > 0
          if (vPool.y > 0.5) {
            vec3 ray = inverseTransformDirection(reflect(-eye, normal), viewMatrix);
            ray.y = abs(ray.y);
            mirror = yardReflection(vWater, ray, mirror, iblIrradiance, directionalLights[0].color, inverseTransformDirection(directionalLights[0].direction, viewMatrix));
          }
        #endif
        outgoingLight = totalDiffuse * vPool.x + mirror * fresnel + reflectedLight.directSpecular;
        diffuseColor.a = 1.0 - (1.0 - fresnel) * (1.0 - vPool.x);
        #include <opaque_fragment>
      `);
  };
  material.customProgramCacheKey = () => "courtyard-water";
  return material;
}

/** 荷叶、荷花与书带草：叶脉在着色器里画，背光透亮；uv 约定见 pond.ts。 */
function createLeafMaterial(shared: SharedUniforms): THREE.MeshStandardMaterial {
  const material = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.62, side: THREE.DoubleSide });
  material.shadowSide = THREE.DoubleSide;
  material.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, { uTime: shared.uTime, uWind: shared.uWind });
    shader.vertexShader = shader.vertexShader
      .replace("#include <common>", `#include <common>\nvarying vec2 vLeaf;\nvarying vec3 vLeafPoint;\n${WIND_GLSL}`)
      .replace("#include <begin_vertex>", /* glsl */ `#include <begin_vertex>
        vLeaf = vec2(fract(uv.x), uv.y);
        vLeafPoint = position;
        float sway = uv.y > 4.0 ? uv.x : floor(uv.x) / 200.0;
        transformed.xz += windAt(position.xz, fract(position.x * 1.7)) * sway;
      `);
    shader.fragmentShader = shader.fragmentShader
      .replace("#include <common>", `#include <common>\nvarying vec2 vLeaf;\nvarying vec3 vLeafPoint;\n${ROCK_NOISE}\n${POND_ABSORB}`)
      .replace("#include <color_fragment>", /* glsl */ `#include <color_fragment>
        float mottle = gFbm(vLeafPoint * 14.0);
        if (vLeaf.y < 1.0) {
          float r = vLeaf.y, spoke = vLeaf.x * 21.0;
          float width = 0.035 + 0.1 * (1.0 - r);
          float vein = 1.0 - smoothstep(width * 0.5, width, abs(fract(spoke) - 0.5));
          float fork = 1.0 - smoothstep(width * 0.4, width, abs(abs(fract(spoke) - 0.5) - max(0.0, r - 0.55) * 0.75));
          diffuseColor.rgb *= 0.82 + 0.36 * mottle;
          diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * vec3(1.35, 1.28, 1.25) + 0.005, max(vein, fork * step(0.55, r)) * 0.6);
          diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.14, 0.17, 0.06), 1.0 - smoothstep(0.03, 0.09, r));
          if (!gl_FrontFacing) diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.12, 0.155, 0.085), 0.6);
        } else if (vLeaf.y < 3.0) {
          float line = abs(fract(vLeaf.x * 9.0) - 0.5);
          diffuseColor.rgb *= 0.88 + 0.24 * line + 0.1 * mottle;
        } else {
          diffuseColor.rgb *= 0.7 + 0.6 * mottle;
        }
      `)
      .replace("#include <lights_physical_pars_fragment>", LEAF_TRANSLUCENCY)
      .replace("#include <opaque_fragment>", "outgoingLight *= pondAbsorb(vLeafPoint);\n#include <opaque_fragment>");
  };
  material.customProgramCacheKey = () => "courtyard-lotus";
  return material;
}

/** 花色编号：0 红白、1 大正三色、2 黄金、3 昭和三色。 */
const KOI = [
  { coat: 0, length: 0.56, speed: 0.26, reach: 0.6, depth: 0.2, way: 1 },
  { coat: 1, length: 0.6, speed: 0.22, reach: 0.5, depth: 0.27, way: 1 },
  { coat: 2, length: 0.52, speed: 0.3, reach: 0.7, depth: 0.19, way: -1 },
  { coat: 0, length: 0.46, speed: 0.33, reach: 0.44, depth: 0.22, way: -1 },
  { coat: 3, length: 0.58, speed: 0.21, reach: 0.64, depth: 0.29, way: 1 },
  { coat: 0, length: 0.5, speed: 0.28, reach: 0.72, depth: 0.2, way: 1 },
  { coat: 1, length: 0.42, speed: 0.35, reach: 0.56, depth: 0.24, way: -1 },
  { coat: 2, length: 0.44, speed: 0.31, reach: 0.38, depth: 0.26, way: 1 },
  { coat: 0, length: 0.4, speed: 0.36, reach: 0.68, depth: 0.23, way: -1 },
] as const;

/** 两尾鱼中心之间愿意保持的距离。 */
const ROOM = 0.6;

function createKoiMaterial(): THREE.MeshStandardMaterial {
  const material = new THREE.MeshStandardMaterial({ roughness: 0.42, side: THREE.DoubleSide });
  material.onBeforeCompile = (shader) => {
    shader.vertexShader = shader.vertexShader
      .replace("#include <common>", /* glsl */ `#include <common>
        // 相位、摆幅、转弯弯曲、花色与随机种子（整数部分为花色）
        attribute vec4 swim;
        varying vec3 vFish;
        varying vec2 vKoi;
        varying float vCoat;
        varying vec3 vKoiPoint;
        float koiBend(float s) { return swim.y * (0.012 + 0.11 * s * s) * sin(s * 5.2 - swim.x) + swim.z * s * s * 0.22; }
      `)
      .replace("#include <beginnormal_vertex>", /* glsl */ `
        float s = 0.5 - position.z;
        float slope = (koiBend(s + 0.02) - koiBend(s - 0.02)) / 0.04;
        vec3 objectNormal = normalize(vec3(normal.x + slope * normal.z, normal.y, normal.z - slope * normal.x));
      `)
      .replace("#include <begin_vertex>", /* glsl */ `
        vec3 transformed = position;
        transformed.x += koiBend(s);
        vFish = position;
        vKoi = uv;
        vCoat = swim.w;
        vKoiPoint = (modelMatrix * instanceMatrix * vec4(transformed, 1.0)).xyz;
      `);
    shader.fragmentShader = shader.fragmentShader
      .replace("#include <common>", /* glsl */ `#include <common>
        varying vec3 vFish;
        varying vec2 vKoi;
        varying float vCoat;
        varying vec3 vKoiPoint;
        ${ROCK_NOISE}
        ${POND_ABSORB}
      `)
      .replace("#include <color_fragment>", /* glsl */ `
        float coat = floor(vCoat), seed = fract(vCoat) * 40.0;
        float back = smoothstep(-0.045, 0.02, vFish.y);
        vec3 p = vec3(vFish.x * 7.0, vFish.y * 3.0, vFish.z * 5.2 + seed);
        float blot = gNoise(p + seed) * 0.72 + gNoise(p * 2.7 + seed) * 0.28;
        float ink = gNoise(p * 1.9 + 31.0 + seed) * 0.75 + gNoise(p * 5.0 + seed) * 0.25;
        vec3 white = vec3(0.78, 0.74, 0.67), red = mix(vec3(0.62, 0.075, 0.012), vec3(0.72, 0.15, 0.025), blot), black = vec3(0.014, 0.014, 0.018);
        float hi = smoothstep(0.49, 0.525, blot) * back;
        vec3 skin = mix(white, red, hi);
        if (coat == 1.0) skin = mix(skin, black, smoothstep(0.63, 0.66, ink) * back * step(vKoi.x, 0.8));
        if (coat == 2.0) skin = mix(vec3(0.62, 0.32, 0.045), vec3(0.86, 0.56, 0.15), back);
        if (coat == 3.0) skin = mix(mix(skin, black, smoothstep(0.44, 0.48, ink)), white, (1.0 - back) * 0.5);
        // 网状鳞纹只在鱼身中段，头部光滑。
        float around = atan(vFish.x, vFish.y * 0.85) * 5.6;
        vec2 cell = vec2(vKoi.x * 46.0, around);
        cell.y += 0.5 * mod(floor(cell.x), 2.0);
        vec2 local = fract(cell) - vec2(0.0, 0.5);
        float net = smoothstep(0.72, 1.02, length(local * vec2(0.95, 1.7)));
        float body = smoothstep(0.17, 0.24, vKoi.x) * (1.0 - step(0.5, vKoi.y));
        skin *= 1.0 - net * body * 0.3;
        if (vKoi.y > 0.9) {
          float ray = abs(fract(vFish.y * 60.0 + vFish.x * 70.0 + vKoi.x * 14.0) - 0.5);
          skin = mix(coat == 2.0 ? skin : mix(skin, white, 0.75), vec3(0.5, 0.47, 0.42), 0.25 + 0.3 * ray) * 0.85;
        }
        if (vKoi.y > 1.9) skin = vec3(0.01);
        diffuseColor.rgb = skin;
      `)
      .replace("#include <opaque_fragment>", "outgoingLight *= pondAbsorb(vKoiPoint);\n#include <opaque_fragment>");
  };
  material.customProgramCacheKey = () => "courtyard-koi";
  return material;
}

function createKoi() {
  const geometry = koiGeometry();
  const swim = new THREE.InstancedBufferAttribute(new Float32Array(KOI.length * 4), 4).setUsage(THREE.DynamicDrawUsage);
  geometry.setAttribute("swim", swim);
  const mesh = new THREE.InstancedMesh(geometry, createKoiMaterial(), KOI.length);
  mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  mesh.receiveShadow = true;
  mesh.frustumCulled = false;
  const rand = seeded(12);
  const fish = KOI.map((koi, i) => ({ ...koi, angle: (i / KOI.length) * Math.PI * 2 * 1.7 + rand(), phase: rand() * 6, aside: new THREE.Vector2(), at: new THREE.Vector2(), turn: 0, heading: Number.NaN, seed: 0.05 + rand() * 0.9 }));
  /** 绕行半径随角度以不可通约的频率起伏，路线不重复、也不是圆。 */
  const track = ({ reach, seed }: (typeof fish)[number], angle: number, out: THREE.Vector2) => {
    const r = shoreRadius(angle) * (reach + 0.16 * Math.sin(angle * 0.37 + seed * 20) + 0.09 * Math.sin(angle * 1.73 + seed * 40)) * 0.86;
    return out.set(Math.cos(angle) * r, Math.sin(angle) * r);
  };
  const [here, ahead, push, away] = Array.from({ length: 4 }, () => new THREE.Vector2());
  const object = new THREE.Object3D();
  object.rotation.order = "YXZ";
  const step = (time: number, delta: number) => {
    fish.forEach((koi, i) => {
      // 摆尾冲一段、滑行一段。
      const drive = 0.5 + 0.5 * Math.sin(time * 0.42 + koi.seed * 30);
      const speed = koi.speed * (0.45 + 0.85 * drive);
      track(koi, koi.angle, here);
      // 挨近了就各让开一点，不叠成一团。
      push.set(0, 0);
      for (const other of fish) {
        const gap = away.subVectors(koi.at, other.at).length();
        if (other !== koi && gap < ROOM) push.addScaledVector(away, (ROOM - gap) / Math.max(gap, 0.05));
      }
      koi.aside.lerp(push.multiplyScalar(0.8).clampLength(0, 0.3), Math.min(1, delta * 1.2));
      koi.at.copy(here).add(koi.aside);
      track(koi, koi.angle + 0.02 * koi.way, ahead);
      const rate = Math.max(0.2, here.distanceTo(ahead) / 0.02);
      koi.angle += (koi.way * speed * delta) / rate;
      const aim = Math.atan2(ahead.x - here.x, ahead.y - here.y);
      if (Number.isNaN(koi.heading)) koi.heading = aim;
      const off = Math.atan2(Math.sin(aim - koi.heading), Math.cos(aim - koi.heading));
      const swing = off * Math.min(1, delta * 3.2);
      koi.heading += swing;
      koi.turn = THREE.MathUtils.damp(koi.turn, THREE.MathUtils.clamp(delta > 0 ? -swing / delta : 0, -1.4, 1.4), 2, delta);
      koi.phase += delta * (2.4 + speed * 17);
      object.position.set(KOI_POND.x + koi.at.x, KOI_POND.waterLevel - koi.depth * 1.2 + 0.035 * Math.sin(time * 0.3 + koi.seed * 50), KOI_POND.z + koi.at.y);
      object.rotation.set(0.04 * Math.sin(time * 0.5 + koi.seed * 9), koi.heading, koi.turn * 0.12);
      object.scale.setScalar(koi.length);
      object.updateMatrix();
      mesh.setMatrixAt(i, object.matrix);
      swim.setXYZW(i, koi.phase, 0.45 + 0.75 * drive, koi.turn, koi.coat + koi.seed);
    });
    mesh.instanceMatrix.needsUpdate = true;
    swim.needsUpdate = true;
  };
  step(0, 0);
  return { mesh, step };
}

function Koi({ shared }: { shared: SharedUniforms }) {
  const { mesh, step } = useMemo(() => createKoi(), []);
  const last = useRef(0);
  useEffect(() => () => {
    mesh.geometry.dispose();
    (mesh.material as THREE.Material).dispose();
    mesh.dispose();
  }, [mesh]);
  useFrame(() => {
    const now = shared.uTime.value;
    step(now, Math.min(0.05, Math.max(0, now - last.current)));
    last.current = now;
  });
  return <primitive object={mesh} />;
}

/** 陶瓷、竹木与泥土共用的图集材质；纯色行的粗糙度写在 uv.x 里。 */
function createWareMaterial(map: THREE.Texture, normalMap: THREE.Texture): THREE.MeshStandardMaterial {
  const material = new THREE.MeshStandardMaterial({ map, normalMap, vertexColors: true, roughness: 1 });
  material.onBeforeCompile = (shader) => {
    shader.vertexShader = shader.vertexShader
      .replace("#include <common>", "#include <common>\nvarying vec3 vWare;")
      .replace("#include <begin_vertex>", "#include <begin_vertex>\nvWare = position;");
    shader.fragmentShader = shader.fragmentShader
      .replace("#include <common>", `#include <common>\nvarying vec3 vWare;\n${ROCK_NOISE}`)
      .replace("#include <map_fragment>", /* glsl */ `
        bool plain = vMapUv.y < 0.05;
        if (!plain) diffuseColor *= texture2D(map, vMapUv);
        float gloss = plain ? fract(vMapUv.x) : vMapUv.y < 0.315 ? 0.5 : 0.17;
        // 釉色有窑变的深浅，竹木泥陶则带纤维与土粒。
        float broad = gFbm(vWare * vec3(3.1, 1.7, 3.1));
        float grain = gFbm(vWare * vec3(90.0, 34.0, 90.0));
        diffuseColor.rgb *= gloss < 0.35 ? mix(0.72, 1.22, broad) : mix(0.62, 1.32, grain) * mix(0.8, 1.15, broad);
        float splash = (1.0 - smoothstep(0.02, 0.3, vWare.y + (broad - 0.5) * 0.3)) * step(0.0, vWare.y);
        diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.1, 0.086, 0.066), splash * 0.28);
      `)
      .replace("#include <roughnessmap_fragment>", "float roughnessFactor = min(1.0, gloss + splash * 0.3 + (gloss > 0.35 ? (grain - 0.5) * 0.2 : broad * 0.08));");
  };
  material.customProgramCacheKey = () => "courtyard-ware";
  return material;
}

export function CourtyardGarden({ shared }: { shared: SharedUniforms }) {
  const gl = useThree((state) => state.gl);
  const common = useCourtyardMaterials();
  const loaded = useTexture(TEXTURES);
  const textures = useMemo(() => ({ ...prepareTiledTextures(loaded, gl, ["rock", "lake"]), ...createWareTextures() }), [gl, loaded]);
  const materials = useMemo(() => ({
    rock: createRockMaterial(textures.rock, textures.rockNormal),
    lake: createRockMaterial(textures.lake, textures.lakeNormal),
    water: createWaterMaterial(textures.waves, shared),
    leaf: createLeafMaterial(shared),
    ware: createWareMaterial(textures.map, textures.normal),
  }), [shared, textures]);
  const pieces = useMemo(() => [
    ...buildRockery().build().map(({ part, geometry }) => ({ geometry, own: part === "stone" ? "lake" as const : part === "paint" ? "leaf" as const : "rock" as const, part })),
    ...buildPond().build().map(({ part, geometry }) => ({ geometry, own: part === "glass" ? "water" as const : part === "paint" ? "leaf" as const : "rock" as const, part })),
    ...buildProps().build().map(({ part, geometry }) => ({ geometry, own: part === "glass" ? "water" as const : part === "paint" ? "leaf" as const : part === "deco" ? "ware" as const : null, part })),
  ], []);

  useEffect(() => () => Object.values(textures).forEach((texture) => texture.dispose()), [textures]);
  useEffect(() => () => Object.values(materials).forEach((material) => material.dispose()), [materials]);
  useEffect(() => () => pieces.forEach(({ geometry }) => geometry.dispose()), [pieces]);

  return (
    <group>
      {pieces.map(({ geometry, own, part }) => (
        <mesh key={geometry.uuid} geometry={geometry} material={own ? materials[own] : common[part]} castShadow={own !== "water"} receiveShadow />
      ))}
      <Koi shared={shared} />
    </group>
  );
}
