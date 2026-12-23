/**
 * 小院周围的地形与地表分布。
 *
 * 院内保持平整（与人物寻路、房屋、篱笆的 y=0 对齐），向外逐渐起伏成丘陵。
 * 地表遮罩同时驱动地面着色和草叶生长：石径、墙根、树根、车位都只在这里描述一次。
 */
import * as THREE from "three";
import { COTTAGE_TREES } from "@/lib/cottageTreeLayout";
import { COTTAGE_PARKING_WEAR, COTTAGE_PICKUP_POSITION } from "@/lib/cottageVehicleLayout";
import { COTTAGE_YARD } from "@/lib/cottageYard";
import { DEFAULT_HOUSE_SPEC } from "@/lib/geoBuildings";
import { GARDEN_POND } from "@/lib/gardenPondLayout";
import { fbm2, segmentDistance, smoothstep } from "@/lib/cottage/random";

export const GROUND_LEVEL = -0.03;
export const TERRAIN_RADIUS = 1500;

/** 院子中心；遮罩与平地都以它为原点。 */
export const YARD_CENTER = { x: 3, z: 3.5 } as const;
export const MASK_SIZE_METERS = 72;
const MASK_RESOLUTION = 768;

/** 院门外的乡间土路，蜿蜒通向远处。 */
export const LANE_POINTS: readonly (readonly [number, number])[] = [
  [2.25, 15.4], [2.5, 20], [4.2, 26], [8, 33], [13, 42], [16, 56], [12, 78], [-4, 110], [-30, 150], [-52, 210], [-40, 300],
];

/** 前院石径与通往池塘的岔路。 */
export const PATH_SEGMENTS: readonly (readonly [number, number, number, number, number])[] = [
  [2.25, 6.0, 2.25, 15.6, 0.72],
  [2.6, 8.6, 8.6, 9.3, 0.52],
];

export function laneDistance(x: number, z: number): number {
  let best = Infinity;
  for (let i = 1; i < LANE_POINTS.length; i += 1) {
    const [ax, az] = LANE_POINTS[i - 1];
    const [bx, bz] = LANE_POINTS[i];
    best = Math.min(best, segmentDistance(x, z, ax, az, bx, bz));
  }
  return best;
}

export function terrainHeight(x: number, z: number): number {
  const r = Math.hypot(x - YARD_CENTER.x, z - YARD_CENTER.z);
  const open = smoothstep(42, 130, r);
  if (open <= 0) {
    // 池底低于水面，岸石与泥岸遮住过渡处的网格边缘。
    const basin = Math.hypot((x - GARDEN_POND.x) / (GARDEN_POND.waterRx + 0.12), (z - GARDEN_POND.z) / (GARDEN_POND.waterRz + 0.12));
    return GROUND_LEVEL - 0.4 * (1 - smoothstep(1.1, 1.42, basin));
  }
  const near = (fbm2(x * 0.011 + 3.1, z * 0.011 - 7.4, 3) - 0.48) * 13 * open;
  const rise = smoothstep(150, 900, r);
  const ridges = Math.pow(fbm2(x * 0.0026 - 11.7, z * 0.0026 + 5.2, 4), 1.4) * 175 * rise;
  // 地平线外圈继续抬升，形成层层远山，也遮住地形边缘。
  const rim = smoothstep(850, 1450, r) * (30 + 46 * fbm2(x * 0.0035, z * 0.0035, 3));
  return GROUND_LEVEL + near + ridges + rim;
}

/** 极坐标网格：近处密、远处疏，约 4.3 万个三角形。 */
export function buildTerrainGeometry(): THREE.BufferGeometry {
  const rings = 116;
  const sectors = 192;
  const positions = new Float32Array((rings * sectors + 1) * 3);
  const { x: cx, z: cz } = YARD_CENTER;
  positions.set([cx, GROUND_LEVEL, cz], 0);
  for (let ring = 0; ring < rings; ring += 1) {
    const t = (ring + 1) / rings;
    const radius = 34 * t + (TERRAIN_RADIUS - 34) * Math.pow(t, 3.6);
    for (let s = 0; s < sectors; s += 1) {
      const angle = ((s + (ring % 2) * 0.5) / sectors) * Math.PI * 2;
      const x = cx + Math.cos(angle) * radius;
      const z = cz + Math.sin(angle) * radius;
      positions.set([x, terrainHeight(x, z), z], (1 + ring * sectors + s) * 3);
    }
  }
  const index: number[] = [];
  for (let s = 0; s < sectors; s += 1) index.push(0, 1 + ((s + 1) % sectors), 1 + s);
  for (let ring = 0; ring < rings - 1; ring += 1) {
    for (let s = 0; s < sectors; s += 1) {
      const n = (s + 1) % sectors;
      const a = 1 + ring * sectors + s;
      const b = 1 + ring * sectors + n;
      const c = a + sectors;
      const d = b + sectors;
      if (ring % 2 === 0) index.push(a, b, c, b, d, c);
      else index.push(a, d, c, a, b, d);
    }
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute("position", new THREE.BufferAttribute(positions, 3));
  geometry.setIndex(index);
  geometry.computeVertexNormals();
  return geometry;
}

export type GroundCover = {
  /** 草的高度系数：0 裸露，1 为正常草坪。 */
  grass: number;
  soil: number;
  /** 0 修剪草坪，1 高草草甸。 */
  meadow: number;
  gravel: number;
};

export function groundCover(x: number, z: number): GroundCover {
  const rough = fbm2(x * 0.9, z * 0.9, 3) - 0.5;
  const fine = fbm2(x * 2.7 + 40, z * 2.7, 2) - 0.5;
  const yard = COTTAGE_YARD;
  let grass = 1;
  let soil = 0;
  let gravel = 0;

  // 篱笆外与篱脚的草没人修剪。
  const outside = Math.max(yard.minX - x, x - yard.maxX, yard.minZ - z, z - yard.maxZ);
  let meadow = smoothstep(-0.55, 0.5, outside + rough * 0.7);

  const halfX = DEFAULT_HOUSE_SPEC.width * 0.5;
  const halfZ = DEFAULT_HOUSE_SPEC.depth * 0.5;
  const wall = Math.hypot(Math.max(Math.abs(x) - halfX, 0), Math.max(Math.abs(z) - halfZ, 0));
  // 屋前与右墙是翻过土的花境，其余墙根只有窄窄的散水。
  const bed = (z > halfZ - 0.4 && Math.abs(x) < halfX + 1.1) || (x > halfX - 0.4 && Math.abs(z) < halfZ + 1.1) ? 1.15 : 0.35;
  soil = Math.max(soil, 1 - smoothstep(bed - 0.16, bed + 0.12, wall + rough * 0.3));
  if (wall <= 0) grass = 0;

  for (const [ax, az, bx, bz, half] of PATH_SEGMENTS) {
    const d = segmentDistance(x, z, ax, az, bx, bz) + rough * 0.22;
    grass = Math.min(grass, 0.16 + 0.84 * smoothstep(half - 0.12, half + 0.5, d));
    soil = Math.max(soil, (1 - smoothstep(half - 0.05, half + 0.32, d + fine * 0.25)) * 0.8);
  }

  for (const tree of COTTAGE_TREES) {
    const d = Math.hypot(x - tree.position[0], z - tree.position[2]) + rough * 1.1;
    const bare = 1 - smoothstep(tree.wearInner * 0.45, tree.wearOuter * 0.72, d);
    soil = Math.max(soil, bare * 0.85);
    grass = Math.min(grass, 1 - bare * 0.8);
  }

  const pond = Math.hypot(
    (x - GARDEN_POND.x) / (GARDEN_POND.waterRx + 0.35),
    (z - GARDEN_POND.z) / (GARDEN_POND.waterRz + 0.35),
  );
  if (pond < 1.02) grass = 0;
  soil = Math.max(soil, 1 - smoothstep(1.0, 1.16, pond + rough * 0.2));
  meadow = Math.max(meadow, (1 - smoothstep(1.2, 1.6, pond)) * 0.55);

  // 皮卡停在压实的碎石地上，两道车辙延伸到院后。
  const carX = x - COTTAGE_PICKUP_POSITION[0];
  const carZ = z - COTTAGE_PICKUP_POSITION[2];
  const pad = Math.max(Math.abs(carX) - COTTAGE_PARKING_WEAR.halfWidth - 0.35, Math.abs(carZ) - COTTAGE_PARKING_WEAR.halfLength - 0.5);
  gravel = Math.max(gravel, 1 - smoothstep(-0.25, 0.4, pad + rough * 0.9));
  const rut = Math.abs(Math.abs(carX) - COTTAGE_PARKING_WEAR.tireOffset);
  const drive = carZ < 0 ? (1 - smoothstep(0.16, 0.42, rut + rough * 0.3)) : 0;
  gravel = Math.max(gravel, drive * 0.85);

  const lane = laneDistance(x, z);
  const laneRut = Math.abs(lane - 0.72);
  const laneEdge = 1 - smoothstep(1.15, 1.75, lane + rough * 0.7);
  gravel = Math.max(gravel, laneEdge * (1 - smoothstep(0.3, 0.62, laneRut + rough * 0.4)) * 0.95);
  grass = Math.min(grass, 1 - laneEdge * 0.62);
  meadow *= 1 - laneEdge * 0.85;

  grass = Math.min(grass, 1 - gravel, 1 - smoothstep(0.35, 0.8, soil));
  // 踩踏留下的稀疏处，草坪不会像地毯一样均匀。
  grass *= 1 - 0.32 * smoothstep(0.58, 0.8, fbm2(x * 0.35 - 8, z * 0.35 + 2, 3)) * (1 - meadow);
  return {
    grass: Math.max(0, Math.min(1, grass)),
    soil: Math.max(0, Math.min(1, soil)),
    meadow: Math.max(0, Math.min(1, meadow)),
    gravel: Math.max(0, Math.min(1, gravel)),
  };
}

/** RGBA = 草高 / 泥土 / 草甸 / 碎石。窗口外沿用边缘像素（草甸）。 */
export function buildGroundMask(): THREE.DataTexture {
  const data = new Uint8Array(MASK_RESOLUTION * MASK_RESOLUTION * 4);
  for (let row = 0; row < MASK_RESOLUTION; row += 1) {
    const z = YARD_CENTER.z + ((row + 0.5) / MASK_RESOLUTION - 0.5) * MASK_SIZE_METERS;
    for (let col = 0; col < MASK_RESOLUTION; col += 1) {
      const x = YARD_CENTER.x + ((col + 0.5) / MASK_RESOLUTION - 0.5) * MASK_SIZE_METERS;
      const cover = groundCover(x, z);
      const at = (row * MASK_RESOLUTION + col) * 4;
      data[at] = cover.grass * 255;
      data[at + 1] = cover.soil * 255;
      data[at + 2] = cover.meadow * 255;
      data[at + 3] = cover.gravel * 255;
    }
  }
  const texture = new THREE.DataTexture(data, MASK_RESOLUTION, MASK_RESOLUTION, THREE.RGBAFormat);
  texture.minFilter = THREE.LinearMipmapLinearFilter;
  texture.magFilter = THREE.LinearFilter;
  texture.generateMipmaps = true;
  texture.anisotropy = 4;
  texture.needsUpdate = true;
  return texture;
}

/** 地面与草叶共用的取样和着色函数，保证草根与地面颜色一致。 */
export const TONE_SIZE_METERS = 128;

export const NOISE_GLSL = /* glsl */ `
  float gHash(vec2 p) {
    vec3 q = fract(vec3(p.xyx) * 0.1031);
    q += dot(q, q.yzx + 33.33);
    return fract((q.x + q.y) * q.z);
  }
  float gNoise(vec2 p) {
    vec2 i = floor(p), f = fract(p);
    vec2 u = f * f * (3.0 - 2.0 * f);
    return mix(mix(gHash(i), gHash(i + vec2(1.0, 0.0)), u.x), mix(gHash(i + vec2(0.0, 1.0)), gHash(i + vec2(1.0)), u.x), u.y);
  }
  float gFbm(vec2 p) {
    return gNoise(p) * 0.53 + gNoise(p * 2.07 + 11.3) * 0.29 + gNoise(p * 4.3 - 5.1) * 0.18;
  }
`;

export const GROUND_GLSL = /* glsl */ `
  uniform sampler2D uGroundMask;
  vec4 groundCoverAt(vec2 wp) {
    return texture2D(uGroundMask, (wp - vec2(${YARD_CENTER.x.toFixed(1)}, ${YARD_CENTER.z.toFixed(1)})) / ${MASK_SIZE_METERS.toFixed(1)} + 0.5);
  }
  ${NOISE_GLSL}
  /** 四层预先算好的噪声：大斑、中斑、暗斑、长势；见 groundTones.ts。 */
  uniform sampler2D uGroundTones;
  vec4 groundTonesAt(vec2 wp) { return texture2D(uGroundTones, wp / ${TONE_SIZE_METERS.toFixed(1)} + 0.5); }
  /** 草的线性反照率：冷暖斑块、枯黄和三叶草暗斑。 */
  vec3 grassAlbedo(vec4 tones, float meadow) {
    float broad = tones.r;
    float patchy = tones.g;
    vec3 lawn = mix(vec3(0.058, 0.105, 0.018), vec3(0.108, 0.155, 0.034), smoothstep(0.25, 0.75, broad));
    lawn = mix(lawn, vec3(0.17, 0.165, 0.055), smoothstep(0.56, 0.86, patchy) * 0.55);
    lawn = mix(lawn, vec3(0.036, 0.082, 0.018), smoothstep(0.62, 0.8, tones.b) * 0.6);
    vec3 wild = mix(vec3(0.062, 0.09, 0.022), vec3(0.15, 0.137, 0.052), smoothstep(0.35, 0.8, broad * 0.6 + patchy * 0.4));
    return mix(lawn, wild, meadow * 0.85);
  }
`;
