/**
 * 合院材质：每种构件一份，明暗变化来自顶点色，风化按世界坐标计算。
 *
 * 斑驳取自一张三路噪声图而不是逐像素算噪声：开销低，远处由 mipmap 自动收敛，不会闪烁。
 * 逐瓦、逐砖的细节随像素覆盖范围淡出到各自的均值，因此近看有接缝、远看只剩色调起伏。
 */
import * as THREE from "three";
import type { Part } from "@/lib/courtyard/builder";

export const COURTYARD_TEXTURES = {
  brick: "/textures/courtyard/brick_color.webp",
  brickNormal: "/textures/courtyard/brick_normal.webp",
  brickArm: "/textures/courtyard/brick_arm.webp",
  square: "/textures/courtyard/square_color.webp",
  squareNormal: "/textures/courtyard/square_normal.webp",
  squareArm: "/textures/courtyard/square_arm.webp",
  strip: "/textures/courtyard/strip_color.webp",
  stripNormal: "/textures/courtyard/strip_normal.webp",
  stripArm: "/textures/courtyard/strip_arm.webp",
  stone: "/textures/courtyard/stone_color.webp",
  stoneNormal: "/textures/courtyard/stone_normal.webp",
  stoneArm: "/textures/courtyard/stone_arm.webp",
  noise: "/textures/courtyard/noise.webp",
  plaster: "/textures/plaster-001/Plaster001_1K-JPG_Color.jpg",
  plasterNormal: "/textures/plaster-001/Plaster001_1K-JPG_NormalGL.jpg",
  woodNormal: "/textures/wood-049/Wood049_1K-JPG_NormalGL.jpg",
} as const;
export const COURTYARD_COLOR_KEYS = ["brick", "square", "strip", "stone", "plaster"] as const;
export type CourtyardTextures = Record<keyof typeof COURTYARD_TEXTURES, THREE.Texture>;

export type CourtyardUniforms = {
  /** 0 为白天，1 为屋内亮灯 */
  uLamps: { value: number };
  /** 白天透进屋内的散射光 */
  uInterior: { value: number };
};
export type CourtyardMaterials = Record<Part, THREE.Material>;

type SurfaceCode = { color: string; rough?: string; metal?: string; emissive?: string; helpers?: string };

const HELPERS = /* glsl */ `
  varying vec3 vWorldPoint;
  varying vec2 vSurfUv;
  uniform sampler2D uNoise;
  vec3 wp, wn, wdx, wdy, sTilt;
  vec2 sP, sPx, sPy;
  float sHash(vec2 p) {
    vec3 q = fract(vec3(p.xyx) * 0.1031);
    q += dot(q, q.yzx + 33.33);
    return fract((q.x + q.y) * q.z);
  }
  // 按主朝向取平面坐标；导数一并切换，换面处才不会选错 mipmap。
  void surfacePlane() {
    vec3 a = abs(wn);
    if (a.y > 0.62) { sP = wp.xz; sPx = wdx.xz; sPy = wdy.xz; }
    else if (a.x > a.z) { sP = wp.zy; sPx = wdx.zy; sPy = wdy.zy; }
    else { sP = wp.xy; sPx = wdx.xy; sPy = wdy.xy; }
  }
  vec3 noiseAt(vec2 scale, vec2 offset) { return textureGrad(uNoise, sP * scale + offset, sPx * scale, sPy * scale).rgb; }
  vec3 noiseAt(float scale) { return noiseAt(vec2(scale), vec2(0.0)); }
  // 标量场沿表面的世界空间梯度，dx、dy 为它的屏幕导数。
  vec3 surfaceGrad(float dx, float dy) {
    vec3 r1 = cross(wdy, wn), r2 = cross(wn, wdx);
    float det = dot(wdx, r1);
    return abs(det) < 1e-12 ? vec3(0.0) : (dx * r1 + dy * r2) / det;
  }
`;

function surface<T extends THREE.MeshStandardMaterial>(material: T, key: string, uniforms: Record<string, THREE.IUniform>, code: SurfaceCode): T {
  material.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, uniforms);
    shader.vertexShader = shader.vertexShader
      .replace("#include <common>", "#include <common>\nvarying vec3 vWorldPoint;\nvarying vec2 vSurfUv;")
      .replace("#include <project_vertex>", /* glsl */ `#include <project_vertex>
        {
          vec4 point = vec4(transformed, 1.0);
          #ifdef USE_INSTANCING
            point = instanceMatrix * point;
          #endif
          vWorldPoint = (modelMatrix * point).xyz;
          vSurfUv = uv;
        }
      `);
    shader.fragmentShader = shader.fragmentShader
      .replace("#include <common>", `#include <common>\n${HELPERS}\n${code.helpers ?? ""}`)
      .replace("#include <color_fragment>", /* glsl */ `#include <color_fragment>
        wp = vWorldPoint;
        wdx = dFdx(wp);
        wdy = dFdy(wp);
        wn = inverseTransformDirection(normalize(vNormal), viewMatrix) * (gl_FrontFacing ? 1.0 : -1.0);
        sTilt = vec3(0.0);
        surfacePlane();
        ${code.color}
      `)
      .replace("#include <roughnessmap_fragment>", `#include <roughnessmap_fragment>\n${code.rough ?? ""}`)
      .replace("#include <metalnessmap_fragment>", `#include <metalnessmap_fragment>\n${code.metal ?? ""}`)
      .replace("#include <normal_fragment_maps>", `#include <normal_fragment_maps>
        normal = normalize(normal + (viewMatrix * vec4(sTilt, 0.0)).xyz);`)
      .replace("#include <emissivemap_fragment>", `#include <emissivemap_fragment>\n${code.emissive ?? ""}`);
  };
  material.customProgramCacheKey = () => `courtyard-${key}`;
  return material;
}

/** 贴图每 1.92 或 3.2 米重复一次，按砖的编号再调一遍深浅，重复就看不出来。 */
const perBrick = (columns: number, rows: number) => /* glsl */ `
  vec2 cell = vSurfUv * vec2(${columns.toFixed(1)}, ${rows.toFixed(1)});
  float row = floor(cell.y);
  // 与贴图的错缝一致：自下而上偶数皮错半块。
  float brickId = sHash(vec2(row, floor(cell.x + (mod(row, 2.0) < 0.5 ? 0.5 : 0.0))) + 0.5);
  float cellFade = 1.0 - smoothstep(0.5, 1.3, max(fwidth(cell.x), fwidth(cell.y) * 0.7));
`;

const BRICK_CODE: SurfaceCode = {
  color: /* glsl */ `
    ${perBrick(8, 32)}
    vec3 broad = noiseAt(0.085), mid = noiseAt(0.62), fine = noiseAt(3.7);
    vec3 streak = noiseAt(vec2(0.27, 0.021), vec2(0.31, 0.0));
    diffuseColor.rgb *= mix(1.0, 0.86 + 0.28 * brickId, cellFade);
    diffuseColor.rgb *= mix(vec3(0.78, 0.79, 0.8), vec3(1.18, 1.17, 1.14), broad.r * 0.6 + mid.r * 0.4);
    float wall = 1.0 - smoothstep(0.55, 0.8, wn.y);
    // 墙根返潮发黑，碱花浮在潮线上缘，边界随墙体起伏。
    float tide = wp.y - 0.14 - broad.g * 0.24 - noiseAt(vec2(0.29), vec2(0.6, 0.1)).r * 0.28 - mid.g * 0.12;
    float damp = (1.0 - smoothstep(-0.25, 0.3, tide)) * wall;
    diffuseColor.rgb *= mix(vec3(1.0), vec3(0.6, 0.62, 0.6), damp);
    float salt = smoothstep(-0.12, 0.08, tide) * (1.0 - smoothstep(0.12, 0.62, tide)) * wall;
    salt *= smoothstep(0.2, 0.85, mid.g * 0.5 + noiseAt(vec2(2.9), vec2(0.2)).g * 0.5) * smoothstep(0.25, 0.6, noiseAt(0.13).g);
    diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.3, 0.305, 0.3), salt * 0.4);
    // 檐下雨痕：越高越明显，顺墙挂下来。
    float runs = smoothstep(0.62, 0.95, streak.r) * smoothstep(0.9, 2.9, wp.y) * wall;
    diffuseColor.rgb *= 1.0 - runs * 0.2;
    float pale = smoothstep(0.7, 0.95, streak.g) * smoothstep(0.6, 2.4, wp.y) * wall;
    diffuseColor.rgb *= 1.0 + pale * 0.14;
    float moss = smoothstep(0.72, 0.92, mid.g * 0.5 + fine.r * 0.35 + damp * 0.24) * damp;
    diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.036, 0.041, 0.027), moss * 0.5);
    // 朝上的砖面积灰。
    diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.17, 0.158, 0.135), (1.0 - wall) * (0.35 + 0.3 * mid.g));
  `,
};

const paving = (columns: number, rows: number): SurfaceCode => ({
  color: /* glsl */ `
    ${perBrick(columns, rows)}
    float joint = 1.0 - smoothstep(0.05, 0.13, diffuseColor.g);
    vec3 vast = noiseAt(0.021), broad = noiseAt(vec2(0.115), vec2(0.4, 0.7)), mid = noiseAt(0.7), fine = noiseAt(4.3);
    // 少数砖后来换过，颜色偏浅；少数酥碱吃水，颜色偏深。
    float swap = 0.9 + 0.2 * brickId + smoothstep(0.97, 0.98, brickId) * 0.16 - (1.0 - smoothstep(0.04, 0.06, brickId)) * 0.14;
    diffuseColor.rgb *= mix(1.0, swap, cellFade * (1.0 - joint));
    float worn = 0.45 * vast.r + 0.35 * broad.r + 0.2 * mid.r;
    diffuseColor.rgb *= mix(vec3(0.56, 0.59, 0.62), vec3(1.3, 1.31, 1.31), worn);
    // 中轴走的人多，磨得更亮。
    float trodden = exp(-wp.x * wp.x * 0.16) * smoothstep(0.2, 0.7, broad.g);
    diffuseColor.rgb *= 1.0 + 0.12 * trodden;
    // 雨后洇湿的水渍，边缘清楚、内部略深。
    float stain = smoothstep(0.66, 0.72, broad.g * 0.5 + mid.r * 0.3 + vast.g * 0.2);
    diffuseColor.rgb *= 1.0 - 0.24 * stain;
    float soil = smoothstep(0.45, 0.85, mid.g * 0.5 + broad.r * 0.5);
    diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.1, 0.095, 0.083), soil * 0.2);
    float shade = smoothstep(0.52, 0.82, (1.0 - vast.r) * 0.45 + broad.b * 0.3 + mid.g * 0.25) * (1.0 - 0.7 * trodden);
    float moss = joint * (0.25 + 0.75 * shade) + shade * smoothstep(0.72, 0.95, fine.g * 0.5 + mid.g * 0.5) * 0.3;
    diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.032, 0.042, 0.018) * (0.7 + 0.7 * fine.g), clamp(moss, 0.0, 0.8) * step(0.5, wn.y));
    diffuseColor.rgb *= 0.9 + 0.2 * fine.g;
  `,
  rough: "roughnessFactor = clamp(roughnessFactor - 0.12 * trodden - 0.16 * stain * (1.0 - joint) + 0.1 * moss, 0.5, 1.0);",
});

const CUT_CODE: SurfaceCode = {
  color: /* glsl */ `
    vec3 broad = noiseAt(0.3), mid = noiseAt(1.6), fine = noiseAt(vec2(11.0), vec2(0.2, 0.6));
    diffuseColor.rgb *= mix(vec3(0.74, 0.75, 0.76), vec3(1.2, 1.2, 1.18), broad.r * 0.5 + mid.r * 0.5) * (0.93 + 0.14 * fine.g);
    // 磨砖对缝极细，约每 0.32 米一道。
    float seam = abs(fract(vSurfUv.x * 5.0) - 0.5) * 0.32;
    float reach = fwidth(vSurfUv.x) * 1.6;
    float line = (1.0 - smoothstep(0.0012, 0.0024 + reach, seam)) * clamp(0.003 / (reach + 0.0012), 0.0, 1.0);
    diffuseColor.rgb *= 1.0 - 0.35 * line * step(wn.y, 0.7);
    float soot = smoothstep(0.55, 0.9, noiseAt(vec2(0.37, 0.09), vec2(0.7, 0.1)).r) * step(abs(wn.y), 0.7);
    diffuseColor.rgb *= 1.0 - 0.26 * soot;
    // 朝上的面积灰长苔，朝下的面背雨发黑。
    float top = smoothstep(0.5, 0.9, wn.y);
    diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.1, 0.098, 0.082), top * (0.25 + 0.4 * mid.g));
    diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.05, 0.058, 0.03), top * smoothstep(0.66, 0.9, mid.g * 0.6 + broad.g * 0.4) * 0.6);
    diffuseColor.rgb *= 1.0 - 0.25 * smoothstep(0.4, 0.9, -wn.y);
    sTilt = (fine - 0.5) * 0.14 + (mid - 0.5) * 0.07;
  `,
};

const STONE_CODE: SurfaceCode = {
  color: /* glsl */ `
    vec3 broad = noiseAt(0.17), mid = noiseAt(0.9), fine = noiseAt(5.0);
    diffuseColor.rgb *= mix(vec3(0.78, 0.79, 0.81), vec3(1.16, 1.16, 1.15), broad.r * 0.55 + mid.r * 0.45);
    float side = 1.0 - smoothstep(0.5, 0.8, wn.y);
    // 贴地一截溅泥返潮，立面挂水痕与锈黄。
    float splash = (1.0 - smoothstep(0.0, 0.32, wp.y + mid.g * 0.18 - 0.09)) * side;
    diffuseColor.rgb *= mix(vec3(1.0), vec3(0.6, 0.6, 0.55), splash * 0.8);
    float run = smoothstep(0.6, 0.92, noiseAt(vec2(0.7, 0.13), vec2(0.13, 0.4)).r) * side;
    diffuseColor.rgb *= 1.0 - 0.2 * run;
    float rust = smoothstep(0.76, 0.96, broad.g * 0.45 + mid.r * 0.55);
    diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.25, 0.175, 0.095), rust * 0.14);
    float grime = smoothstep(0.55, 0.9, mid.g * 0.6 + fine.g * 0.4) * (1.0 - side);
    diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.125, 0.12, 0.105), grime * 0.32);
    float lichen = smoothstep(0.9, 0.95, noiseAt(1.4).b);
    diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.1, 0.105, 0.075), lichen * 0.35);
  `,
};

/** 取屋面坐标 tu（垄号 + 盖底）与 tv（离檐口的坡长）；远处街坊的平屋面在着色器里还原瓦垄。 */
const ROOF_UV = "float tu = vSurfUv.x, tv = vSurfUv.y, ribFade = 1.0;";
const FAR_ROOF_UV = /* glsl */ `
  float across0 = vSurfUv.x / 0.215, tv = vSurfUv.y;
  float ribs = floor(across0), k = across0 - ribs;
  float tu = ribs + (k < 0.6 ? 0.05 + k / 0.6 * 0.4 : 0.55 + (k - 0.6) / 0.4 * 0.4);
  float ribFade = 1.0 - smoothstep(0.22, 0.6, fwidth(across0));
  float bend = k < 0.6 ? (k / 0.6 - 0.5) * 2.2 : (0.8 - k) * 3.0;
  sTilt += surfaceGrad(dFdx(vSurfUv.x), dFdy(vSurfUv.x)) * bend * ribFade;
`;

const roofTiles = (setup: string): SurfaceCode => ({
  color: /* glsl */ `
    ${setup}
    // 屋面四向都有斜面，平面坐标掺一点高度，檐口立面才不会拉花。
    sP = wp.xz + wp.y * vec2(0.31, 0.57);
    sPx = wdx.xz + wdx.y * vec2(0.31, 0.57);
    sPy = wdy.xz + wdy.y * vec2(0.31, 0.57);
    float ridgeId = floor(tu), kind = tu - ridgeId;
    float pan = step(0.5, kind), tube = step(999.5, ridgeId) * (1.0 - pan);
    float across = (kind - 0.05 - 0.5 * pan) / 0.4;
    float lane = ridgeId * 2.0 + pan;
    vec2 dv = vec2(dFdx(tv), dFdy(tv));
    float face = step(abs(dv.x) + abs(dv.y), 1e-7);
    // 底瓦与合瓦露明约 0.1 米；垄号加 1000 表示筒瓦，一节 0.2 米。瓦口随瓦身拱起成弧。
    float len = mix(mix(0.1, 0.2, tube), 0.115, pan);
    float bow = (across - 0.5) * (across - 0.5) * mix(mix(0.034, 0.0, tube), -0.05, pan);
    float course = (tv + bow) / len + sHash(vec2(lane, 3.7)) + 0.12 * sin(tv * 5.0 + lane * 1.7);
    float tile = floor(course), f = mix(course - tile, 0.4, face);
    float px = (abs(dv.x) + abs(dv.y)) / len;
    float near = 1.0 - smoothstep(0.2, 0.62, px), toneFade = 1.0 - smoothstep(0.55, 1.4, px);
    float h = sHash(vec2(lane, tile)), h2 = sHash(vec2(tile + 41.0, lane));

    vec3 vast = noiseAt(0.034), broad = noiseAt(vec2(0.19), vec2(0.6, 0.2)), mid = noiseAt(1.1), fine = noiseAt(8.0);
    // 同一垄瓦多半同一批更换，垄与垄之间的深浅在远处也看得出。
    float lot = textureLod(uNoise, vec2(lane * 0.137, tv * 0.045), 1.0).r;
    diffuseColor.rgb *= 0.66 + 0.26 * lot + 0.26 * vast.r + 0.3 * broad.r;
    float odd = smoothstep(0.965, 0.975, h2) * 0.42 - (1.0 - smoothstep(0.05, 0.07, h2)) * 0.26;
    diffuseColor.rgb *= mix(1.0, 0.85 + 0.28 * h + odd, toneFade);
    diffuseColor.rgb *= mix(vec3(1.0), mix(vec3(1.03, 1.0, 0.96), vec3(0.97, 1.0, 1.03), h2), toneFade);
    diffuseColor.rgb *= 0.82 + 0.36 * fine.g;

    // 上一片瓦压出的阴影与自身瓦口的亮边。
    float lip = 1.0 - smoothstep(0.05, 0.14 + px, f);
    float under = smoothstep(0.86 - px, 1.0, f);
    diffuseColor.rgb *= mix(0.92, (1.0 - 0.62 * under) * (1.0 + 0.2 * lip), near);
    vec3 up = surfaceGrad(dv.x, dv.y);
    sTilt += up * near * (mix(0.2, 0.05, tube) - 0.75 * lip) + (fine - 0.5) * 0.22;

    // 雨水顺垄而下，积成深色条带。
    float soot = smoothstep(0.5, 0.95, texture2D(uNoise, vec2(tu * 0.031, tv * 0.05)).r);
    diffuseColor.rgb *= 1.0 - 0.38 * soot;
    float gutter = pan * mix(1.0, 1.0 - 4.0 * (across - 0.5) * (across - 0.5), 0.6) * ribFade + 0.35 * (1.0 - ribFade);
    diffuseColor.rgb *= 1.0 - 0.5 * gutter;
    diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.066, 0.063, 0.055), gutter * smoothstep(0.3, 0.8, broad.g * 0.5 + mid.g * 0.5) * 0.5);
    float lichen = smoothstep(0.9, 0.95, noiseAt(2.3).b) * smoothstep(0.35, 0.75, broad.r);
    diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.15, 0.16, 0.14), lichen * 0.5);
    // 檐口与北坡潮湿，苔藓先从瓦沟长起。
    float wet = (1.0 - smoothstep(0.2, 1.9, tv)) * 0.13 + smoothstep(0.05, 0.4, -wn.z) * 0.1 + gutter * 0.14;
    float moss = smoothstep(0.7, 0.92, broad.g * 0.4 + mid.g * 0.35 + vast.g * 0.25 + wet) * (0.35 + 0.65 * fine.g);
    diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.036, 0.042, 0.022), moss * 0.7);
  `,
  rough: "roughnessFactor = clamp(roughnessFactor - 0.08 * soot + 0.1 * moss, 0.6, 1.0);",
});

const PAINT_CODE: SurfaceCode = {
  color: /* glsl */ `
    vec3 broad = noiseAt(0.4), mid = noiseAt(1.9), fine = noiseAt(7.0);
    // 贴金与石黄不同：红多蓝少才算金。
    float gilt = smoothstep(0.3, 0.5, vColor.r) * step(vColor.b, vColor.r * 0.34);
    float luma = dot(diffuseColor.rgb, vec3(0.3, 0.55, 0.15));
    diffuseColor.rgb = mix(vec3(luma), diffuseColor.rgb, 0.86) * mix(0.68, 0.86, broad.r * 0.6 + mid.r * 0.4);
    // 朱红在直射日光下会冲成珊瑚色，压到老漆的深度。
    diffuseColor.rgb *= 1.0 - 0.34 * smoothstep(0.05, 0.16, diffuseColor.r - diffuseColor.g) * (1.0 - gilt);
    // 朝南的下段晒得发白，檐下的上段保色。
    float sun = smoothstep(0.1, 0.9, dot(wn, vec3(0.4, 0.3, 0.87))) * (1.0 - smoothstep(1.6, 3.4, wp.y));
    diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * 1.1 + 0.006, sun * (0.2 + 0.4 * broad.g) * (1.0 - gilt));
    float low = 1.0 - smoothstep(0.35, 1.25, wp.y);
    float chip = smoothstep(0.93, 0.955, mid.g * 0.55 + fine.g * 0.45 + low * 0.13) * (1.0 - gilt);
    diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.115, 0.092, 0.07), chip * 0.75);
    float dust = smoothstep(0.35, 0.9, wn.y) * 0.55 + low * 0.22 * mid.r;
    diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.135, 0.12, 0.097), dust * (0.5 + 0.5 * fine.r));
    sTilt = (mid - 0.5) * 0.045 + (fine - 0.5) * 0.03;
  `,
  rough: "roughnessFactor = clamp(roughnessFactor + (mid.g - 0.5) * 0.1 + 0.35 * dust + 0.3 * chip - 0.12 * gilt, 0.25, 1.0);",
  metal: "metalnessFactor = 0.75 * gilt * (1.0 - dust);",
};

const DECO_CODE: SurfaceCode = {
  color: /* glsl */ `
    vec3 broad = noiseAt(0.5), mid = noiseAt(2.3), fine = noiseAt(vec2(9.0), vec2(0.3, 0.1));
    float gilt = smoothstep(0.24, 0.36, diffuseColor.r) * smoothstep(0.42, 0.52, diffuseColor.g / max(diffuseColor.r, 0.01))
      * (1.0 - smoothstep(0.3, 0.42, diffuseColor.b / max(diffuseColor.r, 0.01)));
    // 矿物颜料粉化：整体蒙一层灰，局部掉色露出地仗。
    float luma = dot(diffuseColor.rgb, vec3(0.3, 0.55, 0.15));
    diffuseColor.rgb = mix(diffuseColor.rgb, vec3(luma) * vec3(1.05, 1.0, 0.92) + 0.008, 0.16 + 0.2 * broad.r);
    diffuseColor.rgb *= mix(0.74, 1.08, mid.r * 0.5 + broad.g * 0.5);
    float flake = smoothstep(0.9, 0.95, mid.g * 0.5 + fine.g * 0.5);
    diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.16, 0.135, 0.105), flake * 0.6);
    sTilt = (mid - 0.5) * 0.03 + (fine - 0.5) * 0.035;
  `,
  rough: "roughnessFactor = mix(0.78, 0.38, gilt * (1.0 - flake));",
  metal: "metalnessFactor = 0.7 * gilt * (1.0 - flake);",
};

/** 屋里的灯按 3.6 米一间排布，窗纸与玻璃共用，相邻窗格的明暗才连得起来。 */
const ROOM_GLSL = /* glsl */ `
  uniform float uLamps, uInterior;
  float lampGlow(float along, float y, float hall, vec2 spread) {
    float cell = floor(along / 3.6), sum = 0.05;
    for (int i = -1; i <= 1; i++) {
      float c = cell + float(i);
      float h = sHash(vec2(c, hall));
      vec2 d = vec2(along - (c + 0.28 + 0.44 * h) * 3.6, y - 2.0) / spread;
      sum += step(0.28, sHash(vec2(hall, c + 5.0))) * (0.6 + 0.5 * h) * exp(-dot(d, d));
    }
    return sum;
  }
  vec3 paneAxis() { return normalize(cross(vec3(0.0, 1.0, 0.0), wn)); }
  // 同一面檐墙到原点的距离相同，取整作为房屋编号。
  float hallId() { return floor(dot(wp, wn) * 0.5 + 0.37); }
`;

const PAPER_CODE: SurfaceCode = {
  helpers: ROOM_GLSL,
  color: /* glsl */ `
    float seed = floor(vSurfUv.x);
    vec2 pane = vec2(vSurfUv.x - seed, vSurfUv.y);
    vec3 pulp = noiseAt(0.8), fibre = noiseAt(vec2(3.0, 13.0), vec2(0.4, 0.2)), cross0 = noiseAt(vec2(15.0, 4.0), vec2(0.1, 0.8));
    float mottle = 0.3 * pulp.r + 0.36 * fibre.g + 0.34 * cross0.g;
    diffuseColor.rgb *= mix(0.82, 1.08, mottle) * (0.93 + 0.12 * sHash(vec2(seed, 2.0)));
    // 四边糊口与受潮处泛黄。
    vec2 rim = min(pane, 1.0 - pane);
    float edge = 1.0 - smoothstep(0.0, 0.16, min(rim.x, rim.y));
    float tea = clamp(edge * 0.3 + smoothstep(0.5, 1.0, pulp.r) * 0.25, 0.0, 1.0);
    diffuseColor.rgb *= mix(vec3(1.0), vec3(0.84, 0.75, 0.6), tea);
    sTilt = (pulp - 0.5) * 0.09;
  `,
  emissive: /* glsl */ `
    float glow = lampGlow(dot(wp, paneAxis()), wp.y, hallId(), vec2(1.25, 0.95));
    // 屋里亮灯后，纸面的反光相对暗下去，透出来的暖色才显得出。
    diffuseColor.rgb *= 1.0 - 0.5 * uLamps;
    totalEmissiveRadiance += vec3(1.0, 0.43, 0.11) * glow * mix(0.65, 1.15, mottle) * (1.0 - 0.45 * tea) * 0.8 * uLamps;
    totalEmissiveRadiance += diffuseColor.rgb * vec3(1.0, 0.86, 0.66) * uInterior * 0.35;
  `,
};

const GLASS_CODE: SurfaceCode = {
  helpers: ROOM_GLSL + /* glsl */ `
    // 不建室内几何：视线与 3.2 米深的房间求交，画出帘子、后墙字画与家具的影子。
    vec3 roomRadiance(vec2 pane, float seed, vec2 size, float near) {
      vec3 axis = paneAxis(), ray = normalize(wp - cameraPosition);
      vec3 r = vec3(dot(ray, axis), ray.y, max(-dot(ray, wn), 0.04));
      float along = dot(wp, axis), hall = hallId();
      vec2 veil = pane + r.xy / r.z * 0.09 / size;
      float drawn = sHash(vec2(seed, 9.0));
      float hem = drawn < 0.45 ? 0.62 : drawn < 0.6 ? 1.2 : -1.0;
      if (veil.y < hem) {
        // 褶子宽窄不一，往下散开。
        float x = along + r.x / r.z * 0.09;
        float gather = textureLod(uNoise, vec2(x * 0.45 + seed * 0.37, veil.y * 0.03), 3.5).r;
        float fold = 0.72 + 0.28 * near * sin(x * 38.0 + gather * 26.0);
        vec3 cloth = vec3(0.6, 0.58, 0.52) * fold;
        return cloth * (uInterior * 1.1 + vec3(1.0, 0.5, 0.18) * lampGlow(along, wp.y, hall, vec2(1.3, 1.0)) * 1.5 * uLamps);
      }
      float reach = 3.2;
      if (r.y < -0.02) reach = min(reach, max(wp.y - 0.55, 0.05) / -r.y * r.z);
      if (r.y > 0.02) reach = min(reach, max(3.7 - wp.y, 0.05) / r.y * r.z);
      vec2 at = vec2(along, wp.y) + r.xy / r.z * reach;
      vec3 skin = vec3(0.34, 0.31, 0.25);
      if (reach < 3.19) skin = r.y < 0.0 ? vec3(0.09, 0.085, 0.08) : vec3(0.12, 0.07, 0.04);
      else {
        float bay = floor(at.x / 1.7), pick = sHash(vec2(bay, hall));
        vec2 q = vec2(at.x - (bay + 0.5) * 1.7, at.y);
        if (pick > 0.45 && abs(q.x) < 0.3 && q.y > 1.5 && q.y < 2.7) skin = abs(q.x) < 0.22 ? vec3(0.42, 0.39, 0.3) : vec3(0.2, 0.17, 0.12);
        if (q.y < 1.05 + 0.5 * step(pick, 0.4) && abs(q.x) < 0.68) skin = vec3(0.065, 0.032, 0.018);
      }
      float dim = 1.0 / (1.0 + reach * reach * 0.35);
      return skin * (uInterior * dim * 1.3 + vec3(1.0, 0.5, 0.18) * lampGlow(at.x, at.y, hall, vec2(1.5, 1.2)) * 1.7 * uLamps);
    }
  `,
  color: /* glsl */ `
    float seed = floor(vSurfUv.x);
    vec2 pane = vec2(vSurfUv.x - seed, vSurfUv.y);
    vec3 wave = textureLod(uNoise, sP * 0.3, 5.0).rgb, fine = noiseAt(4.0);
    // 老玻璃不平，每块又装得略歪，反光因此各不相同。
    sTilt = (wave - 0.5) * 0.045 + (vec3(sHash(vec2(seed, 1.0)), sHash(vec2(seed, 2.0)), sHash(vec2(seed, 3.0))) - 0.5) * 0.03;
    float grime = smoothstep(0.55, 1.1, fine.g * 0.3 + 0.8 - min(min(pane.x, 1.0 - pane.x), pane.y) * 6.0) * 0.6;
    diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.09, 0.085, 0.07), grime * 0.5);
  `,
  rough: "roughnessFactor = mix(0.04, 0.5, grime);",
  emissive: /* glsl */ `
    vec2 size = 1.0 / max(vec2(length(surfaceGrad(dFdx(vSurfUv.x), dFdy(vSurfUv.x))), length(surfaceGrad(dFdx(vSurfUv.y), dFdy(vSurfUv.y)))), vec2(0.2));
    totalEmissiveRadiance += roomRadiance(pane, seed, size, 1.0 - smoothstep(0.006, 0.02, length(vec2(length(wdx), length(wdy))))) * (1.0 - 0.6 * grime);
  `,
};

const PLASTER_CODE: SurfaceCode = {
  color: /* glsl */ `
    vec3 broad = noiseAt(0.21), mid = noiseAt(1.1), run = noiseAt(vec2(0.9, 0.07), vec2(0.2, 0.5));
    float grain = dot(diffuseColor.rgb, vec3(0.333)) / 0.66;
    diffuseColor.rgb = vColor.rgb * vec3(0.5, 0.49, 0.455) * mix(1.0, grain, 0.6);
    diffuseColor.rgb *= mix(vec3(0.8, 0.79, 0.76), vec3(1.1, 1.1, 1.09), broad.r * 0.55 + mid.r * 0.45);
    diffuseColor.rgb *= 1.0 - smoothstep(0.62, 0.95, run.r) * vec3(0.2, 0.23, 0.28);
    float foot = 1.0 - smoothstep(0.1, 0.8, wp.y + mid.r * 0.5 - 0.2);
    diffuseColor.rgb *= mix(vec3(1.0), vec3(0.66, 0.64, 0.58), foot);
  `,
};

const METAL_CODE: SurfaceCode = {
  color: /* glsl */ `
    vec3 mid = noiseAt(3.0), fine = noiseAt(13.0);
    float tarnish = smoothstep(0.45, 0.95, mid.r * 0.6 + fine.g * 0.4);
    diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * vec3(0.34, 0.3, 0.24), tarnish * 0.75);
    sTilt = (mid - 0.5) * 0.08;
  `,
  rough: "roughnessFactor = clamp(roughnessFactor + tarnish * 0.32, 0.0, 1.0);",
};

export function createCourtyardMaterials(textures: CourtyardTextures, deco: THREE.Texture, uniforms: CourtyardUniforms): CourtyardMaterials {
  // 噪声每像素取样多次，各向异性从 8 降到 2，斜看只是略糊。
  textures.noise.anisotropy = 2;
  const shared = { uNoise: { value: textures.noise } };
  const lit = { ...shared, ...uniforms };
  const make = (options: THREE.MeshStandardMaterialParameters) => new THREE.MeshStandardMaterial({ vertexColors: true, ...options });
  const masonry = (key: "brick" | "square" | "strip" | "stone", color: string, relief: number) => make({
    color, map: textures[key], normalMap: textures[`${key}Normal`], normalScale: new THREE.Vector2(relief, relief),
    aoMap: textures[`${key}Arm`], roughnessMap: textures[`${key}Arm`],
  });
  return {
    brick: surface(masonry("brick", "#c4c8cb", 1), "brick", shared, BRICK_CODE),
    square: surface(masonry("square", "#bfc5ca", 1), "square", shared, paving(8, 8)),
    strip: surface(masonry("strip", "#c3c9ce", 1), "strip", shared, paving(8, 16)),
    stone: surface(masonry("stone", "#d2d7dc", 1), "stone", shared, STONE_CODE),
    cut: surface(make({ color: "#5d6469", roughness: 0.9 }), "cut", shared, CUT_CODE),
    tile: surface(make({ color: "#434a50", roughness: 0.92, side: THREE.DoubleSide }), "tile", shared, roofTiles(ROOF_UV)),
    farTile: surface(make({ color: "#373e43", roughness: 0.94 }), "far-tile", shared, roofTiles(FAR_ROOF_UV)),
    paint: surface(make({ roughness: 0.5, normalMap: textures.woodNormal, normalScale: new THREE.Vector2(0.14, 0.14) }), "paint", shared, PAINT_CODE),
    deco: surface(make({ map: deco, roughness: 0.75 }), "deco", shared, DECO_CODE),
    paper: surface(make({ color: "#c8c4b7", roughness: 0.95 }), "paper", lit, PAPER_CODE),
    glass: surface(make({ color: "#07090b", roughness: 0.04, envMapIntensity: 1.6 }), "glass", lit, GLASS_CODE),
    plaster: surface(make({ map: textures.plaster, normalMap: textures.plasterNormal, roughness: 0.94 }), "plaster", shared, PLASTER_CODE),
    metal: surface(make({ color: "#a9803c", roughness: 0.34, metalness: 0.9 }), "metal", shared, METAL_CODE),
  };
}
