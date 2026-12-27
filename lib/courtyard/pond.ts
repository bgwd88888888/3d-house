/** 锦鲤池：岸线、池底与叠石驳岸、水面、荷叶与锦鲤的几何。岸线同时用来裁切院中铺地。 */
import * as THREE from "three";
import { Builder, type Point3, type Rgb } from "@/lib/courtyard/builder";
import { KOI_POND } from "@/lib/courtyard/layout";
import { boulder, placed, pushMesh, sedge, type RawMesh } from "@/lib/courtyard/rockery";
import { seeded, smoothstep } from "@/lib/cottage/random";

/** 岸线控制点（单位半径）；南岸向内凹一块，免得读成椭圆。 */
const SHORE: readonly (readonly [number, number])[] = [
  [1, 0.04], [0.9, 0.56], [0.56, 0.95], [0.16, 0.86], [-0.16, 0.6], [-0.48, 0.74], [-0.8, 0.72],
  [-1, 0.1], [-0.86, -0.52], [-0.46, -0.9], [0.02, -0.8], [0.44, -0.98], [0.84, -0.64],
];

const shore = new THREE.CatmullRomCurve3(
  SHORE.map(([x, z]) => new THREE.Vector3(x * KOI_POND.radiusX, 0, z * KOI_POND.radiusZ)), true, "centripetal",
);

/** 岸线多边形（世界坐标 [x, z]），由东经南、西、北绕回，首尾不重复。 */
export function pondOutline(segments = 72): [number, number][] {
  return shore.getSpacedPoints(segments).slice(0, segments).map((p) => [KOI_POND.x + p.x, KOI_POND.z + p.z]);
}

const SHORE_RADII = pondOutline(180).map(([x, z]) => [Math.atan2(z - KOI_POND.z, x - KOI_POND.x), Math.hypot(x - KOI_POND.x, z - KOI_POND.z)] as const);

/** 池心朝某个方向到岸线的距离；锦鲤按它的比例游动，不会撞岸。 */
export function shoreRadius(angle: number): number {
  const wrapped = Math.atan2(Math.sin(angle), Math.cos(angle));
  let best = SHORE_RADII[0], second = SHORE_RADII[1], d0 = 9, d1 = 9;
  for (const entry of SHORE_RADII) {
    const d = Math.abs(Math.atan2(Math.sin(entry[0] - wrapped), Math.cos(entry[0] - wrapped)));
    if (d < d0) { second = best; d1 = d0; best = entry; d0 = d; }
    else if (d < d1) { second = entry; d1 = d; }
  }
  return (best[1] * d1 + second[1] * d0) / (d0 + d1 || 1);
}

/** 从岸线向内收的一圈圈多边形；level 为 [收缩比例, 高度]。 */
function terraces(levels: readonly (readonly [number, number])[], segments: number): RawMesh {
  const outline = pondOutline(segments);
  const mesh: RawMesh = { position: [], index: [] };
  levels.forEach(([scale, y], r) => {
    outline.forEach(([x, z], s) => {
      mesh.position.push(KOI_POND.x + (x - KOI_POND.x) * scale, y, KOI_POND.z + (z - KOI_POND.z) * scale);
      if (r === 0) return;
      const at = r * segments, next = (s + 1) % segments;
      mesh.index.push(at - segments + s, at + s, at + next, at - segments + s, at + next, at - segments + next);
    });
  });
  const last = (levels.length - 1) * segments;
  mesh.position.push(KOI_POND.x, levels[levels.length - 1][1], KOI_POND.z);
  for (let s = 0; s < segments; s += 1) mesh.index.push(levels.length * segments, last + ((s + 1) % segments), last + s);
  return mesh;
}

/** 已落位的岸石：中心、朝向与平面半径，种草时避开。 */
type Footprint = { x: number; z: number; yaw: number; long: number; wide: number };

/** 池底与驳岸。岸石分三层：水下垫脚石、压岸石、缝隙里的碎石；北岸局部再叠一层。 */
function embankment(b: Builder): Footprint[] {
  const stones: Footprint[] = [];
  const surface: number[][] = [];
  /** 四个方向都有承托时返回石面高度，否则为 0。 */
  const support = (x: number, z: number, reach: number) => {
    const tops = [0, 0, 0, 0];
    for (const [px, py, pz] of surface) {
      const away = Math.hypot(px - x, pz - z);
      if (away > reach || away < reach * 0.4) continue;
      const side = (px > x ? 1 : 0) + (pz > z ? 2 : 0);
      tops[side] = Math.max(tops[side], py);
    }
    const [low, high] = [Math.min(...tops), Math.max(...tops)];
    return low > 0.14 && high - low < 0.16 ? (low + high) / 2 : 0;
  };
  const depth = KOI_POND.waterLevel - 0.55;
  pushMesh(b, "stone", terraces([[1.022, 0.006], [1, 0.006], [0.996, -0.3], [0.93, -0.5], [0.8, depth], [0.4, depth - 0.02]], 72), [1, 0.2], () => [0.42, 0.42, 0.36]);
  const rand = seeded(23);
  const length = shore.getLength();
  const lay = (u: number, out: number, y: number, size: Point3, detail: number, flat: boolean, tone: number, yaw = 0, pitch = 0) => {
    const p = shore.getPointAt(((u % 1) + 1) % 1);
    const t = shore.getTangentAt(((u % 1) + 1) % 1);
    const at = { x: KOI_POND.x + p.x + t.z * out, z: KOI_POND.z + p.z - t.x * out, yaw: Math.atan2(-t.z, t.x) + yaw };
    const rock = placed(boulder(rand, size, detail, flat), at.x, y, at.z, at.yaw, pitch);
    if (y > -0.2) stones.push({ ...at, long: size[0], wide: size[2] });
    for (let i = 0; i < rock.position.length; i += 3) if (rock.position[i + 1] > 0) surface.push(rock.position.slice(i, i + 3));
    const warm = 0.94 + rand() * 0.12;
    pushMesh(b, "stone", rock, [1, 0.42], (_x, py) => {
      const v = tone * (0.6 + 0.4 * smoothstep(-0.05, 0.16, py));
      return [v * warm, v, v * (2 - warm) * 0.98];
    });
  };

  for (let i = 0; i < 24; i += 1) {
    const half = 0.26 + rand() * 0.18;
    lay((i + rand() * 0.5) / 24, -0.06 - rand() * 0.1, -0.36 - rand() * 0.07, [half, 0.2 + rand() * 0.06, 0.22 + rand() * 0.1], 3, false, 0.85, (rand() - 0.5) * 0.5);
  }

  // 压岸石首尾相接地走一圈；南岸低、北岸高，人在南边能看见水面。
  let travelled = 0;
  while (travelled < length - 0.35) {
    const half = Math.min(0.22 + 0.42 * rand() ** 1.5, (length - travelled) / 1.7);
    const u = (travelled + half * 0.86) / length;
    const north = smoothstep(0.5, -1.4, shore.getPointAt(Math.min(u, 0.999)).z);
    const high = 0.15 + rand() * 0.12 + north * (0.06 + rand() * 0.16);
    const wide = 0.24 + rand() * 0.14 + half * 0.12;
    lay(u, wide * (0.25 + rand() * 0.3), high * 0.12, [half, high, wide], half > 0.42 ? 6 : 5, rand() < 0.7, 0.78 + rand() * 0.34, (rand() - 0.5) * 0.36, (rand() - 0.5) * 0.12);
    travelled += half * 1.72;
  }

  // 几块立石压阵脚，南岸凹处挑出一块钓鱼坐石。
  lay(0.585, 0.24, 0.24, [0.36, 0.52, 0.28], 6, false, 0.96, 0.4);
  lay(0.625, 0.4, 0.12, [0.3, 0.3, 0.24], 5, false, 0.86, -0.5);
  lay(0.86, 0.3, 0.16, [0.42, 0.42, 0.3], 6, false, 0.92, -0.3);
  lay(0.305, 0.08, 0.17, [0.66, 0.14, 0.42], 7, true, 1.06, 0.1);
  // 第二层石头只叠在四面都有承托的宽石上，嵌进去小半，免得像垒起来的石塔。
  for (let i = 0; i < 14; i += 1) {
    const u = 0.5 + i * 0.034, out = 0.2 + rand() * 0.2, half = 0.26 + rand() * 0.16, tall = 0.1 + rand() * 0.08;
    const p = shore.getPointAt(u), t = shore.getTangentAt(u);
    const top = support(KOI_POND.x + p.x + t.z * out, KOI_POND.z + p.z - t.x * out, half * 0.8);
    if (top > 0) lay(u, out, top + tall * 0.1, [half, tall, half * 0.72], 5, rand() < 0.6, 0.8 + rand() * 0.28, (rand() - 0.5) * 0.7, (rand() - 0.5) * 0.24);
  }

  for (let i = 0; i < 34; i += 1) {
    const size = 0.06 + 0.1 * rand() ** 1.6;
    lay(rand(), 0.3 + rand() * 0.24, size * 0.3, [size * 1.3, size * 0.8, size], 2, false, 0.75 + rand() * 0.4, rand() * 6);
  }
  return stones;
}

const LEAF: Rgb = [0.044, 0.1, 0.046];
/** uv.y 的整数部分 / 2 为部位：0 叶、1 花瓣、2 茎与草叶；摆动幅度折进 uv.x 的整数部分（草茎直接用 uv.x）。 */
const SWAY_STEPS = 200;

/** 荷叶：盾形叶面中心下凹、边缘起伏，细茎从 root 弯上来；floating 时贴水，无茎。 */
export function lotusLeaf(b: Builder, rand: () => number, root: Point3, height: number, radius: number, floating = false) {
  const [rings, sides] = floating ? [2, 22] : [4, 28];
  const lean = floating ? 0 : 0.12 + rand() * 0.42;
  const heading = rand() * Math.PI * 2;
  const phase = rand() * 6;
  const tone = 0.78 + rand() * 0.42;
  const old = rand() < 0.12 ? 0.4 : rand() * 0.14;
  const drift = floating ? 0 : height * (0.08 + rand() * 0.16);
  const top: Point3 = [root[0] + Math.cos(heading) * drift, root[1] + height, root[2] + Math.sin(heading) * drift];
  const sway = floating ? 0 : Math.round(0.03 * Math.min(1, height) * SWAY_STEPS);
  const tilt = new THREE.Matrix4().makeRotationAxis(new THREE.Vector3(Math.sin(heading), 0, -Math.cos(heading)), -lean).setPosition(top[0], top[1], top[2]);
  const mesh: RawMesh = { position: [0, 0, 0], index: [] };
  const uv: [number, number][] = [[sway, 0.001]];
  // 浮叶在一侧裂开一道窄口。
  const gap = floating ? 0.3 : 0;
  for (let r = 1; r <= rings; r += 1) for (let s = 0; s <= sides; s += 1) {
    const a = gap / 2 + (s / sides) * (Math.PI * 2 - gap);
    const t = r / rings;
    const wave = 0.1 * Math.sin(a * 2 + phase) + 0.07 * Math.sin(a * 3 - phase * 2) + 0.035 * Math.sin(a * 5 + phase);
    const y = floating ? 0.02 * t ** 5 + 0.006 * Math.sin(a * 5 + phase) * t : 0.34 * t ** 1.5 - 0.12 * t ** 4 + wave * t * t;
    const reach = t * (1 + 0.03 * Math.sin(a * 4 + phase * 3));
    mesh.position.push(Math.cos(a) * reach * radius, y * radius, Math.sin(a) * reach * radius);
    uv.push([sway + Math.min(0.999, a / (Math.PI * 2)), t * 0.999]);
    if (s === 0) continue;
    const at = 1 + (r - 1) * (sides + 1) + s;
    if (r === 1) mesh.index.push(0, at, at - 1);
    else mesh.index.push(at - sides - 2, at, at - 1, at - sides - 2, at - sides - 1, at);
  }
  b.within(tilt, () => {
    pushMesh(b, "paint", mesh, uv, (x, _y, z) => {
      const rim = Math.min(1, Math.hypot(x, z) / radius) ** 6;
      return [(LEAF[0] + 0.12 * old + 0.05 * rim * old) * tone, LEAF[1] * tone, (LEAF[2] - 0.02 * old) * tone];
    });
  });
  if (!floating) stem(b, root, top, 0.0075 + radius * 0.012, sway / SWAY_STEPS, [0.06, 0.098, 0.034]);
}

function stem(b: Builder, root: Point3, top: Point3, radius: number, sway: number, color: Rgb) {
  const [sides, steps] = [5, 4];
  const ids = Array.from({ length: (steps + 1) * sides }, (_, i) => {
    const t = Math.floor(i / sides) / steps, a = ((i % sides) / sides) * Math.PI * 2;
    return b.vertex("paint",
      root[0] + (top[0] - root[0]) * t * t + Math.cos(a) * radius, root[1] + (top[1] - root[1]) * t, root[2] + (top[2] - root[2]) * t * t + Math.sin(a) * radius,
      Math.cos(a), 0, Math.sin(a), sway * t, 4.5, color);
  });
  for (let i = 0; i < steps * sides; i += 1) {
    const next = i % sides === sides - 1 ? i + 1 - sides : i + 1;
    b.triangle("paint", ids[i], ids[i + sides], ids[next]);
    b.triangle("paint", ids[next], ids[i + sides], ids[next + sides]);
  }
}

/** 花瓣：open 为与竖轴的夹角，瓣面内凹、尖端微收。 */
function petal(b: Builder, angle: number, open: number, length: number, width: number, sway: number, deep: Rgb) {
  const mesh: RawMesh = { position: [], index: [] };
  const uv: [number, number][] = [];
  const [rows, columns] = [5, 4];
  for (let i = 0; i <= rows; i += 1) for (let j = 0; j <= columns; j += 1) {
    const v = i / rows, u = j / columns - 0.5;
    const half = width * Math.sin(Math.PI * Math.min(0.998, 0.1 + 0.9 * v ** 1.15)) ** 0.75;
    const lean = open * (0.55 + 0.6 * v - 0.35 * v * v * v);
    const cup = (0.25 - u * u) * 0.9 * width;
    const out = Math.sin(lean) * v * length + Math.cos(lean) * cup + 0.008, up = Math.cos(lean) * v * length - Math.sin(lean) * cup;
    mesh.position.push(Math.cos(angle) * out - Math.sin(angle) * u * half * 2, up, Math.sin(angle) * out + Math.cos(angle) * u * half * 2);
    uv.push([sway + j / columns * 0.99, 2 + v * 0.99]);
    if (i === 0 || j === 0) continue;
    const at = i * (columns + 1) + j;
    mesh.index.push(at - columns - 2, at, at - 1, at - columns - 2, at - columns - 1, at);
  }
  pushMesh(b, "paint", mesh, uv, (px, py, pz) => {
    const t = Math.min(1, Math.hypot(px, py, pz) / length) ** 1.3;
    return [0.64 + (deep[0] - 0.64) * t, 0.56 + (deep[1] - 0.56) * t, 0.48 + (deep[2] - 0.48) * t];
  });
}

const PINK: Rgb = [0.62, 0.16, 0.31];
const BLUSH: Rgb = [0.68, 0.44, 0.52];

/** 荷花（bloom 0 为花苞、1 为盛开），花心带莲蓬与一圈花蕊。 */
export function lotusFlower(b: Builder, rand: () => number, root: Point3, height: number, size: number, bloom: number) {
  const heading = rand() * Math.PI * 2;
  const top: Point3 = [root[0] + Math.cos(heading) * height * 0.08, root[1] + height, root[2] + Math.sin(heading) * height * 0.08];
  const sway = Math.round(0.03 * Math.min(1, height) * SWAY_STEPS);
  const deep = rand() < 0.65 ? PINK : BLUSH;
  if (height > 0.1) stem(b, root, [top[0], top[1] + 0.01, top[2]], 0.009, sway / SWAY_STEPS, [0.07, 0.1, 0.036]);
  b.place(...top, rand() * 6, () => {
    const layers = bloom < 0.3 ? [[7, 0.1, 1]] : [[8, 1.35, 1], [7, 0.98, 0.98], [6, 0.6, 0.86]];
    layers.forEach(([count, open, scale], layer) => {
      for (let i = 0; i < count; i += 1) {
        petal(b, ((i + layer * 0.5 + rand() * 0.18) / count) * Math.PI * 2, open * (0.35 + 0.65 * bloom) + (rand() - 0.5) * 0.1, size * scale * (0.94 + rand() * 0.12), size * (bloom < 0.3 ? 0.24 : 0.34), sway, deep);
      }
    });
    if (bloom < 0.3) return;
    const lathe = (profile: readonly (readonly [number, number])[], color: Rgb) => profile.slice(1).forEach(([r1, y1], k) => {
      const [r0, y0] = profile[k];
      for (let s = 0; s < 10; s += 1) {
        const [a, c] = [(s / 10) * 6.2832, ((s + 1) / 10) * 6.2832];
        const at = (r: number, y: number, q: number): Point3 => [Math.sin(q) * r * size, y * size, Math.cos(q) * r * size];
        b.quad("paint", at(r0, y0, a), at(r0, y0, c), at(r1, y1, c), at(r1, y1, a), color, [sway / SWAY_STEPS, 4.5, sway / SWAY_STEPS, 4.5]);
      }
    });
    lathe([[0.07, 0], [0.12, 0.16], [0.17, 0.26], [0.155, 0.275], [0.001, 0.27]], [0.3, 0.3, 0.05]);
    for (let i = 0; i < 26; i += 1) {
      const a = (i / 26) * 6.2832, r = 0.2 + rand() * 0.07, w = 0.012;
      const [c, s] = [Math.cos(a), Math.sin(a)];
      b.quad("paint", [(0.09 * c + w * s) * size, 0.03 * size, (0.09 * s - w * c) * size], [(0.09 * c - w * s) * size, 0.03 * size, (0.09 * s + w * c) * size],
        [(r * c - w * s) * size, 0.25 * size, (r * s + w * c) * size], [(r * c + w * s) * size, 0.25 * size, (r * s - w * c) * size], [0.62, 0.42, 0.08], [sway / SWAY_STEPS, 4.5, sway / SWAY_STEPS, 4.5]);
    }
  });
}

/** 池中荷：立叶聚在西北角，浮叶散在两处，中间留出整片水面看鱼。 */
function planting(b: Builder, stones: readonly Footprint[]) {
  const rand = seeded(47);
  const { x, z, waterLevel } = KOI_POND;
  const spot = (cx: number, cz: number, spread: number): Point3 => {
    const a = rand() * Math.PI * 2, r = Math.sqrt(rand()) * spread;
    const dx = cx + Math.cos(a) * r * 1.3, dz = cz + Math.sin(a) * r;
    const fit = Math.min(1, (shoreRadius(Math.atan2(dz, dx)) - 0.42) / Math.hypot(dx, dz));
    return [x + dx * fit, waterLevel, z + dz * fit];
  };
  for (let i = 0; i < 17; i += 1) {
    const at = spot(-2, -0.95, 0.85);
    lotusLeaf(b, rand, [at[0], waterLevel - 0.3, at[2]], 0.5 + rand() * 0.62, 0.17 + rand() * 0.12);
  }
  for (const [bloom, height] of [[1, 1.16], [0.75, 0.98], [0, 1.22], [0, 0.86]] as const) {
    const at = spot(-1.95, -0.9, 0.7);
    lotusFlower(b, rand, [at[0], waterLevel - 0.3, at[2]], height, 0.13, bloom);
  }
  const pads: [number, number, number][] = [];
  for (const [cx, cz, spread, count] of [[-1.7, -0.5, 1.05, 15], [2.1, 1.1, 0.7, 11], [1.6, -1.5, 0.45, 6]] as const) {
    for (let i = 0; i < count; i += 1) {
      const radius = 0.075 + rand() * 0.075;
      for (let attempt = 0; attempt < 12; attempt += 1) {
        const at = spot(cx, cz, spread);
        if (pads.some(([px, pz, pr]) => Math.hypot(px - at[0], pz - at[2]) < (pr + radius) * 0.86)) continue;
        pads.push([at[0], at[2], radius]);
        lotusLeaf(b, rand, [at[0], waterLevel + 0.004 + pads.length * 0.0003, at[2]], 0, radius, true);
        break;
      }
    }
  }
  // 石缝里的书带草，软化石头与砖地的交界；落在石头里的位置作罢。
  const buried = (px: number, pz: number) => stones.some((stone) => {
    const [dx, dz] = [px - stone.x, pz - stone.z], [c, s] = [Math.cos(stone.yaw), Math.sin(stone.yaw)];
    return Math.hypot((c * dx - s * dz) / stone.long, (s * dx + c * dz) / stone.wide) < 0.88;
  });
  for (let i = 0; i < 260; i += 1) {
    const p = shore.getPointAt(rand()), out = 1.02 + rand() * 0.13;
    const [px, pz] = [x + p.x * out, z + p.z * out];
    if (!buried(px, pz)) sedge(b, rand, px, 0, pz, 0.14 + rand() * 0.13);
  }
  lotusFlower(b, rand, [x + 2, waterLevel - 0.005, z + 0.95], 0.02, 0.085, 0.85);
}

/** 石料写入 "stone"，水面写入 "glass"（uv.x 为水体浓度，uv.y = 1 表示映出后园），草叶写入 "paint"。 */
export function buildPond(): Builder {
  const b = new Builder();
  planting(b, embankment(b));
  const levels = [[1, 0.16], [0.94, 0.26], [0.84, 0.42], [0.6, 0.55], [0.3, 0.6]] as const;
  const water = terraces(levels.map(([scale]) => [scale, KOI_POND.waterLevel] as const), 72);
  pushMesh(b, "glass", water, Array.from({ length: water.position.length / 3 }, (_, i) => [levels[Math.floor(i / 72)]?.[1] ?? 0.6, 1] as const), () => [1, 1, 1]);
  return b;
}

/** 单位长度的锦鲤，头朝 +Z；uv 为 [自吻至尾 0..1, 部位]，部位 0 鱼身、1 鳍、2 眼。 */
export function koiGeometry(): THREE.BufferGeometry {
  const b = new Builder();
  const profile: readonly (readonly [number, number, number])[] = [
    [0, 0.014, 0.012], [0.03, 0.036, 0.03], [0.08, 0.055, 0.052], [0.15, 0.072, 0.075], [0.24, 0.083, 0.092], [0.34, 0.086, 0.1],
    [0.45, 0.08, 0.098], [0.56, 0.066, 0.085], [0.66, 0.048, 0.067], [0.74, 0.032, 0.05], [0.8, 0.02, 0.04],
  ];
  const sides = 12;
  const body: RawMesh = { position: [], index: [] };
  const uv: [number, number][] = [];
  profile.forEach(([t, half, tall], r) => {
    for (let s = 0; s < sides; s += 1) {
      const a = (s / sides) * Math.PI * 2;
      // 背脊略高、腹部略平。
      body.position.push(Math.sin(a) * half, Math.cos(a) * tall * (Math.cos(a) > 0 ? 1 : 0.8), 0.5 - t);
      uv.push([t, 0]);
      if (r === 0) continue;
      const at = r * sides, next = (s + 1) % sides;
      body.index.push(at - sides + s, at + next, at + s, at - sides + s, at - sides + next, at + next);
    }
  });
  pushMesh(b, "paint", body, uv, () => [1, 1, 1]);

  /** 鳍：root 与 tip 两条边之间的薄片。 */
  const fin = (rows: readonly (readonly [Point3, Point3])[]) => {
    const mesh: RawMesh = { position: rows.flatMap(([p, q]) => [...p, ...q]), index: [] };
    for (let i = 1; i < rows.length; i += 1) mesh.index.push(i * 2 - 2, i * 2 - 1, i * 2 + 1, i * 2 - 2, i * 2 + 1, i * 2);
    pushMesh(b, "paint", mesh, rows.flatMap(([p, q]) => [[0.5 - p[2], 1] as const, [0.5 - q[2], 1.6] as const]), () => [1, 1, 1]);
  };
  // 尾鳍分叉、上下两叶；背鳍前高后低。
  fin([[[0, 0.03, -0.29], [0.004, 0.13, -0.5]], [[0, 0.014, -0.3], [0.012, 0.075, -0.47]], [[0, 0, -0.3], [0.016, 0, -0.42]], [[0, -0.014, -0.3], [0.012, -0.07, -0.47]], [[0, -0.028, -0.29], [0.004, -0.115, -0.49]]]);
  fin([[[0, 0.088, 0.2], [0, 0.14, 0.15]], [[0, 0.09, 0.12], [0, 0.145, 0.07]], [[0, 0.08, 0.02], [0, 0.118, -0.03]], [[0, 0.06, -0.09], [0, 0.082, -0.13]]]);
  fin([[[0, -0.05, -0.12], [0, -0.1, -0.19]], [[0, -0.035, -0.19], [0, -0.06, -0.23]]]);
  for (const s of [-1, 1]) {
    fin([[[s * 0.064, -0.026, 0.305], [s * 0.13, -0.036, 0.272]], [[s * 0.068, -0.03, 0.29], [s * 0.178, -0.044, 0.222]], [[s * 0.07, -0.033, 0.275], [s * 0.19, -0.05, 0.172]], [[s * 0.07, -0.035, 0.26], [s * 0.168, -0.052, 0.138]], [[s * 0.068, -0.036, 0.245], [s * 0.12, -0.05, 0.142]]]);
    fin([[[s * 0.05, -0.062, 0.05], [s * 0.085, -0.076, 0.022]], [[s * 0.047, -0.062, 0.035], [s * 0.102, -0.086, -0.018]], [[s * 0.045, -0.062, 0.02], [s * 0.076, -0.082, -0.045]]]);
    const eye = new THREE.IcosahedronGeometry(0.011, 1).translate(s * 0.052, 0.02, 0.415);
    const at = eye.getAttribute("uv");
    for (let i = 0; i < at.count; i += 1) at.setXY(i, 0.085, 2);
    b.geometry("paint", eye);
  }
  return b.build()[0].geometry;
}
