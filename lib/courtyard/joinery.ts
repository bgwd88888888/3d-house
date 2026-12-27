/**
 * 小木作：柱、棂条、隔扇、支摘窗、雀替，以及砖木雕共用的浮雕线脚。
 * 所有构件都画在 xy 平面上、朝 +z；x 为面阔方向，单位米。
 */
import * as THREE from "three";
import { seeded } from "@/lib/cottage/random";
import { PAINT, type Builder, type Part, type Rgb } from "@/lib/courtyard/builder";

const WHITE: Rgb = [1, 1, 1];
export const tint = (color: Rgb, k: number): Rgb => [color[0] * k, color[1] * k, color[2] * k];

/** 油饰用色：柱用 PAINT.red，槛框、心板依次更沉；棂条为墨绿或栗色。 */
export const JOINERY_PAINT = {
  frame: tint(PAINT.red, 0.8),
  panel: tint(PAINT.red, 0.68),
  green: [0.023, 0.074, 0.048],
  chestnut: [0.085, 0.032, 0.02],
  gilt: tint(PAINT.gold, 0.7),
} satisfies Record<string, Rgb>;

type Point2 = readonly [number, number];

/** 浮雕线脚：沿折线走的脊形凸条，两坡受光不同，近看像刀刻。 */
export function ribbon(b: Builder, part: Part, path: readonly Point2[], z: number, width: number, rise: number, color: Rgb = WHITE) {
  const last = path.length - 1;
  let below: number[] | null = null;
  path.forEach(([x, y], i) => {
    const [p, q] = [path[Math.max(0, i - 1)], path[Math.min(last, i + 1)]];
    const n = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1;
    const lx = -(q[1] - p[1]) / n, ly = (q[0] - p[0]) / n;
    const h = width / 2;
    const at = (d: number, dz: number, s: number) => b.vertex(part, x + lx * d, y + ly * d, z + dz, lx * s * 0.75, ly * s * 0.75, 0.66, x + lx * d, y + ly * d, color);
    const row = [at(-h, 0, -1), at(0, rise, -1), at(0, rise, 1), at(h, 0, 1)];
    if (below) {
      for (const k of [0, 2]) {
        b.triangle(part, below[k], row[k], row[k + 1]);
        b.triangle(part, below[k], row[k + 1], below[k + 1]);
      }
    }
    below = row;
  });
}

/** 卷草的一个涡卷，自外向内收；dir 决定旋向，start 为起笔的方位角（缺省在正下方）。 */
export function spiral(cx: number, cy: number, radius: number, turns: number, dir: number, start = -Math.PI / 2): Point2[] {
  const n = Math.round(turns * 10);
  return Array.from({ length: n + 1 }, (_, i): Point2 => {
    const f = i / n;
    const a = start + dir * f * turns * Math.PI * 2;
    const r = radius * (1 - 0.82 * f);
    return [cx + Math.cos(a) * r, cy + Math.sin(a) * r];
  });
}

/** 团花：几瓣低浮雕花瓣围着花心。 */
export function rosette(b: Builder, part: Part, x: number, y: number, z: number, radius: number, petals: number, rise: number, color: Rgb = WHITE) {
  for (let i = 0; i < petals; i += 1) {
    const a = (i / petals) * Math.PI * 2 + Math.PI / 2;
    const half = (Math.PI / petals) * 0.86;
    const at = (r: number, angle: number): Point2 => [x + Math.cos(angle) * r, y + Math.sin(angle) * r];
    const ring = [at(radius * 0.16, a), at(radius * 0.72, a - half), at(radius, a), at(radius * 0.72, a + half)];
    const top = at(radius * 0.66, a);
    ring.forEach((p, k) => {
      const q = ring[(k + 1) % 4];
      const mx = (p[0] + q[0]) / 2 - top[0], my = (p[1] + q[1]) / 2 - top[1];
      const m = Math.hypot(mx, my) || 1;
      const ids = [[...p, 0], [...q, 0], [...top, rise]].map(([px, py, pz]) => b.vertex(part, px, py, z + pz, (mx / m) * 0.6, (my / m) * 0.6, 0.8, px, py, color));
      b.triangle(part, ids[0], ids[1], ids[2]);
    });
  }
}

/** 在 xy 平面内勾轮廓、沿 z 拉伸的板。 */
export function plate(b: Builder, part: Part, outline: readonly Point2[], z0: number, z1: number, color: Rgb = WHITE) {
  b.within(new THREE.Matrix4().makeRotationY(Math.PI / 2), () => b.slab(part, outline, -z1, -z0, color));
}

export type ColumnOptions = { color?: Rgb; /** 柱础鼓镜；0 表示不做 */ drum?: number; sides?: number };

/** 圆柱：石鼓镜柱础、上细下粗的收分；柱根颜色略深。 */
export function column(b: Builder, x: number, z: number, y0: number, y1: number, radius: number, { color = PAINT.red, drum = 0.055, sides = 18 }: ColumnOptions = {}) {
  if (drum > 0) {
    const r = radius * 1.12;
    b.lathe("stone", [[r * 1.34, -0.01], [r * 1.33, drum * 0.3], [r * 1.22, drum * 0.75], [r * 1.06, drum], [radius * 0.8, drum]], x, y0, z, sides);
  }
  const foot = y0 + drum;
  const height = y1 - foot;
  b.lathe("paint", [[radius, 0], [radius * 0.995, 0.1]], x, foot, z, sides, tint(color, 0.72));
  b.lathe("paint", [[radius * 0.995, 0.1], [radius * 0.975, height * 0.4], [radius * 0.92, height]], x, foot, z, sides, color);
}

/** step 步步锦、lantern 灯笼锦、arrow 一马三箭、border 玻璃四周的边棂、grid 方格。 */
export type LatticeKind = "step" | "lantern" | "arrow" | "border" | "grid";
type Bar = readonly [x: number, y: number, w: number, h: number];

function stepBars(w: number, h: number, t: number): Bar[] {
  const bars: Bar[] = [];
  const rings = Math.max(2, Math.round(Math.min(w, h) / 2 / 0.125));
  const cell = Math.min(w, h) / 2 / (rings + 0.42);
  const a = (k: number) => w / 2 - (rings + 1 - k) * cell, c = (k: number) => h / 2 - (rings + 1 - k) * cell;
  for (let k = 1; k <= rings; k += 1) {
    // 相邻两圈一横长一竖长，错成步步退台的图案。
    const wide = k % 2 === 1;
    for (const s of [-1, 1]) {
      bars.push([0, s * c(k), 2 * (wide ? a(k + 1) : a(k)) + t, t], [s * a(k), 0, t, 2 * (wide ? c(k) : c(k + 1))]);
      // 短棂在相邻两圈之间错位，单数圈居中、双数圈分居两侧。
      const extra = k % 2 ? 0 : 1;
      const across = Math.max(1, Math.round((2 * a(k)) / 0.95)) + extra, up = Math.max(1, Math.round((2 * c(k)) / 0.95)) + extra;
      for (let i = 0; i < across && a(k) > cell * 0.7; i += 1) bars.push([-a(k) + (2 * a(k) * (i + 0.5)) / across, s * (c(k) + cell / 2), t, cell]);
      for (let i = 0; i < up && c(k) > cell * 0.7; i += 1) bars.push([s * (a(k) + cell / 2), -c(k) + (2 * c(k) * (i + 0.5)) / up, cell, t]);
    }
  }
  const [cw, ch] = [2 * a(1), 2 * c(1)];
  const along = Math.max(cw, ch);
  const cuts = Math.round(along / 0.42);
  for (let i = 1; i < cuts; i += 1) {
    const at = -along / 2 + (along * i) / cuts;
    bars.push(cw > ch ? [at, 0, t, ch - t] : [0, at, cw - t, t]);
  }
  return bars;
}

function frameBars(w: number, h: number, inset: number, t: number, through: boolean): Bar[] {
  const x = w / 2 - inset, y = h / 2 - inset;
  return [-1, 1].flatMap((s): Bar[] => [[0, s * y, through ? w : 2 * x + t, t], [s * x, 0, t, through ? h : 2 * y - t]]);
}

function lanternBars(w: number, h: number, t: number): { bars: Bar[]; flowers: Point2[] } {
  const inset = Math.min(0.1, Math.min(w, h) * 0.13);
  const bars = frameBars(w, h, inset, t, true);
  const flowers: Point2[] = [];
  const [iw, ih] = [w - inset * 2, h - inset * 2];
  // 长窗叠放几盏“灯笼”，每盏之间以短棂和卡子花相连。
  const wide = iw > ih;
  const count = Math.max(1, Math.round((wide ? iw : ih) / (Math.min(iw, ih) * 1.25)));
  const pitch = (wide ? iw : ih) / count;
  for (let i = 0; i < count; i += 1) {
    const at = -((count - 1) / 2) * pitch + i * pitch;
    const [cx, cy] = wide ? [at, 0] : [0, at];
    const [cw, ch] = wide ? [pitch, ih] : [iw, pitch];
    const gap = Math.min(0.085, Math.min(cw, ch) * 0.16);
    for (const [x, y, bw, bh] of frameBars(cw, ch, gap, t, false)) bars.push([cx + x, cy + y, bw, bh]);
    for (const s of [-1, 1]) {
      for (const q of [-0.27, 0.27]) {
        bars.push([cx + q * cw, cy + s * (ch / 2 - gap / 2), t, gap], [cx + s * (cw / 2 - gap / 2), cy + q * ch, gap, t]);
      }
      flowers.push([cx, cy + s * (ch / 2 - gap / 2)], [cx + s * (cw / 2 - gap / 2), cy]);
    }
  }
  return { bars, flowers };
}

function arrowBars(w: number, h: number, t: number): Bar[] {
  const n = Math.max(4, Math.round(w / 0.062));
  const bars: Bar[] = Array.from({ length: n - 1 }, (_, i) => [-w / 2 + (w * (i + 1)) / n, 0, t * 0.8, h]);
  const rows = h > 1 ? [-0.36, 0, 0.36] : h > 0.42 ? [-0.3, 0.3] : [0];
  for (const at of rows) for (const d of [-0.042, 0, 0.042]) bars.push([0, at * h + d, w, t * 0.8]);
  return bars;
}

function borderBars(w: number, h: number, t: number): Bar[] {
  const inset = Math.min(0.09, Math.min(w, h) * 0.17);
  const bars = frameBars(w, h, inset, t, true);
  const across = Math.max(1, Math.round((w - inset * 2) / 0.3)), up = Math.max(1, Math.round((h - inset * 2) / 0.3));
  for (const s of [-1, 1]) {
    for (let i = 1; i < across; i += 1) bars.push([-w / 2 + inset + ((w - inset * 2) * i) / across, s * (h / 2 - inset / 2), t, inset]);
    for (let i = 1; i < up; i += 1) bars.push([s * (w / 2 - inset / 2), -h / 2 + inset + ((h - inset * 2) * i) / up, inset, t]);
  }
  return bars;
}

function gridBars(w: number, h: number, t: number): Bar[] {
  const nx = Math.max(2, Math.round(w / 0.115)), ny = Math.max(2, Math.round(h / 0.115));
  return [
    ...Array.from({ length: nx - 1 }, (_, i): Bar => [-w / 2 + (w * (i + 1)) / nx, 0, t, h]),
    ...Array.from({ length: ny - 1 }, (_, i): Bar => [0, -h / 2 + (h * (i + 1)) / ny, w, t]),
  ];
}

export type LatticeOptions = {
  color?: Rgb;
  /** 棂条看面宽与进深 */
  bar?: number;
  depth?: number;
  /** 棂条背后糊纸、装玻璃或留空 */
  backing?: "paper" | "glass" | "none";
  /** 每块纸或玻璃一个整数编号，决定屋内景象 */
  seed?: number;
};

/** 一扇棂条：外圈仔边、内里花格，背后贴纸或玻璃；中心在 (x, y)，棂条正面在 z。 */
export function lattice(b: Builder, kind: LatticeKind, w: number, h: number, x: number, y: number, z: number, options: LatticeOptions = {}) {
  const { color = JOINERY_PAINT.green, bar = 0.02, depth = 0.024, backing = "paper", seed = 0 } = options;
  const edge = 0.02;
  const [iw, ih] = [w - edge * 2, h - edge * 2];
  const { bars, flowers } = kind === "lantern" ? lanternBars(iw, ih, bar) : {
    bars: kind === "step" ? stepBars(iw, ih, bar) : kind === "arrow" ? arrowBars(iw, ih, bar) : kind === "border" ? borderBars(iw, ih, bar) : gridBars(iw, ih, bar),
    flowers: [],
  };
  for (const [bx, by, bw, bh] of bars) {
    // 竖棂比横棂低一毫米，交叉处不会抢面。
    const upright = bh > bw;
    b.box("paint", bw, bh, depth, x + bx, y + by, z - depth / 2 - (upright ? 0.001 : 0), color, upright ? "btu" : "blr");
  }
  for (const s of [-1, 1]) {
    b.box("paint", w, edge, depth, x, y + s * (h / 2 - edge / 2), z - depth / 2 + 0.002, color, "blr");
    b.box("paint", edge, ih, depth, x + s * (w / 2 - edge / 2), y, z - depth / 2 + 0.002, color, "btu");
  }
  for (const [fx, fy] of flowers) rosette(b, "paint", x + fx, y + fy, z - depth * 0.7, 0.032, 4, 0.012, color);
  if (backing === "none") return;
  const back = z - depth - 0.001;
  b.quad(backing, [x - w / 2, y - h / 2, back], [x + w / 2, y - h / 2, back], [x + w / 2, y + h / 2, back], [x - w / 2, y + h / 2, back], WHITE, [seed + 0.001, 0.001, seed + 0.999, 0.999]);
}

/** 裙板、绦环板：四边起坡的心板，可描金线。 */
function raisedPanel(b: Builder, w: number, h: number, x: number, y: number, z: number, color: Rgb, gilt: boolean) {
  const bevel = Math.min(0.03, h * 0.16), rise = 0.012;
  const [hw, hh] = [w / 2, h / 2];
  const outer: Point2[] = [[-hw, -hh], [hw, -hh], [hw, hh], [-hw, hh]];
  const inner = outer.map(([px, py]): Point2 => [px - Math.sign(px) * bevel, py - Math.sign(py) * bevel]);
  const at = ([px, py]: Point2, dz: number) => [x + px, y + py, z + dz] as const;
  for (let i = 0; i < 4; i += 1) {
    const j = (i + 1) % 4;
    b.quad("paint", at(outer[i], 0), at(outer[j], 0), at(inner[j], rise), at(inner[i], rise), color);
  }
  b.quad("paint", at(inner[0], rise), at(inner[1], rise), at(inner[2], rise), at(inner[3], rise), color);
  const line = gilt ? JOINERY_PAINT.gilt : tint(color, 0.8);
  const trim = outer.map(([px, py]): Point2 => [x + px - Math.sign(px) * (bevel + 0.022), y + py - Math.sign(py) * (bevel + 0.022)]);
  ribbon(b, "paint", [...trim, trim[0], trim[1]].slice(0, 5), z + rise, 0.008, 0.003, line);
  if (h < 0.3) return;
  // 如意头：左右两道，各由上下两个涡卷在腰间接成一笔。
  const r = Math.min(w, h) * 0.105;
  for (const q of [-1, 1]) {
    const upper = spiral(x + q * r * 1.12, y + r, r, 1.25, q), lower = spiral(x + q * r * 1.12, y - r, r, 1.25, -q, Math.PI / 2);
    ribbon(b, "paint", [...upper.reverse(), ...lower.slice(1)], z + rise, 0.012, 0.006, line);
  }
  ribbon(b, "paint", [[x, y - r * 2.3], [x, y + r * 2.3]], z + rise, 0.009, 0.004, line);
}

export type JoineryStyle = {
  pattern: LatticeKind;
  transom: LatticeKind;
  /** 隔扇与窗扇的油色 */
  sash: Rgb;
  gilt: boolean;
};
/** 两柱之间的净空；z 为槛框正面。 */
export type Opening = { x0: number; x1: number; y0: number; y1: number; z: number; seed: number; style: JoineryStyle };

const FRAME_DEPTH = 0.1;
const JAMB = 0.11;

function frameBox(b: Builder, x0: number, x1: number, y0: number, y1: number, z: number, skip = "b") {
  b.box("paint", x1 - x0, y1 - y0, FRAME_DEPTH, (x0 + x1) / 2, (y0 + y1) / 2, z - FRAME_DEPTH / 2, JOINERY_PAINT.frame, skip);
}

/** 一扇隔扇：边梃抹头、隔心、绦环板、裙板；原点在扇底正中，正面朝 +z。 */
function panelLeaf(b: Builder, w: number, h: number, style: JoineryStyle, seed: number, handle: number) {
  const stile = 0.052 + w * 0.022, depth = 0.05;
  const rail = 0.058;
  const inner = w - stile * 2;
  for (const s of [-1, 1]) b.box("paint", stile, h, depth, s * (w / 2 - stile / 2), h / 2, 0, style.sash);
  const skirt = h * 0.255, belt = h * 0.062;
  const rails = [0.045, 0.09 + skirt + rail / 2, 0.09 + skirt + rail * 1.5 + belt, h - rail / 2];
  const heights = [0.09, rail, rail, rail];
  rails.forEach((y, i) => b.box("paint", inner, heights[i], depth - 0.004, 0, y, 0, style.sash, "lr"));
  const face = 0.004;
  raisedPanel(b, inner, skirt, 0, 0.09 + skirt / 2, face, JOINERY_PAINT.panel, style.gilt);
  raisedPanel(b, inner, belt, 0, 0.09 + skirt + rail + belt / 2, face, JOINERY_PAINT.panel, style.gilt);
  const base = rails[2] + rail / 2, top = h - rail;
  lattice(b, style.pattern, inner, top - base, 0, (base + top) / 2, 0.016, { color: style.sash, seed });
  if (!handle) return;
  const y = 0.09 + skirt + rail * 1.5 + belt;
  b.box("metal", 0.05, 0.11, 0.005, handle * (w / 2 - stile / 2), y, depth / 2 + 0.002, [0.24, 0.2, 0.15], "b");
}

/** 横披：中槛以上的固定花窗，分作几扇。 */
function transom(b: Builder, o: Opening, y0: number, y1: number, panes: number, seed: number) {
  const [x0, x1] = [o.x0 + JAMB, o.x1 - JAMB];
  const post = 0.075;
  const w = (x1 - x0 - post * (panes - 1)) / panes;
  for (let i = 0; i < panes; i += 1) {
    const x = x0 + i * (w + post);
    if (i) frameBox(b, x - post, x, y0, y1, o.z - 0.004);
    sash(b, x, x + w, y0, y1, o.z - 0.02, o.style.transom, o.style, "paper", seed + i);
  }
}

/** 单扇窗：细边框加棂条。 */
function sash(b: Builder, x0: number, x1: number, y0: number, y1: number, z: number, kind: LatticeKind, style: JoineryStyle, backing: "paper" | "glass", seed: number) {
  const t = 0.042, depth = 0.045;
  const [x, y, w, h] = [(x0 + x1) / 2, (y0 + y1) / 2, x1 - x0, y1 - y0];
  for (const s of [-1, 1]) {
    b.box("paint", t, h, depth, x + s * (w / 2 - t / 2), y, z - depth / 2, style.sash, "btu");
    b.box("paint", w - t * 2, t, depth, x, y + s * (h / 2 - t / 2), z - depth / 2 - 0.002, style.sash, "blr");
  }
  lattice(b, kind, w - t * 2, h - t * 2, x, y, z - 0.01, { color: style.sash, backing, seed });
}

/** 槛框的公共部分：抱框与上槛；返回中槛底面高度，净空不足时不设横披。 */
function surround(b: Builder, o: Opening, base: number): { leafTop: number; hasTransom: boolean } {
  const head = 0.1, middle = 0.12;
  const height = o.y1 - o.y0;
  const hasTransom = height > 2.95;
  const leafTop = hasTransom ? o.y0 + 0.15 + (height - 0.37) * 0.8 : o.y1 - head;
  frameBox(b, o.x0, o.x0 + JAMB, base, o.y1, o.z, "bl");
  frameBox(b, o.x1 - JAMB, o.x1, base, o.y1, o.z, "br");
  frameBox(b, o.x0 + JAMB, o.x1 - JAMB, o.y1 - head, o.y1, o.z - 0.002, "blr");
  if (hasTransom) {
    frameBox(b, o.x0 + JAMB, o.x1 - JAMB, leafTop, leafTop + middle, o.z + 0.012, "blr");
    transom(b, o, leafTop + middle, o.y1 - head, 3, o.seed + 20);
  }
  return { leafTop, hasTransom };
}

/** 隔扇门一间；ajar 为真时中间两扇虚掩，露出昏暗的屋内。 */
export function doorBay(b: Builder, o: Opening, ajar = false) {
  const { leafTop } = surround(b, o, o.y0);
  const sill = 0.15;
  const [x0, x1] = [o.x0 + JAMB, o.x1 - JAMB];
  b.box("paint", x1 - x0, sill, 0.12, (x0 + x1) / 2, o.y0 + sill / 2, o.z - 0.05, tint(JOINERY_PAINT.frame, 0.8), "lru");
  const gap = 0.004, count = 4;
  const w = (x1 - x0) / count, bottom = o.y0 + sill + 0.004, h = leafTop - bottom - 0.004;
  const z = o.z - 0.05;
  for (let i = 0; i < count; i += 1) {
    const middle = i === 1 || i === 2;
    const handle = i === 1 ? 1 : i === 2 ? -1 : 0;
    const swing = ajar && middle ? (i === 1 ? 0.2 : 0.62) : 0;
    const hinge = i === 1 ? -1 : 1;
    // 门轴在外侧边梃，向屋内开。
    b.place(x0 + w * (i + 0.5) + (hinge * w) / 2, bottom, z, -hinge * swing, () => {
      b.place((-hinge * w) / 2, 0, 0, 0, () => panelLeaf(b, w - gap, h, o.style, o.seed + i, handle));
    });
  }
  if (!ajar) {
    backing(b, o.x0, o.x1, o.y0, o.y1, o.z);
    return;
  }
  backing(b, o.x0, x0 + w, o.y0, o.y1, o.z);
  backing(b, x1 - w, o.x1, o.y0, o.y1, o.z);
  backing(b, x0 + w, x1 - w, leafTop, o.y1, o.z);
  darkRoom(b, x0 + w, x1 - w, o.y0, leafTop, z - 0.03);
}

/** 屋内是空的：装修背后衬一层暗面，门窗缝里才不会漏出天光。 */
function backing(b: Builder, x0: number, x1: number, y0: number, y1: number, z: number) {
  const back = z - 0.14, lap = 0.08;
  b.quad("paint", [x0 - lap, y0, back], [x1 + lap, y0, back], [x1 + lap, y1 + lap, back], [x0 - lap, y1 + lap, back], GLOOM);
}

const GLOOM: Rgb = [0.012, 0.009, 0.007];

/** 门缝里看到的屋内：近门处有地面，往里渐隐入暗处。 */
function darkRoom(b: Builder, x0: number, x1: number, y0: number, y1: number, z: number) {
  const far = z - 1.7, spread = 0.5;
  const shade: Rgb = [0.09, 0.075, 0.06];
  const [l, r] = [x0 - spread, x1 + spread];
  b.quad("square", [l, y0 + 0.002, z], [r, y0 + 0.002, z], [r, y0 + 0.002, far], [l, y0 + 0.002, far], [0.22, 0.2, 0.18]);
  // 里墙用窗纸材质：白天压暗，黄昏随屋里的灯一起亮。
  b.quad("paper", [l, y0, far], [r, y0, far], [r, y1, far], [l, y1, far], [0.05, 0.043, 0.035], [0.1, 0.1, 0.9, 0.9]);
  b.quad("cut", [x0, y0, z], [l, y0, far], [l, y1, far], [x0, y1, z], shade);
  b.quad("cut", [r, y0, far], [x1, y0, z], [x1, y1, z], [r, y1, far], shade);
  b.quad("cut", [l, y1, far], [r, y1, far], [r, y1, z], [l, y1, z], shade);
}

/** 干摆槛墙的墙面：磨砖对缝，只靠每块砖的深浅区分。朝 +z。 */
export function dryBrick(b: Builder, x0: number, x1: number, y0: number, y1: number, z: number, seed: number, tone = 1) {
  const random = seeded(seed);
  const rows = Math.max(1, Math.round((y1 - y0) / 0.072)), rowHeight = (y1 - y0) / rows;
  const length = 0.288;
  for (let r = 0; r < rows; r += 1) {
    const y = y0 + r * rowHeight;
    let x = x0;
    let next = x0 + (r % 2 ? length / 2 : length);
    while (x < x1 - 0.002) {
      const end = Math.min(x1, x1 - next < 0.05 ? x1 : next);
      const k = tone * (0.86 + random() * 0.2 + (random() > 0.93 ? -0.1 : 0));
      const warm = (random() - 0.5) * 0.03;
      const [u, v] = [0.107 + 0.2 * Math.floor(random() * 5), random()];
      // 磨砖对缝仍有发丝宽的缝，每块四边略微让开，露出后面的深色墙芯；
      // 材质在 u = 0.1 + 0.2k 处另画对缝，取样要避开。
      const s = 0.0012;
      b.quad("cut", [x + s, y + s, z], [end - s, y + s, z], [end - s, y + rowHeight - s, z], [x + s, y + rowHeight - s, z],
        [k * (1 + warm), k, k * (1 - warm)], [u, v, u + Math.min(0.186, (end - x) / 1.6), v + rowHeight / 1.6]);
      x = end;
      next = end + length;
    }
  }
  b.quad("cut", [x0, y0, z - 0.004], [x1, y0, z - 0.004], [x1, y1, z - 0.004], [x0, y1, z - 0.004], [0.3, 0.3, 0.3]);
}

/** 支摘窗一间：槛墙、榻板、间柱，上扇花棂糊纸，下扇玻璃四周嵌边棂。 */
export function windowBay(b: Builder, o: Opening, wall: number) {
  const face = o.z + 0.05, sillTop = o.y0 + wall + 0.065;
  dryBrick(b, o.x0 - 0.06, o.x1 + 0.06, o.y0, o.y0 + wall, face, o.seed * 7 + 3);
  b.box("paint", o.x1 - o.x0 + 0.12, 0.065, 0.32, (o.x0 + o.x1) / 2, sillTop - 0.0325, face + 0.03 - 0.16, tint(JOINERY_PAINT.frame, 0.86), "b");
  const { leafTop } = surround(b, o, sillTop);
  backing(b, o.x0, o.x1, o.y0 + wall, o.y1, o.z);
  const post = 0.09, mid = (o.x0 + o.x1) / 2;
  frameBox(b, mid - post / 2, mid + post / 2, sillTop, leafTop, o.z - 0.002, "btu");
  const split = sillTop + (leafTop - sillTop) * 0.5;
  for (const s of [-1, 1]) {
    const [x0, x1] = s < 0 ? [o.x0 + JAMB, mid - post / 2] : [mid + post / 2, o.x1 - JAMB];
    const seed = o.seed + (s < 0 ? 0 : 2);
    // 上扇支窗略出于下扇摘窗之外。
    sash(b, x0, x1, split, leafTop, o.z - 0.015, o.style.pattern, o.style, "paper", seed);
    sash(b, x0, x1, sillTop, split, o.z - 0.03, "border", o.style, "glass", seed + 1);
  }
}

/** 雀替：柱头两侧托枋的雕花木板；(x, y) 为贴柱的上角，dir 为伸出方向。 */
export function bracket(b: Builder, x: number, y: number, z: number, length: number, height: number, dir: 1 | -1, gilt: boolean) {
  const lobes = 4, n = lobes * 5;
  const thick = 0.036;
  const under = (f: number) => 0.05 + (height - 0.05) * (1 - f) ** 1.25 + 0.03 * Math.abs(Math.sin(Math.PI * lobes * f)) * (1 - f * 0.5);
  const edge = Array.from({ length: n + 1 }, (_, i): Point2 => [x + dir * length * (i / n), y - under(i / n)]);
  plate(b, "paint", [[x, y], ...edge, [x + dir * length, y]], z - thick, z + thick, JOINERY_PAINT.green);
  const line = gilt ? JOINERY_PAINT.gilt : tint(PAINT.cream, 0.45);
  for (const side of [1, -1]) {
    b.place(0, 0, z, side > 0 ? 0 : Math.PI, () => {
      const m = (px: number) => px * side;
      ribbon(b, "paint", edge.map(([px, py]): Point2 => [m(px), py + 0.016]), thick + 0.001, 0.011, 0.005, line);
      for (let k = 0; k < 3; k += 1) {
        const f = 0.12 + k * 0.25;
        const r = under(f) * 0.3;
        ribbon(b, "paint", spiral(m(x + dir * length * f), y - 0.02 - under(f) * 0.42, r, 1.35, side * dir), thick + 0.001, r * 0.34, 0.012, k % 2 ? tint(PAINT.blue, 1.2) : line);
      }
    });
  }
}
