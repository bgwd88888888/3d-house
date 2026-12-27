/**
 * 瓦屋面：按举架起坡的双坡顶、逐垄瓦、勾头滴水、披水梢垄、椽子与屋脊。
 * 局部坐标：x 沿面阔，z 沿进深，正脊在 z = 0。
 */
import * as THREE from "three";
import { noise2, seeded } from "@/lib/cottage/random";
import { PAINT, type Builder, type Part, type Point3, type Rgb } from "@/lib/courtyard/builder";
import { ribbon, spiral } from "@/lib/courtyard/joinery";

/** he 为合瓦（民居），tong 为筒瓦（门楼、垂花门、游廊）。 */
export type TileStyle = "he" | "tong";
export type RidgeStyle = "qing" | "round";

export type RoofSpec = {
  /** 屋面左右边缘 */
  x0: number;
  x1: number;
  /** 屋脊到前后檐口的水平距离 */
  front: number;
  back: number;
  /** 檐柱中线到屋脊的距离，以及该处瓦面高度 */
  half: number;
  plateY: number;
  style: TileStyle;
  ridge: RidgeStyle;
  /** 转角游廊的 45° 斜切：在 x 处允许的 |z| 范围。 */
  clip?: (x: number, side: 1 | -1) => [number, number];
  /** 两端做披水与梢垄；缺省时凡是没有被斜切的一端都做。 */
  verge?: boolean;
};

const PITCH = 0.215;
/** 梢垄中线到屋面边缘的距离。 */
const VERGE_INSET = 0.085;
/** 瓦面到檐椽底皮的厚度；檩条顶面据此落位。 */
export const RAFTER_DEPTH = 0.245;
/** 磨砖材质每 1.6 米一个 u，并在 0.1 + 0.2k 处画对缝；分块时对齐到这些位置。 */
const CUT_TILE = 1.6;
const CUT_SEAM = 0.1;
/** 连檐常年日晒，朱红褪得最重。 */
const EAVE_RED: Rgb = [0.1, 0.016, 0.0105];
const TIP_GOLD: Rgb = [0.45, 0.285, 0.08];

const grey = (k: number): Rgb => [k, k, k];

/**
 * 举架：檐步约四五举，向脊逐步变陡。a 为到脊的水平距离，返回相对脊顶的落差。
 */
export function roofDrop(a: number, reach: number, round = false): number {
  const s = round ? Math.sqrt(a * a + 0.05) - 0.2236 : a;
  const t = s / reach;
  return reach * (0.8 * t - 0.2 * t * t);
}

export function roofTop(spec: Pick<RoofSpec, "half" | "plateY" | "front" | "ridge">, z: number): number {
  const round = spec.ridge === "round";
  const ridge = spec.plateY + roofDrop(spec.half, spec.front, round);
  return ridge - roofDrop(Math.abs(z), spec.front, round);
}

type Section = { x: number; y: number; nx: number; ny: number; kind: number }[];

/** 盖瓦截面：半椭圆拱。 */
function coverSection(radius: number, rise: number, points = 5): Section {
  return Array.from({ length: points }, (_, i) => {
    const f = i / (points - 1);
    const a = Math.PI * (1 - f);
    const nx = Math.cos(a) / radius, ny = Math.max(0.1 / rise, Math.sin(a) / rise);
    const n = Math.hypot(nx, ny);
    return { x: Math.cos(a) * radius, y: Math.sin(a) * rise + 0.002, nx: nx / n, ny: ny / n, kind: 0.05 + 0.4 * f };
  });
}

const PAN_DEPTH = 0.042;
const panY = (f: number) => 0.01 - Math.sin(Math.PI * f) * PAN_DEPTH;

/** 底瓦截面：两边压在盖瓦下，中间下凹走水。 */
function panSection(width: number): Section {
  return Array.from({ length: 5 }, (_, i) => {
    const f = i / 4;
    const slope = (-Math.PI * PAN_DEPTH * Math.cos(Math.PI * f)) / width;
    const n = Math.hypot(1, slope);
    return { x: (f - 0.5) * width, y: panY(f), nx: -slope / n, ny: 1 / n, kind: 0.55 + 0.4 * f };
  });
}

/** 从檐口沿坡面量到 |z| = a 的长度；瓦的搭接位置由它决定。 */
function slopeRuler(spec: RoofSpec, reach: number): (a: number) => number {
  const n = 32;
  const marks = [0];
  for (let i = 1; i <= n; i += 1) {
    const a = reach * (1 - i / n), before = reach * (1 - (i - 1) / n);
    marks.push(marks[i - 1] + Math.hypot(before - a, roofTop(spec, a) - roofTop(spec, before)));
  }
  return (a) => {
    const at = Math.min(n - 1e-6, Math.max(0, (1 - a / reach) * n));
    const i = Math.floor(at);
    return marks[i] + (marks[i + 1] - marks[i]) * (at - i);
  };
}

type Vergeable = [left: boolean, right: boolean];

function vergeEnds(spec: RoofSpec): Vergeable {
  if (spec.verge !== undefined) return [spec.verge, spec.verge];
  const whole = (x: number) => ([[1, spec.front], [-1, spec.back]] as const).every(([side, reach]) => {
    const [near, far] = spec.clip?.(x, side) ?? [0, reach];
    return near <= 0.01 && far >= reach - 0.01;
  });
  return [whole(spec.x0 + 0.01), whole(spec.x1 - 0.01)];
}

function slope(b: Builder, spec: RoofSpec, side: 1 | -1, reach: number, [left, right]: Vergeable) {
  const tong = spec.style === "tong";
  const radius = tong ? 0.062 : 0.078;
  const cover = coverSection(radius, tong ? 0.066 : 0.05);
  const edge = coverSection(0.07, 0.074);
  const from = spec.x0 + (left ? VERGE_INSET : radius), to = spec.x1 - (right ? VERGE_INSET : radius);
  const count = Math.max(1, Math.round((to - from) / PITCH));
  const pitch = (to - from) / count;
  const panWidth = pitch - radius * 2 + 0.03;
  const pan = panSection(panWidth);
  const steps = reach > 3 ? 6 : reach > 1.2 ? 5 : 3;
  const ruler = slopeRuler(spec, reach);
  const random = seeded(Math.round(spec.x0 * 100 + spec.plateY * 1000) + side);

  const range = (x: number): [number, number] => {
    const [near, far] = spec.clip?.(x, side) ?? [0, reach];
    const inner = Math.min(reach, Math.max(0, near));
    return [inner, Math.max(inner, Math.min(reach, far))];
  };
  const strip = (shape: Section, cx: number, lift: number, id: number, color: Rgb) => {
    const ranges = shape.map((p) => range(cx + p.x));
    if (ranges.every(([inner, outer]) => outer - inner < 0.02)) return false;
    let below: number[] = [];
    for (let s = 0; s <= steps; s += 1) {
      const row = shape.map((p, i) => {
        const a = ranges[i][1] + (ranges[i][0] - ranges[i][1]) * (s / steps);
        const e = 0.02;
        const grade = (roofTop(spec, Math.max(0, a - e)) - roofTop(spec, a + e)) / (a + e - Math.max(0, a - e));
        const n = Math.hypot(1, grade);
        return b.vertex("tile", cx + p.x, roofTop(spec, a) + lift + p.y * Math.min(1.35, n), side * a,
          p.nx, p.ny / n, (side * p.ny * grade) / n, id + p.kind, ruler(a), color);
      });
      for (let i = 1; s > 0 && i < row.length; i += 1) {
        const [p, q, m, k] = [below[i - 1], below[i], row[i], row[i - 1]];
        if (side > 0) { b.triangle("tile", p, q, m); b.triangle("tile", p, m, k); }
        else { b.triangle("tile", p, m, q); b.triangle("tile", p, k, m); }
      }
      below = row;
    }
    return ranges.every(([, outer]) => outer >= reach - 0.001);
  };

  for (let r = 0; r <= count; r += 1) {
    const verge = (r === 0 && left) || (r === count && right);
    // 编号满一千的垄按筒瓦着色（一节约 0.2 米），其余为合瓦。
    const lane = r + (side > 0 ? 0 : 500), id = lane + (tong || verge ? 1000 : 0);
    const cx = from + r * pitch + (verge ? 0 : (random() - 0.5) * 0.006);
    // 老屋面的瓦垄有几毫米的起伏，檐口不会是一条绝对的直线。
    const lift = (noise2(cx * 0.6 + 7, side * 3 + spec.plateY) - 0.5) * 0.014 + (random() - 0.5) * 0.005;
    const color = grey(0.93 + random() * 0.12);
    const y = roofTop(spec, reach) + lift;
    const place = (x: number, draw: () => void) => b.place(x, y, side * reach, side > 0 ? 0 : Math.PI, draw);
    if (strip(verge ? edge : cover, cx, lift, id, color)) {
      place(cx, () => (tong || verge ? roundEnd(b, verge ? 0.07 : radius, id, color) : wavyEnd(b, radius, id, color)));
    }
    if (r === count) continue;
    const mid = cx + pitch / 2;
    const panColor = grey(0.86 + random() * 0.12);
    if (strip(pan, mid, lift, lane, panColor)) place(mid, () => dripEnd(b, panWidth, tong, lane, panColor));
  }
}

/** 勾头：圆瓦当，外圈起棱、当心微鼓，随瓦身略向下倾。 */
function roundEnd(b: Builder, radius: number, id: number, color: Rgb) {
  const sides = 12;
  const u = id + 0.25;
  const ring = (r: number, z: number, tilt: number) => Array.from({ length: sides }, (_, i) => {
    const a = (i / sides) * Math.PI * 2;
    const c = Math.cos(a), s = Math.sin(a);
    const n = Math.hypot(tilt, 1);
    return b.vertex("tile", c * r, 0.012 + s * r, z + s * r * 0.35, (c * tilt) / n, (s * tilt) / n - 0.3, 1 / n, u, 0.07, color);
  });
  const outer = ring(radius * 1.04, 0.016, 0.5), inner = ring(radius * 0.8, 0.0125, -0.22), back = ring(radius * 1.04, -0.012, 6);
  const front = ring(radius * 1.04, 0.016, 6);
  const centre = b.vertex("tile", 0, 0.012, 0.025, 0, -0.3, 0.95, u, 0.07, color);
  for (let i = 0; i < sides; i += 1) {
    const j = (i + 1) % sides;
    b.triangle("tile", outer[i], outer[j], inner[j]); b.triangle("tile", outer[i], inner[j], inner[i]);
    b.triangle("tile", inner[i], inner[j], centre);
    b.triangle("tile", back[i], back[j], front[j]); b.triangle("tile", back[i], front[j], front[i]);
  }
}

/** 一片下垂的瓦唇：上沿、下沿两条曲线之间的板，带厚度并向外微鼓。 */
function lip(b: Builder, top: readonly Point3[], bottom: readonly Point3[], id: number, color: Rgb) {
  const thick = 0.013;
  const last = top.length - 1;
  const row = (points: readonly Point3[], dz: number, ny: number, nz: number) => points.map(([x, y, z], i) => {
    const nx = (i / last - 0.5) * 0.7;
    const n = Math.hypot(nx, ny, nz);
    return b.vertex("tile", x, y, z + dz, nx / n, ny / n, nz / n, id, 0.07, color);
  });
  const a = row(top, thick, 0.05, 1), c = row(bottom, thick, -0.1, 1);
  const d = row(bottom, thick, -1, 0.15), e = row(bottom, 0, -1, -0.15);
  for (let i = 0; i < last; i += 1) {
    b.triangle("tile", c[i], c[i + 1], a[i + 1]); b.triangle("tile", c[i], a[i + 1], a[i]);
    b.triangle("tile", e[i], e[i + 1], d[i + 1]); b.triangle("tile", e[i], d[i + 1], d[i]);
  }
}

/** 花边瓦：封住合瓦盖瓦的拱口，下沿为连续小波浪。 */
function wavyEnd(b: Builder, radius: number, id: number, color: Rgb) {
  const n = 6;
  const top: Point3[] = [], bottom: Point3[] = [];
  for (let i = 0; i <= n; i += 1) {
    const f = i / n;
    const x = (f - 0.5) * radius * 2.04;
    const bow = Math.sin(Math.PI * f) * 0.008;
    const arch = Math.sqrt(Math.max(0, 1 - (2 * f - 1) ** 2));
    top.push([x, 0.004 + arch * 0.052, bow + arch * 0.01]);
    bottom.push([x, -0.006 - (i % 2 ? 0.013 : 0.002) - arch * 0.006, bow]);
  }
  lip(b, top, bottom, id + 0.25, color);
}

/** 底瓦收头：筒瓦屋面用如意形滴水，合瓦屋面用浅花边。 */
function dripEnd(b: Builder, width: number, tong: boolean, id: number, color: Rgb) {
  const n = 6;
  const top: Point3[] = [], bottom: Point3[] = [];
  for (let i = 0; i <= n; i += 1) {
    const f = i / n;
    const point = 1 - Math.abs(2 * f - 1);
    const x = (f - 0.5) * width;
    const bow = Math.sin(Math.PI * f) * 0.01;
    const hang = tong ? 0.014 + 0.066 * point ** 0.75 : 0.02 + 0.012 * point + (i % 2 ? 0.01 : 0);
    top.push([x, panY(f) + 0.002, bow]);
    bottom.push([x, panY(f) - hang, bow + hang * 0.12]);
  }
  lip(b, top, bottom, id + 0.75, color);
}

type Height = (z: number) => number;

/** 沿屋面曲线走的砖带（披水、博缝、拔檐）；z0 < z1，逐块分色以显出砖缝。 */
export function roofBand(b: Builder, part: Part, [x0, x1]: readonly [number, number], [z0, z1]: readonly [number, number], bottom: Height, top: Height, piece: number, seed: number, tone = 1) {
  const random = seeded(seed);
  // 前后坡各自分块，脊线处必有一道缝，几层砖带才能同时在脊尖转折。
  const spans = z0 < 0 && z1 > 0 ? [[z0, 0], [0, z1]] : [[z0, z1]];
  const cuts = spans.flatMap(([from, to], i) => {
    const n = Math.max(1, Math.round((to - from) / piece));
    return Array.from({ length: i ? n : n + 1 }, (_, k) => from + ((to - from) * (i ? k + 1 : k)) / n);
  });
  const count = cuts.length - 1;
  for (let i = 0; i < count; i += 1) {
    const [a, c] = [cuts[i], cuts[i + 1]];
    const [ba, bc, ta, tc] = [bottom(a), bottom(c), top(a), top(c)];
    const color = grey(tone * (0.88 + random() * 0.2));
    const u = CUT_SEAM + Math.floor(random() * 5) * 0.2, v = random();
    const uv = (length: number, height: number) => [u, v, u + length / CUT_TILE, v + height / CUT_TILE] as const;
    b.quad(part, [x1, bc, c], [x1, ba, a], [x1, ta, a], [x1, tc, c], color, uv(c - a, tc - bc));
    b.quad(part, [x0, ba, a], [x0, bc, c], [x0, tc, c], [x0, ta, a], color, uv(c - a, tc - bc));
    b.quad(part, [x0, tc, c], [x1, tc, c], [x1, ta, a], [x0, ta, a], color, uv(x1 - x0, c - a));
    b.quad(part, [x0, ba, a], [x1, ba, a], [x1, bc, c], [x0, bc, c], color, uv(x1 - x0, c - a));
    if (i === 0) b.quad(part, [x1, ba, a], [x0, ba, a], [x0, ta, a], [x1, ta, a], color, uv(x1 - x0, ta - ba));
    if (i === count - 1) b.quad(part, [x0, bc, c], [x1, bc, c], [x1, tc, c], [x0, tc, c], color, uv(x1 - x0, tc - bc));
  }
}

/** 披水砖：托住梢垄、封住屋面侧边的一皮挑檐砖。 */
function verge(b: Builder, spec: RoofSpec, end: 1 | -1) {
  const edge = end > 0 ? spec.x1 : spec.x0;
  const x: [number, number] = end > 0 ? [edge - 0.19, edge] : [edge, edge + 0.19];
  roofBand(b, "cut", x, [-spec.back + 0.005, spec.front - 0.005], (z) => roofTop(spec, z) - 0.05, (z) => roofTop(spec, z) + 0.006, 0.3, Math.round(edge * 100) + 7, 0.92);
}

/** 把 x 方向的一段磨砖件按对缝位置分块，每块换一个深浅。 */
export function coursePieces(from: number, to: number, seed: number, draw: (x0: number, x1: number, color: Rgb) => void) {
  const random = seeded(seed);
  const pitch = CUT_TILE / 5, seam = CUT_SEAM * CUT_TILE;
  const cuts = [from];
  for (let x = seam + Math.ceil((from - seam) / pitch) * pitch; x < to - 0.04; x += pitch) if (x > from + 0.04) cuts.push(x);
  cuts.push(to);
  for (let i = 1; i < cuts.length; i += 1) draw(cuts[i - 1], cuts[i], grey(0.88 + random() * 0.18));
}

/** 清水脊：当沟、两层瓦条、混砖、扣脊筒瓦，两端起花草砖与蝎子尾。 */
function clearRidge(b: Builder, spec: RoofSpec) {
  const y = roofTop(spec, 0);
  const inset = 0.86;
  const box = (h: number, d: number, at: number) => (x0: number, x1: number, color: Rgb) => b.box("cut", x1 - x0, h, d, (x0 + x1) / 2, at + h / 2, 0, color, "lr");
  const [low, high] = [spec.x0 + 0.03, spec.x1 - 0.03];
  // 当沟灰压住两坡瓦头，再往上逐层收放。
  b.slab("cut", [[-0.17, y - 0.09], [0.17, y - 0.09], [0.125, y + 0.04], [-0.125, y + 0.04]], low, high, grey(0.8));
  coursePieces(low, high, 10, box(0.024, 0.28, y + 0.04));
  coursePieces(low, high, 11, box(0.026, 0.32, y + 0.066));
  for (const [x, turn] of [[low, Math.PI], [high, 0]] as const) {
    b.place(x, y, 0, turn, () => {
      b.quad("cut", [0, 0.04, 0.14], [0, 0.04, -0.14], [0, 0.064, -0.14], [0, 0.064, 0.14], grey(0.9));
      b.quad("cut", [0, 0.066, 0.16], [0, 0.066, -0.16], [0, 0.092, -0.16], [0, 0.092, 0.16], grey(0.95));
    });
  }
  const [from, to] = [spec.x0 + inset, spec.x1 - inset];
  coursePieces(from, to, 12, box(0.026, 0.25, y + 0.094));
  coursePieces(from, to, 13, (x0, x1, color) => b.slab("cut", [
    [-0.08, y + 0.12], [0.08, y + 0.12], [0.1, y + 0.135], [0.105, y + 0.152], [0.095, y + 0.17], [0.07, y + 0.18], [-0.07, y + 0.18], [-0.095, y + 0.17], [-0.105, y + 0.152], [-0.1, y + 0.135],
  ], x0, x1, color));
  coursePieces(from, to, 14, (x0, x1, color) => b.roller("cut", 0.066, x1 - x0, (x0 + x1) / 2, y + 0.205, 0, 10, color));
  for (const end of [-1, 1] as const) {
    b.place(end > 0 ? spec.x1 : spec.x0, y, 0, end > 0 ? 0 : Math.PI, () => scorpionTail(b));
  }
}

/** 脊端：圭角、盘子、花草砖，上面斜挑蝎子尾。原点在屋面边缘，屋脊朝 -x。 */
function scorpionTail(b: Builder) {
  // 盘子下皮做成向外挑出的混面。
  const plate = (outline: readonly (readonly [number, number])[], half: number, color: Rgb) =>
    b.within(new THREE.Matrix4().makeRotationY(Math.PI / 2), () => b.slab("cut", outline, -half, half, color));
  plate([[-0.98, 0.094], [-0.2, 0.094], [-0.15, 0.112], [-0.14, 0.138], [-0.98, 0.138]], 0.115, grey(0.97));
  plate([[-0.96, 0.138], [-0.13, 0.138], [-0.1, 0.152], [-0.1, 0.168], [-0.96, 0.168]], 0.15, grey(0.9));
  plate([[-0.94, 0.168], [-0.22, 0.168], [-0.17, 0.2], [-0.16, 0.25], [-0.21, 0.37], [-0.3, 0.42], [-0.56, 0.3], [-0.94, 0.23]], 0.06, grey(0.94));
  for (const flip of [1, -1] as const) {
    b.place(-0.5, 0.168, 0, flip > 0 ? 0 : Math.PI, () => {
      const curl = (x: number, h: number, r: number, turns: number) => ribbon(b, "cut", spiral(flip * x, h, r, turns, flip), 0.06, r * 0.32, 0.014);
      curl(0.2, 0.15, 0.06, 1.5);
      curl(0.23, 0.05, 0.04, 1.3);
      curl(0.08, 0.075, 0.062, 1.5);
      curl(-0.08, 0.06, 0.05, 1.4);
      curl(-0.21, 0.045, 0.038, 1.3);
      ribbon(b, "cut", ([[-0.42, 0.016], [0.26, 0.016], [0.31, 0.04], [0.32, 0.08], [0.275, 0.185], [0.2, 0.232]] as const).map(([x, h]) => [flip * x, h] as const), 0.06, 0.012, 0.009);
    });
  }
  // 蝎子尾：顺着脊背起步，越往外翘得越陡，末端收细。
  const path: [number, number][] = Array.from({ length: 10 }, (_, i) => {
    const f = i / 9;
    return [-0.98 + 0.93 * f, 0.215 + 0.56 * f ** 1.4];
  });
  taper(b, path, (f) => 0.054 - 0.03 * f, (f) => 0.052 - 0.03 * f, 0, grey(1));
  taper(b, path, (f) => 0.066 - 0.034 * f, () => 0.011, (f) => 0.063 - 0.03 * f, grey(0.86));
}

/** xy 平面内沿折线渐变的方料；half 与 rise 为半厚与半高，lift 为整体沿法线抬起的距离。 */
function taper(b: Builder, path: readonly (readonly [number, number])[], half: (f: number) => number, rise: (f: number) => number, lift: ((f: number) => number) | 0, color: Rgb) {
  const last = path.length - 1;
  const rings = path.map(([px, py], i): Point3[] => {
    const [p, q] = [path[Math.max(0, i - 1)], path[Math.min(last, i + 1)]];
    const n = Math.hypot(q[0] - p[0], q[1] - p[1]);
    const [ux, uy] = [-(q[1] - p[1]) / n, (q[0] - p[0]) / n];
    const h = half(i / last), r = rise(i / last), up = lift ? lift(i / last) : 0;
    const [x, y] = [px + ux * up, py + uy * up];
    return [[x - ux * r, y - uy * r, h], [x + ux * r, y + uy * r, h], [x + ux * r, y + uy * r, -h], [x - ux * r, y - uy * r, -h]];
  });
  for (let i = 0; i < last; i += 1) {
    for (let s = 0; s < 4; s += 1) {
      const n = (s + 1) % 4;
      b.quad("cut", rings[i][s], rings[i + 1][s], rings[i + 1][n], rings[i][n], color);
    }
  }
  const [p, q, r, s] = rings[last];
  b.quad("cut", p, s, r, q, color);
}

export function tileRoof(b: Builder, spec: RoofSpec) {
  const ends = vergeEnds(spec);
  slope(b, spec, 1, spec.front, ends);
  slope(b, spec, -1, spec.back, ends);
  if (ends[0]) verge(b, spec, -1);
  if (ends[1]) verge(b, spec, 1);
  if (spec.ridge === "qing") clearRidge(b, spec);
}

/** 圆椽：上半身藏在望板里，只做看得见的下半圆与椽头。 */
function roundRafter(b: Builder, from: Point3, to: Point3, radius: number, color: Rgb, cap?: Rgb) {
  const dir = new THREE.Vector3(to[0] - from[0], to[1] - from[1], to[2] - from[2]);
  const length = dir.length();
  dir.normalize();
  const side = new THREE.Vector3().crossVectors(new THREE.Vector3(0, 1, 0), dir).normalize();
  const up = new THREE.Vector3().crossVectors(dir, side);
  b.within(new THREE.Matrix4().makeBasis(side, up, dir).setPosition(from[0], from[1], from[2]), () => {
    const arcs = 5;
    let below: [number, number] | null = null;
    for (let i = 0; i <= arcs; i += 1) {
      const a = Math.PI * (0.94 + (1.12 * i) / arcs);
      const c = Math.cos(a), s = Math.sin(a);
      const u = (i / arcs) * 0.14;
      const at: [number, number] = [
        b.vertex("paint", c * radius, s * radius, 0, c, s, 0, u, 0, color),
        b.vertex("paint", c * radius, s * radius, length, c, s, 0, u, length, color),
      ];
      if (below) { b.triangle("paint", below[0], at[0], at[1]); b.triangle("paint", below[0], at[1], below[1]); }
      below = at;
    }
    if (!cap) return;
    const disc = (r: number, z: number, tone: Rgb) => {
      const ids = Array.from({ length: 10 }, (_, i) => {
        const a = (i / 10) * Math.PI * 2;
        return b.vertex("paint", Math.cos(a) * r, Math.sin(a) * r, z, 0, 0, 1, Math.cos(a) * r, Math.sin(a) * r, tone);
      });
      for (let i = 1; i < 9; i += 1) b.triangle("paint", ids[0], ids[i], ids[i + 1]);
    };
    disc(radius, length, cap);
    disc(radius * 0.5, length + 0.002, PAINT.cream);
  });
}

/** 望板与椽子：檐椽圆身在内，飞椽方头挑出；inner 为椽子向屋内延伸到的 |z|，wing 为望板与连檐两端多伸的长度。 */
export function rafters(b: Builder, spec: RoofSpec, side: 1 | -1, reach: number, inner: number, x0 = spec.x0, x1 = spec.x1, body: Rgb = PAINT.red, wing = 0) {
  const top = (a: number) => roofTop(spec, a);
  const over = Math.max(0.3, reach - spec.half);
  const elbow = spec.half + over * 0.62;
  // 飞椽叠在檐椽之上，望板因此在交接处抬高一椽。
  const boards = (from: number, to: number, depth: number, steps: number) => {
    for (let s = 0; s < steps; s += 1) {
      const a0 = from + (to - from) * (s / steps), a1 = from + (to - from) * ((s + 1) / steps);
      const p = [x0 - wing, top(a0) - depth, side * a0] as const, q = [x1 + wing, top(a0) - depth, side * a0] as const;
      const m = [x1 + wing, top(a1) - depth, side * a1] as const, n = [x0 - wing, top(a1) - depth, side * a1] as const;
      // 望板朝下，两侧坡面的绕序相反。
      if (side > 0) b.quad("paint", p, q, m, n, PAINT.darkRed);
      else b.quad("paint", q, p, n, m, PAINT.darkRed);
    }
  };
  boards(inner, elbow, 0.165, 5);
  boards(elbow, reach - 0.06, 0.095, 2);
  const width = x1 - x0, mid = (x0 + x1) / 2;
  // 里口木封住飞椽之间的空当；大连檐压在飞椽头上，托住滴水。
  b.box("paint", width + wing * 2, 0.09, 0.04, mid, top(elbow) - 0.128, side * (elbow - 0.02), EAVE_RED);
  b.box("paint", width + wing * 2, 0.082, 0.07, mid, top(reach) - 0.058, side * (reach - 0.055), EAVE_RED);
  const count = Math.max(1, Math.round(width / 0.225));
  // 屋面是曲线，带廊的长椽分两折才能贴住望板。
  const knee = (inner + elbow) / 2, bent = elbow - inner > 1.2;
  for (let i = 0; i < count; i += 1) {
    const x = x0 + ((i + 0.5) / count) * width;
    const lower = (a: number): Point3 => [x, top(a) - 0.205, side * a];
    if (bent) roundRafter(b, lower(inner), lower(knee), 0.04, body);
    roundRafter(b, lower(bent ? knee : inner), lower(elbow + 0.03), 0.04, body, PAINT.blue);
    const tip = reach - 0.035;
    const flying = (a: number): Point3 => [x, top(a) - 0.131, side * a];
    b.beam("paint", flying(elbow - 0.02), flying(tip), 0.066, 0.066, PAINT.green);
    const h = 0.018, z = side * (tip + 0.003), y = top(tip) - 0.131;
    const [l, r] = side > 0 ? [x - h, x + h] : [x + h, x - h];
    b.quad("paint", [l, y - h, z - side * 0.008], [r, y - h, z - side * 0.008], [r, y + h, z + side * 0.009], [l, y + h, z + side * 0.009], TIP_GOLD);
  }
}
