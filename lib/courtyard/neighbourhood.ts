/**
 * 合院四周的街坊：按胡同排布的简化四合院，越远越省面。
 *
 * 高度按真实民居取值（正脊 4.6–6.2 米）。紧邻夹道的一圈有真瓦、檐口叠涩与街门，
 * 其余屋顶用平面瓦，成片的灰瓦主要靠屋脊、山墙和天井的疏密来区分。
 */
import * as THREE from "three";
import { Builder, PAINT, type Part, type Rgb } from "@/lib/courtyard/builder";
import { LANES } from "@/lib/courtyard/paving";
import { STREET } from "@/lib/courtyard/layout";
import { roofTop, type RoofSpec } from "@/lib/courtyard/roof";
import { seeded, smoothstep } from "@/lib/cottage/random";

/** 0 紧邻夹道，1 中景，2 远景，3 只剩轮廓。 */
type Tier = 0 | 1 | 2 | 3;
type Edge = "n" | "s" | "e" | "w";
type House = {
  x: number;
  z: number;
  yaw: number;
  /** 面阔、进深（柱中线），檐柱处瓦面高 */
  length: number;
  depth: number;
  eave: number;
  front: "bays" | "gate" | "temple" | "blank";
  /** 后墙所临的地块边 */
  edge?: Edge;
  storeys?: 2;
  glaze?: Rgb;
};
type Spot = { x: number; z: number; height: number };
type Plan = { houses: House[]; trees: Spot[]; crossWall?: number };
type Lot = { x: number; z: number; yaw: number; w: number; d: number; tier: Tier; entrance: "n" | "s"; lanes: Edge[]; kind: "home" | "garden" | "temple"; grand: number };

export type Footprint = { x: number; z: number; yaw: number; length: number; depth: number; eave: number; ridge: number };
export type YardPlot = { x: number; z: number; yaw: number; w: number; d: number; green: boolean };
export type Neighbourhood = {
  chunks: { key: string; builder: Builder; cast: boolean }[];
  houses: Footprint[];
  plots: YardPlot[];
  trees: Spot[];
};

const K_BRICK = 1 / 1.92;
/** 远处门窗连成一片，只剩暗红褐的均值。 */
const FAR_FRONT: Rgb = [0.1, 0.058, 0.045];
const BAR: Rgb = [0.045, 0.036, 0.03];
const FLIP = new THREE.Matrix4().makeRotationY(Math.PI);
const tinted = (c: Rgb, k: number): Rgb => [c[0] * k, c[1] * k, c[2] * k];
/** 檐下越靠上越暗，代替远处没有的投影。 */
const underEave = (y: number, top: number) => 0.34 + 0.66 * smoothstep(0, 1.7, top - y);

/** 竖直墙片，朝 +z；上下两端按檐影压暗。 */
function panel(b: Builder, part: Part, x0: number, y0: number, x1: number, y1: number, z: number, color: Rgb, top: number, seed?: number) {
  const k = part === "brick" ? K_BRICK : 1;
  const [low, high] = [tinted(color, underEave(y0, top)), tinted(color, underEave(y1, top))];
  const uv = seed === undefined ? [x0 * k, y0 * k, x1 * k, y1 * k] : [seed, 0, seed + 0.999, 1];
  const a = b.vertex(part, x0, y0, z, 0, 0, 1, uv[0], uv[1], low);
  b.vertex(part, x1, y0, z, 0, 0, 1, uv[2], uv[1], low);
  b.vertex(part, x1, y1, z, 0, 0, 1, uv[2], uv[3], high);
  b.vertex(part, x0, y1, z, 0, 0, 1, uv[0], uv[3], high);
  b.triangle(part, a, a + 1, a + 2);
  b.triangle(part, a, a + 2, a + 3);
}

/** 平面瓦坡：uv 以米计，v 从檐口往上。 */
function slope(b: Builder, spec: RoofSpec, side: 1 | -1, segments: number, tint: Rgb, drop = 0) {
  const reach = side > 0 ? spec.front : spec.back;
  const part: Part = drop ? "paint" : "farTile";
  let run = 0, previous = 0, last: [number, number] = [0, 0];
  for (let s = 0; s <= segments; s += 1) {
    const a = reach * (1 - s / segments);
    const y = roofTop(spec, a) - drop;
    if (s) run += Math.hypot(reach / segments, y - previous);
    previous = y;
    const grade = (roofTop(spec, Math.max(0, a - 0.1)) - roofTop(spec, a + 0.1)) / (a < 0.1 ? 0.1 + a : 0.2);
    const n = Math.hypot(1, grade) * (drop ? -1 : 1);
    // 檐口积灰偏暗，近脊处被雨水冲淡。
    const color = tinted(tint, 0.86 + 0.2 * (s / segments));
    const row: [number, number] = [
      b.vertex(part, spec.x0, y, side * a, 0, 1 / n, (side * grade) / n, spec.x0, run, color),
      b.vertex(part, spec.x1, y, side * a, 0, 1 / n, (side * grade) / n, spec.x1, run, color),
    ];
    if (s) {
      const flip = side < 0 !== drop > 0;
      const [p, q, m, k] = flip ? [last[1], last[0], row[0], row[1]] : [last[0], last[1], row[1], row[0]];
      b.triangle(part, p, q, m);
      b.triangle(part, p, m, k);
    }
    last = row;
  }
}

const TILE_PITCH = 0.215;
/** 夹道一侧的檐口：只有最外半米做出真的瓦垄、花边与滴水，往上接平面瓦。 */
function eaveTiles(b: Builder, spec: RoofSpec) {
  const reach = spec.back, inner = reach - 0.5;
  const [y0, y1] = [roofTop(spec, reach), roofTop(spec, inner)];
  // 垄距与相位沿用平面瓦着色器的约定，瓦垄才能上下对齐。
  const first = Math.ceil(spec.x0 / TILE_PITCH), count = Math.floor(spec.x1 / TILE_PITCH) - first;
  const rise = [[-0.078, -0.01], [-0.05, 0.042], [0, 0.06], [0.05, 0.042], [0.078, -0.01]] as const;
  for (let r = 0; r < count; r += 1) {
    const x = (first + r + 0.3) * TILE_PITCH;
    const kind = (i: number) => r + 0.06 + 0.095 * i;
    const rows = [[y0, reach, 0], [y1, inner, 0.56]].map(([y, z, v]) =>
      rise.map(([px, py], i) => b.vertex("tile", x + px, y + py, z, px * 9, 0.75, 0.25, kind(i), v)));
    for (let i = 1; i < rise.length; i += 1) {
      b.triangle("tile", rows[0][i - 1], rows[0][i], rows[1][i]);
      b.triangle("tile", rows[0][i - 1], rows[1][i], rows[1][i - 1]);
    }
    const face = (points: readonly (readonly [number, number])[], cx: number, z: number, u: number) => {
      const ids = points.map(([px, py]) => b.vertex("tile", cx + px, y0 + py, z, 0, 0, 1, r + u, 0.07));
      for (let i = 1; i < ids.length - 1; i += 1) b.triangle("tile", ids[0], ids[i], ids[i + 1]);
    };
    face([[-0.078, -0.01], [-0.04, -0.034], [0.04, -0.034], [0.078, -0.01], [0.05, 0.05], [-0.05, 0.05]], x, reach + 0.012, 0.25);
    if (r) face([[-0.062, 0.002], [0, -0.09], [0.062, 0.002]], x - TILE_PITCH / 2, reach + 0.006, 0.75);
  }
}

/** 墙脚埋进地面的深度；胡同地面有起伏，墙底悬空会漏进一线日光。 */
const FOOT = 0.15;
type Knot = readonly [z: number, y: number];
/** 瓦坡折线从后檐到前檐的各个折点。 */
const roofKnots = (spec: RoofSpec, segments: number): Knot[] => Array.from({ length: segments * 2 + 1 }, (_, i) => {
  const z = i < segments ? -spec.back * (1 - i / segments) : spec.front * (i / segments - 1);
  return [z, roofTop(spec, Math.abs(z))] as const;
});
const kneeY = (knots: readonly Knot[], z: number) => {
  const i = Math.max(1, knots.findIndex((k) => k[0] >= z));
  const [a, c] = [knots[i - 1], knots[i]];
  return a[1] + ((c[1] - a[1]) * (z - a[0])) / (c[0] - a[0]);
};

/** 垂脊：沿两山压住瓦边的一道砖线。 */
function verge(b: Builder, spec: RoofSpec, knots: readonly Knot[]) {
  for (const x of [spec.x0 + 0.09, spec.x1 - 0.09]) {
    for (let i = 1; i < knots.length; i += 1) {
      const [a, c] = [knots[i - 1], knots[i]];
      b.beam("cut", [x, a[1] + 0.05, a[0]], [x, c[1] + 0.05, c[0]], 0.17, 0.13, [0.78, 0.78, 0.8]);
    }
  }
}

/** 山墙顶沿瓦坡同一组折点收口，接缝才不漏光；trim 为贴在墙顶的博缝砖。 */
function gable(b: Builder, spec: RoofSpec, side: 1 | -1, z0: number, z1: number, knots: readonly Knot[], tint: Rgb, trim: boolean) {
  const x = side > 0 ? spec.x1 - 0.05 : spec.x0 + 0.05;
  const line: Knot[] = [[z0, kneeY(knots, z0)], ...knots.filter(([z]) => z > z0 + 0.05 && z < z1 - 0.05), [z1, kneeY(knots, z1)]];
  const strip = (part: Part, at: number, inset: number, height: number, color: Rgb, k: number) => {
    const ids = line.map(([z, top]) => [height ? top - height : -FOOT, top - inset].map((y) => b.vertex(part, at, y, z, side, 0, 0, -side * z * k, y * k, color)));
    for (let i = 1; i < ids.length; i += 1) {
      const [p, q] = side > 0 ? [ids[i], ids[i - 1]] : [ids[i - 1], ids[i]];
      b.triangle(part, p[0], q[0], q[1]);
      b.triangle(part, p[0], q[1], p[1]);
    }
  };
  strip("brick", x, 0.01, 0, tint, K_BRICK);
  if (trim) strip("cut", x + side * 0.045, 0, 0.36, tinted(tint, 1.02), 1 / 1.6);
}

/** 门窗装修：槛墙、窗纸、隔扇与额枋拼在同一平面，互不重叠。 */
function bays(b: Builder, house: House, z: number, rand: () => number, base: number, height: number, lattice: boolean) {
  const { length } = house;
  const top = base + height;
  const count = Math.max(1, Math.round(length / 3.3)), width = length / count, post = 0.11;
  const green = rand() < 0.45, paper = 0.5 + rand() * 0.35;
  const wood = tinted(green ? PAINT.green : PAINT.red, 0.8 + rand() * 0.5);
  panel(b, "paint", -length / 2, top - 0.42, length / 2, top, z, tinted(rand() < 0.5 ? PAINT.green : PAINT.blue, 1.3), top);
  for (let i = 0; i <= count; i += 1) panel(b, "paint", i ? -length / 2 + i * width - post : -length / 2, base, i < count ? -length / 2 + i * width + post : length / 2, top - 0.42, z, PAINT.red, top);
  for (let i = 0; i < count; i += 1) {
    const [x0, x1] = [-length / 2 + i * width + post, -length / 2 + (i + 1) * width - post];
    const door = i === count >> 1 && base === 0;
    const sill = base + (door ? 0.75 : 0.95);
    if (door) panel(b, "paint", x0, base, x1, sill, z, wood, top);
    else panel(b, "brick", x0, base, x1, sill, z, [0.95, 0.95, 0.95], top);
    panel(b, "paper", x0, sill, x1, top - 0.42, z, [paper, paper, paper], top, Math.floor(rand() * 900));
    if (!lattice) continue;
    const high = top - 0.42, mid = sill + (high - sill) * 0.72;
    for (let k = 0; k <= 4; k += 1) {
      const x = x0 + 0.03 + ((x1 - x0 - 0.06) * k) / 4;
      panel(b, "paint", x - 0.035, sill, x + 0.035, high, z + 0.03, wood, top);
      // 每扇再分两格细棂。
      if (k < 4) panel(b, "paint", x + (x1 - x0) / 8 - 0.012, sill, x + (x1 - x0) / 8 + 0.012, high, z + 0.025, wood, top);
    }
    for (const y of [sill + 0.04, mid, high - 0.04]) panel(b, "paint", x0, y - 0.035, x1, y + 0.035, z + 0.028, wood, top);
  }
}

/** 临街后墙：封护檐叠涩、下碱与高窗。 */
function streetWall(b: Builder, spec: RoofSpec, length: number, wall: number, rand: () => number) {
  b.within(FLIP, () => {
    const top = roofTop(spec, spec.back);
    // 与院墙同理：墙后立一道挡光面，下碱与腰线顶上才不会漏出亮边。
    b.quad("brick", [-length / 2, -FOOT, wall - 0.16], [length / 2, -FOOT, wall - 0.16], [length / 2, top - 0.3, wall - 0.16], [-length / 2, top - 0.3, wall - 0.16]);
    b.box("cut", length, 0.09, 0.12, 0, top - 0.2, wall + 0.03, [0.92, 0.92, 0.92]);
    b.box("cut", length, 0.09, 0.2, 0, top - 0.1, wall + 0.08);
    b.box("cut", length, 0.05, 0.05, 0, 1.02, wall + 0.015, [0.85, 0.85, 0.85]);
    b.box("stone", length, 0.24, 0.12, 0, 0.1, wall + 0.02, [0.8, 0.8, 0.78]);
    for (let x = -length / 2 + 1.7; x < length / 2 - 1.2; x += 3.3) {
      if (rand() < 0.28) continue;
      const y = top - 0.86, z = wall + 0.03;
      b.box("cut", 1.02, 0.09, 0.1, x, y + 0.36, z);
      b.box("cut", 1.06, 0.08, 0.14, x, y - 0.36, z);
      for (const s of [-1, 1]) b.box("cut", 0.09, 0.64, 0.1, x + s * 0.465, y, z);
      b.quad("glass", [x - 0.42, y - 0.32, wall + 0.012], [x + 0.42, y - 0.32, wall + 0.012], [x + 0.42, y + 0.32, wall + 0.012], [x - 0.42, y + 0.32, wall + 0.012], [1, 1, 1], [Math.floor(x), 0, Math.floor(x) + 0.99, 1]);
      for (let k = -2; k <= 2; k += 1) b.box("paint", 0.035, 0.64, 0.035, x + k * 0.145, y, wall + 0.035, BAR, "tu");
      b.box("paint", 0.84, 0.035, 0.03, x, y, wall + 0.035, BAR, "lr");
    }
  });
}

/** 如意门：门洞退在砖墙内，门楣砖雕，门前一对抱鼓门墩。 */
function streetGate(b: Builder, house: House, spec: RoofSpec, rand: () => number) {
  const { length, depth } = house;
  const z = depth / 2, top = roofTop(spec, z) - 0.1, half = 0.78, lintel = 2.5, base = 0.28;
  for (const s of [-1, 1]) b.box("brick", length / 2 - half, top, 0.4, s * (half + length / 2) / 2, top / 2, z - 0.02, [1, 1, 1], "bu");
  b.box("brick", half * 2, top - lintel, 0.4, 0, (top + lintel) / 2, z - 0.02, [1, 1, 1], "blr");
  b.box("cut", length - 0.1, 0.1, 0.14, 0, lintel + 0.5, z + 0.22);
  b.box("cut", length - 0.3, 0.07, 0.09, 0, lintel + 0.12, z + 0.2);
  for (let i = 0; i < 4; i += 1) {
    // 砖雕栏板：外框压一圈线脚，中心浮起一枚菱花。
    const x = (i - 1.5) * 0.6, tone = tinted([1, 1, 1], 0.8 + rand() * 0.25);
    b.box("cut", 0.52, 0.27, 0.04, x, lintel + 0.31, z + 0.195, tone, "bu");
    b.box("cut", 0.42, 0.18, 0.03, x, lintel + 0.31, z + 0.225, tinted(tone, 0.72), "bu");
    b.within(new THREE.Matrix4().makeRotationZ(Math.PI / 4).setPosition(x, lintel + 0.31, z + 0.24), () => b.box("cut", 0.1, 0.1, 0.03, 0, 0, 0, tone, "b"));
  }
  for (const s of [-1, 1]) {
    b.box("cut", 0.24, 0.12, 0.3, s * (half - 0.12), lintel - 0.06, z);
    b.box("cut", 0.12, 0.1, 0.3, s * (half - 0.06), lintel - 0.17, z);
    b.box("paint", half - 0.001, 2.02, 0.06, (s * half) / 2, base + 1.12, z - 0.14, PAINT.black);
    b.box("paint", 0.24, 1.2, 0.02, s * 0.4, base + 1.2, z - 0.105, tinted(PAINT.red, 1.5));
    b.box("paint", 0.11, 0.11, 0.14, s * 0.34, lintel - 0.11, z - 0.03, PAINT.green);
    b.within(new THREE.Matrix4().makeRotationX(Math.PI / 2).setPosition(s * 0.1, base + 1.05, z - 0.11), () => {
      b.lathe("metal", [[0.055, 0], [0.05, 0.012], [0.022, 0.026], [0.001, 0.034]], 0, 0, 0, 12);
    });
    // 门墩：下方座、上圆鼓。
    b.box("stone", 0.24, 0.3, 0.5, s * (half - 0.05), base + 0.15, z + 0.12);
    b.roller("stone", 0.19, 0.2, s * (half - 0.05), base + 0.47, z + 0.14, 16);
    for (const f of [-1, 1]) b.quad("stone", ...drumFace(s * (half - 0.05) + f * 0.1, base + 0.47, z + 0.14, f));
  }
  b.box("paint", half * 2, 0.22, 0.12, 0, lintel - 0.08, z - 0.14, tinted(PAINT.red, 0.8));
  b.box("paint", half * 2, 0.16, 0.1, 0, base + 0.08, z - 0.12, PAINT.darkRed);
  b.box("stone", 2.2, base, 0.9, 0, base / 2, z + 0.02);
  b.box("stone", 1.9, base / 2, 0.36, 0, base / 4, z + 0.64);
}
const drumFace = (x: number, y: number, z: number, f: number) => {
  const r = 0.134;
  return [[x, y - r, z + f * r], [x, y - r, z - f * r], [x, y + r, z - f * r], [x, y + r, z + f * r]] as const;
};

/** 正脊：近处分层出线并翘起蝎子尾，中远景只留一道浅色砖线。 */
function ridge(b: Builder, spec: RoofSpec, tier: Tier, close: boolean, tails: boolean) {
  const y = roofTop(spec, 0), length = spec.x1 - spec.x0 - 0.1;
  const color: Rgb = [1.12, 1.12, 1.12];
  // 脊身往下埋一截，山尖处才不会露出天光。
  b.box("cut", length + 0.08, 0.42, 0.26, 0, y - 0.02, 0, color, tier > 1 ? "ulr" : "u");
  if (!close) return;
  const crest = length - (tails ? 1.3 : 0.1);
  b.box("cut", crest, 0.13, 0.15, 0, y + 0.27, 0, tinted(color, 0.9), "u");
  b.box("cut", length + 0.08, 0.04, 0.34, 0, y + 0.19, 0, color);
  b.box("cut", crest, 0.045, 0.21, 0, y + 0.35, 0, color);
  if (tails) for (const s of [-1, 1]) b.beam("cut", [s * (length / 2 - 0.75), y + 0.24, 0], [s * (length / 2 - 0.1), y + 0.66, 0], 0.075, 0.1, color);
}

function drawHouse(b: Builder, house: House, lot: Lot, cast: boolean, tone: Rgb, rand: () => number) {
  const { tier } = lot;
  const half = house.depth / 2, wall = half + 0.2;
  // 街门以正面临街，其余房屋以后墙临街。
  const facing = house.edge !== undefined && lot.lanes.includes(house.edge) && house.front !== "gate";
  const spec: RoofSpec = {
    x0: -house.length / 2 - 0.05, x1: house.length / 2 + 0.05, half, plateY: house.eave,
    front: half + (tier === 3 ? 0.5 : 0.72), back: half + (house.edge && house.front !== "gate" ? 0.38 : 0.6), style: "he", ridge: "qing",
  };
  const k = 0.76 + rand() * 0.46, warm = rand() * 0.18 - 0.05;
  const tint: Rgb = house.glaze ?? [tone[0] * k * (1 + warm), tone[1] * k * (1 + warm * 0.4), tone[2] * k * (1 - warm * 0.4)];
  const masonry: Rgb = house.front === "temple" ? [1.1, 0.4, 0.31] : tinted([1, 1, 1], 0.86 + rand() * 0.24);
  const segments = [4, 4, 2, 1][tier];
  if (tier < 3) ridge(b, spec, tier, cast, rand() < 0.65);
  for (const side of [1, -1] as const) slope(b, spec, side, segments, tint);
  if (facing) b.within(FLIP, () => eaveTiles(b, spec));
  if (cast && house.front === "gate") eaveTiles(b, { ...spec, back: spec.front });
  if (tier < 2) {
    for (const side of [1, -1] as const) {
      // 封护檐的底板藏在叠涩砖后面，只用来挡光。
      if (side > 0 || !house.edge || cast) slope(b, spec, side, 2, PAINT.darkRed, side < 0 && spec.back < half + 0.5 ? 0.05 : 0.13);
      const reach = side > 0 ? spec.front : spec.back, y = roofTop(spec, reach);
      const edge = () => b.quad("cut", [spec.x0, y - 0.13, reach], [spec.x1, y - 0.13, reach], [spec.x1, y, reach], [spec.x0, y, reach], [0.5, 0.5, 0.52]);
      if (side > 0) edge(); else if (!facing) b.within(FLIP, edge);
    }
  }
  const front = house.front === "bays" || house.front === "temple" ? half : wall;
  // 中远景的山墙只取一半折点，看不出缝。
  const knots = roofKnots(spec, [4, 2, 1, 1][tier]);
  for (const side of [1, -1] as const) gable(b, spec, side, -wall, tier < 2 ? half + 0.34 : front, knots, masonry, tier < 2);
  if (tier === 0) verge(b, spec, knots);
  const backTop = roofTop(spec, wall);
  b.within(FLIP, () => panel(b, "brick", -house.length / 2, -FOOT, house.length / 2, backTop, wall, masonry, tier < 2 ? backTop : 99));
  if (facing) streetWall(b, spec, house.length, wall, rand);
  const frontTop = roofTop(spec, front) - (tier < 2 ? 0.1 : 0);
  if (house.front === "gate" && tier < 2) {
    if (tier === 0) streetGate(b, house, spec, rand);
    else {
      panel(b, "brick", -house.length / 2, 0, house.length / 2, frontTop, front, masonry, frontTop);
      panel(b, "paint", -0.75, 0.2, 0.75, 2.4, front + 0.06, PAINT.black, 9);
    }
  } else if (tier < 2 && house.front !== "blank") {
    const floor = house.storeys ? frontTop / 2 : frontTop;
    bays(b, house, front, rand, 0, floor, cast);
    if (house.storeys) bays(b, house, front, rand, floor, floor, cast);
  } else {
    panel(b, house.front === "blank" ? "brick" : "paint", -house.length / 2, 0, house.length / 2, frontTop, front, house.front === "blank" ? masonry : house.front === "temple" ? tinted(PAINT.red, 0.6) : FAR_FRONT, 99);
  }
}

const EDGE_GAP = 0.2;
/** 一处院落的房屋布局；坐标以地块中心为原点，+z 朝南。 */
function planLot(lot: Lot, rand: () => number): Plan {
  const { w, d, grand } = lot;
  const n = -d / 2, s = d / 2, side = w / 2;
  const range = (lo: number, hi: number) => (lo + rand() * (hi - lo)) * grand;
  const houses: House[] = [], trees: Spot[] = [];
  const row = (edge: Edge | undefined, x: number, z: number, length: number, depth: number, eave: number, extra: Partial<House> = {}) => {
    const yaw = extra.yaw ?? 0;
    if (length > 2) houses.push({ x, z, yaw, length, depth, eave, front: "bays", edge, ...extra });
  };
  if (lot.kind === "temple") {
    const glaze: Rgb | undefined = rand() < 0.5 ? [0.55, 1.05, 0.62] : undefined;
    row("s", 0, s - 3.2, 9, 5.4, 3.6, { yaw: Math.PI, front: "temple", glaze });
    row(undefined, 0, n + d * 0.52, 11, 7.6, 4.5, { front: "temple", glaze });
    row("n", 0, n + 5.8, Math.min(16, w - 6), 10.2, 5.3, { front: "temple", glaze });
    for (const f of [-1, 1]) {
      row(f > 0 ? "e" : "w", f * (side - 2.8), n + d * 0.6, d * 0.4, 5, 3, { yaw: (-f * Math.PI) / 2, front: "temple" });
      trees.push({ x: f * 5.5, z: s - 10, height: 12 + rand() * 2 }, { x: f * 6, z: n + d * 0.38, height: 11 + rand() * 3 });
    }
    return { houses, trees };
  }
  if (lot.kind === "garden") {
    row("n", 0, n + 2.6, w * 0.6, 4.8, 3);
    row("e", side - 2.3, d * 0.1, d * 0.34, 4.2, 2.7, { yaw: -Math.PI / 2 });
    row(undefined, -w * 0.16, s - 7, 4.4, 3.6, 2.9);
    for (let i = 0; i < 7; i += 1) trees.push({ x: (rand() - 0.62) * w * 0.6, z: (rand() - 0.42) * d * 0.72, height: 7 + rand() * 6 });
    return { houses, trees };
  }
  const gateAtNorth = lot.entrance === "n";
  const deep = d > 37;
  const corner = 3;
  let top = n;
  if (deep || gateAtNorth) {
    const depth = range(3.9, 4.4), length = w - 0.5 - (gateAtNorth ? corner : 0);
    row("n", gateAtNorth ? corner / 2 : 0, n + depth / 2 + EDGE_GAP, length, depth, range(2.55, 2.85));
    top = n + depth + (deep ? 4.6 + rand() * 1.4 : 3.4);
  }
  const depth = range(5.4, 6.6), main = Math.min(w * 0.6, range(9.6, 12));
  const mainZ = top + depth / 2 + EDGE_GAP;
  const topEdge = top === n ? "n" : undefined;
  row(topEdge, 0, mainZ, main, depth, range(3.1, 3.55), rand() < 0.035 ? { storeys: 2, eave: 5.5 } : {});
  const ear = (w - main) / 2 - 0.35;
  for (const f of [-1, 1]) if (rand() < 0.85) row(topEdge, f * (main / 2 + ear / 2 + 0.08), top + 2.2 + EDGE_GAP + (topEdge ? 0 : 0.6), ear, 4, range(2.45, 2.7));
  const southDepth = range(3.9, 4.3);
  const yardN = mainZ + depth / 2 + 1.5, yardS = s - southDepth - 2.4;
  const wing = Math.min((yardS - yardN) * 0.94, range(8.8, 10.8)), wingDepth = range(4.2, 4.8);
  for (const f of [-1, 1]) {
    if (rand() < 0.06) continue;
    row(f > 0 ? "e" : "w", f * (side - wingDepth / 2 - EDGE_GAP), yardN + wing / 2, wing, wingDepth, range(2.75, 3.05), { yaw: (-f * Math.PI) / 2 });
  }
  if (gateAtNorth) {
    row("n", -side + corner / 2 + 0.1, n + 2.5, corner - 0.2, 4.6, 3.5, { yaw: Math.PI, front: "gate" });
    if (rand() < 0.8) row("s", 0, s - southDepth / 2 - EDGE_GAP, w - 0.6, southDepth, range(2.5, 2.8), { yaw: Math.PI });
  } else {
    row("s", -corner / 2, s - southDepth / 2 - EDGE_GAP, w - 0.5 - corner, southDepth, range(2.55, 2.85), { yaw: Math.PI });
    row("s", side - corner / 2 - 0.1, s - 2.5, corner - 0.2, 4.6, 3.5, { front: "gate" });
  }
  // 住户后来搭的小屋，让天井不至于家家一样。
  if (rand() < 0.4) row(undefined, (rand() < 0.5 ? -1 : 1) * (side - 6.6 - rand()), yardS - rand() * 2, 3.4 + rand(), 2.5, 2.1, { front: "blank", yaw: rand() < 0.5 ? 0 : Math.PI / 2 });
  const centre = yardN + wing / 2;
  trees.push({ x: -2.6 - rand(), z: centre + (rand() - 0.5) * 5, height: 7 + rand() * 5 });
  if (rand() < 0.75) trees.push({ x: 2.6 + rand(), z: centre + (rand() - 0.5) * 5, height: 6.5 + rand() * 5 });
  if (deep) trees.push({ x: (rand() - 0.5) * w * 0.7, z: top - 2.2, height: 8 + rand() * 6 });
  if (rand() < 0.6) trees.push({ x: (rand() - 0.5) * w * 0.7, z: yardS + 0.8, height: 6 + rand() * 4 });
  return { houses, trees, crossWall: yardN + wing + 1.1 < yardS ? yardN + wing + 0.9 : undefined };
}

/** 院墙只砌在房屋之间的空当，不穿过房身与门洞。 */
function lotWalls(b: Builder, lot: Lot, houses: readonly House[], crossWall?: number) {
  const { w, d } = lot, h = 2.3, inset = 0.19;
  const blocks = houses.map(({ x, z, yaw, length, depth }) => {
    const turned = Math.abs(Math.sin(yaw)) > 0.5;
    const [hx, hz] = turned ? [depth / 2 + 0.2, length / 2] : [length / 2, depth / 2 + 0.2];
    return { x0: x - hx, x1: x + hx, z0: z - hz, z1: z + hz };
  });
  const piece = (from: number, to: number, at: number, along: boolean, height: number) => {
    const length = to - from, mid = (from + to) / 2;
    if (length < 0.02) return;
    b.place(along ? mid : at, 0, along ? at : mid, along ? 0 : Math.PI / 2, () => {
      b.box("brick", length, height + FOOT, 0.34, 0, (height - FOOT) / 2, 0, [0.94, 0.94, 0.94], "ulr");
      b.box("cut", length, 0.09, 0.46, 0, height + 0.045, 0, [0.8, 0.8, 0.8], "lr");
      if (lot.tier > 0) return;
      b.box("cut", length, 0.1, 0.28, 0, height + 0.14, 0, [0.7, 0.7, 0.7], "ulr");
      // 投影取背光面，墙脚一线会被阴影偏移漏掉；墙心再立一道看不见的挡光面。
      const [l, top] = [length / 2, height - 0.1];
      b.quad("brick", [-l, -FOOT, 0], [l, -FOOT, 0], [l, top, 0], [-l, top, 0]);
      b.quad("brick", [l, -FOOT, 0], [-l, -FOOT, 0], [-l, top, 0], [l, top, 0]);
    });
  };
  const run = (half: number, at: number, along: boolean, height = h) => {
    const hits = blocks
      .filter((k) => (along ? k.z0 < at + 0.15 && k.z1 > at - 0.15 : k.x0 < at + 0.15 && k.x1 > at - 0.15))
      .map((k): [number, number] => (along ? [k.x0, k.x1] : [k.z0, k.z1])).sort((a, c) => a[0] - c[0]);
    let from = -half;
    for (const [a, c] of hits) {
      piece(from, Math.min(a, half), at, along, height);
      from = Math.max(from, c);
    }
    piece(from, half, at, along, height);
  };
  for (const f of [-1, 1]) {
    run(w / 2 - 0.02, f * (d / 2 - inset), true);
    run(d / 2 - 0.36, f * (w / 2 - inset), false);
  }
  if (crossWall !== undefined) for (const f of [-1, 1]) piece(f > 0 ? 1.4 : 0.36 - w / 2, f > 0 ? w / 2 - 0.36 : -1.4, crossWall, true, 2.2);
}

/** 晴天投影贴图覆盖的范围；落在其中的房屋投真影子，之外改用地面上烘好的影子。 */
export function shadowCoverage(x: number, z: number): number {
  const across = Math.abs(x * 0.53 - (z - 3) * 0.848), along = Math.abs(x * 0.848 + (z - 3) * 0.53);
  return Math.max(across / 58, along / 96);
}

type Row = { z0: number; z1: number; entrance: "n" | "s"; from: number; lane?: Edge };
/** 胡同之间两排院子背靠背；中间一带被本院与东西夹道断开。 */
function rows(rand: () => number, extent: number): Row[] {
  const list: Row[] = [
    { z0: LANES.north + 5.2, z1: -0.3, entrance: "n", from: LANES.side, lane: "n" }, { z0: 0.2, z1: STREET.z0 - 0.3, entrance: "s", from: LANES.side, lane: "s" },
  ];
  for (const dir of [1, -1] as const) {
    let z = dir > 0 ? STREET.z1 : LANES.north;
    for (let i = 0; Math.abs(z) < extent; i += 1) {
      const depth = i === 0 ? 40 : 33 + rand() * 11;
      const far = z + dir * depth;
      const near = i % 2 === 0;
      list.push({ z0: Math.min(z, far), z1: Math.max(z, far), entrance: near === dir > 0 ? "n" : "s", from: 0, lane: i === 0 ? (dir > 0 ? "n" : "s") : undefined });
      z = far + dir * (near ? 0.4 : 5 + rand() * 2.5);
    }
  }
  return list;
}

const EXTENT = 800;
/** 西北方白塔所在的小丘；整个落在平铺的内圈地面以外，接缝处才不会裂开。 */
export const PAGODA_HILL = { x: -300, z: -376, radius: 72, height: 17 } as const;
export function buildNeighbourhood(): Neighbourhood {
  const rand = seeded(2077);
  const lots: Lot[] = [];
  const add = (row: Row, x0: number, w: number, side: number, first: boolean) => {
    const cx = x0 + (side * w) / 2, base = (row.z0 + row.z1) / 2;
    const r = Math.hypot(cx, base);
    if (Math.hypot(cx - PAGODA_HILL.x, base - PAGODA_HILL.z) < PAGODA_HILL.radius + 8) return;
    if (r > 185 && rand() < smoothstep(360, EXTENT, r) * 0.9 + 0.05) return;
    // 胡同并不笔直：离得越远越随地势弯。
    const bend = smoothstep(60, 170, Math.abs(cx)), z = base + 6 * Math.sin(cx * 0.011) * bend;
    const yaw = -Math.atan(0.066 * Math.cos(cx * 0.011) * bend);
    const lanes: Edge[] = row.lane && Math.abs(cx) < 46 ? [row.lane] : [];
    if (first && row.from) lanes.push(side > 0 ? "w" : "e");
    const tier: Tier = lanes.length ? 0 : r < 185 ? 1 : r < 420 ? 2 : 3;
    const pick = rand();
    const lot: Lot = { x: cx, z, yaw, w, d: row.z1 - row.z0, tier, entrance: row.entrance, lanes, kind: "home", grand: 0.95 + rand() * 0.1 };
    if (tier > 0 && w > 25 && pick < 0.05) lot.kind = "temple";
    else if (tier > 0 && pick < 0.12) lot.kind = "garden";
    else if (tier > 0 && w > 26 && pick < 0.24) lot.grand = 1.16;
    lots.push(lot);
  };
  for (const row of rows(rand, EXTENT)) {
    // 南排第一户的如意门落在大门斜对面。
    const start = row.from || (row.lane === "n" ? 6.4 : (rand() - 0.5) * 24);
    for (const side of [1, -1]) {
      let x = row.from ? side * row.from : start - (side < 0 ? 0.25 : 0);
      for (let i = 0; Math.abs(x) < EXTENT; i += 1) {
        const w = 20 + rand() * 8;
        add(row, x, w, side, i === 0);
        x += side * (w + (i > 0 && rand() < 0.27 ? 3.4 + rand() * 2.4 : 0.25));
      }
    }
  }

  // 画房屋另用一条随机流，远处少画几座时院子的布局不会跟着变。
  const detail = seeded(5077);
  const chunks = new Map<string, { key: string; builder: Builder; cast: boolean }>();
  const result: Neighbourhood = { chunks: [], houses: [], plots: [], trees: [] };
  for (const lot of lots) {
    const cast = lot.tier < 2 && shadowCoverage(lot.x, lot.z) < 1.16;
    const key = `${cast ? "cast" : lot.tier < 2 ? "mid" : "far"}${lot.z > 4 ? "南" : "北"}${cast ? "" : lot.x > 0 ? "东" : "西"}`;
    const chunk = chunks.get(key) ?? { key, builder: new Builder(), cast };
    chunks.set(key, chunk);
    const plan = planLot(lot, rand);
    const tone: Rgb = tinted([1, 1, 1], 0.86 + rand() * 0.26);
    chunk.builder.place(lot.x, 0, lot.z, lot.yaw, () => {
      const shown = lot.tier === 3 ? plan.houses.filter((house) => house.length > 8) : plan.houses;
      for (const house of shown) chunk.builder.place(house.x, 0, house.z, house.yaw, () => drawHouse(chunk.builder, house, lot, cast, tone, detail));
      if (lot.tier < 2) lotWalls(chunk.builder, lot, plan.houses, plan.crossWall);
    });
    const [c, s] = [Math.cos(lot.yaw), Math.sin(lot.yaw)];
    const world = (x: number, z: number) => ({ x: lot.x + c * x + s * z, z: lot.z - s * x + c * z });
    result.plots.push({ x: lot.x, z: lot.z, yaw: lot.yaw, w: lot.w, d: lot.d, green: lot.kind === "garden" });
    for (const { x, z, yaw, length, depth, eave } of plan.houses) {
      result.houses.push({ ...world(x, z), yaw: lot.yaw + yaw, length, depth, eave, ridge: eave + depth * 0.31 + 0.3 });
    }
    for (const tree of plan.trees) result.trees.push({ ...world(tree.x, tree.z), height: tree.height });
  }
  result.chunks = [...chunks.values()];
  return result;
}
