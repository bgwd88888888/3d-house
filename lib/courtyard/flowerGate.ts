/**
 * 垂花门：前檐两根不落地的垂莲柱悬在柱外，中间满布花板与透雕花罩；
 * 前柱间开红漆攒边门，后柱间装四扇绿屏门，平日由两侧转入游廊。
 * 局部坐标以看面墙中线为原点，+Z 朝前院。
 */
import * as THREE from "three";
import { Builder, PAINT, type Rgb } from "@/lib/courtyard/builder";
import { DECO_ROWS } from "@/lib/courtyard/decoration";
import { type Cub, decoBeam, dressed, DRUM_SEAT, drumStone, hairpin, knocker, sparrow, stairs } from "@/lib/courtyard/gate";
import { FLOWER_GATE } from "@/lib/courtyard/layout";
import { BUD, curl, flower, leaflet, pose, shade, sheet, stud, vine } from "@/lib/courtyard/plaque";
import { rafters, roofTop, tileRoof, type RoofSpec } from "@/lib/courtyard/roof";

const { base: FLOOR, column: COLUMN } = FLOWER_GATE;
const X = FLOWER_GATE.bay / 2;
const Z = FLOWER_GATE.depth / 2;
const TOP = FLOOR + COLUMN;
/** 垂莲柱中线、台明边与台明半宽（正好接住两侧游廊）。 */
const POST = Z + 0.72;
const EDGE = Z + 0.55;
const SIDE = 1.95;
/** 屋脊居于垂柱与后檐柱之间，前后坡等长。 */
const RIDGE = (POST - Z) / 2;
const SPAN = (POST + Z) / 2;
const ROOF: RoofSpec = { x0: -2.36, x1: 2.36, front: SPAN + 0.7, back: SPAN + 0.7, half: SPAN, plateY: TOP + 0.7, style: "tong", ridge: "qing" };
const surfaceY = (z: number) => roofTop(ROOF, z - RIDGE);
const purlinY = (z: number) => surfaceY(z) - 0.37;
const WHITE: Rgb = [1, 1, 1];
const TAU = Math.PI * 2;
const RED = PAINT.red, GREEN: Rgb = [0.034, 0.112, 0.07], GOLD = PAINT.gold;
const ROSE: Rgb = [0.34, 0.052, 0.036], PEACH: Rgb = [0.5, 0.2, 0.135], LEAF: Rgb = [0.05, 0.17, 0.095];

const wood = (b: Builder, w: number, h: number, d: number, x: number, y: number, z: number, color: Rgb) => dressed(b, "paint", w, h, d, x, y, z, color, 0.007);

/** 正反两面各画一遍；draw 的 mirror 把 x 翻过来，两面的花叶才对得上。 */
function bothFaces(b: Builder, draw: (mirror: 1 | -1) => void) {
  draw(1);
  b.within(pose(0, 0, 0, 0, Math.PI), () => draw(-1));
}

/** 花罩：两端垂得深、当中收浅的缠枝牡丹；y = 0 为帘笼枋底。 */
function canopyCarving(b: Builder, half: number) {
  const depth = (x: number) => 0.13 + 0.27 * Math.abs(x / half) ** 1.7;
  const edge = (x: number) => -depth(x) + 0.014 * Math.cos(x * 21);
  const curls = [[1.26, 0.14, 1.35], [0.97, 0.115, -1.35], [0.72, 0.092, 1.3], [0.51, 0.078, -1.3], [0.31, 0.064, 1.3]];
  vine(b, "paint", (t) => { const x = (t * 2 - 1) * (half + 0.01); return [x, edge(x)]; }, 0.02, 0.024, GOLD, 76, true);
  for (const s of [-1, 1]) {
    for (const [x, r, turns] of curls) {
      const path = curl(x, -depth(x) * 0.5, r, turns > 0 ? 1.4 : 1.75, turns);
      vine(b, "paint", (t) => { const [px, py] = path(t); return [px * s, py]; }, 0.014, 0.017, GOLD, 18, true);
    }
    // 两端立边贴住垂柱，把花罩收成一整块。
    b.box("paint", 0.026, depth(half) + 0.03, 0.05, s * (half - 0.013), -(depth(half) + 0.03) / 2, 0, GOLD, "u");
  }
  bothFaces(b, (mirror) => {
    const leaf = (x: number, y: number, angle: number, length: number, color: Rgb = LEAF) =>
      leaflet(b, "paint", mirror * x, y, 0, mirror > 0 ? angle : Math.PI - angle, length, length * 0.32, Math.min(0.02, length * 0.16), color, mirror * 0.14);
    for (const s of [-1, 1]) {
      const turn = (a: number) => (s > 0 ? a : Math.PI - a);
      curls.forEach(([x, r], i) => {
        const y = -depth(x) * 0.5;
        flower(b, "paint", mirror * s * x, y, 0, r * (i % 2 ? 0.34 : 0.44), 0.034, i % 2 ? PEACH : ROSE, BUD, GOLD);
        leaf(s * (x - r * 0.8), y + r * 0.55, turn(2.5), r * 1.05);
        leaf(s * (x + r * 0.85), y - r * 0.2, turn(-0.75), r * 1.15);
        leaf(s * (x + r * 0.5), y + r * 0.75, turn(0.6), r * 0.95);
        leaf(s * (x - r * 0.6), edge(x - r * 0.6) + 0.01, turn(1.9), r * 0.8);
      });
    }
    flower(b, "paint", 0, -0.068, 0, 0.066, 0.045, ROSE, BUD, GOLD);
    for (const a of [0, 0.42, -0.42]) for (const s of [-1, 1]) leaf(s * 0.05, -0.07, s > 0 ? a : Math.PI - a, 0.13);
  });
}

/** 垂莲柱头：三层莲瓣向下收拢，瓣边描金，末端一粒莲子。 */
function lotus(b: Builder, y: number) {
  const height = 0.34;
  const radius = (s: number) => 0.05 + 0.074 * Math.sin(Math.PI * Math.min(1, 0.14 + s * 0.86)) ** 0.8;
  // 两道仰覆的收腰线脚，托住方柱。
  for (const [w, h, at] of [[0.215, 0.026, 0.107], [0.196, 0.018, 0.085]]) dressed(b, "paint", w, h, w, 0, y + at, 0, GOLD, 0.005);
  b.lathe("paint", [[0.09, 0.076], [0.074, 0.056], [0.074, 0.044], [0.098, 0.034], [0.112, 0.02], [0.106, 0.004], [0.085, -0.004]].reverse() as [number, number][], 0, y, 0, 24, shade(PAINT.blue, 1.6));
  sheet(b, "paint", 18, 5, (u, v) => {
    const r = radius(1 - v) - 0.006;
    return [Math.sin(u * TAU) * r, y - (1 - v) * height, Math.cos(u * TAU) * r];
  }, shade(LEAF, 0.6));
  const tiers = [[0, 0.5, 0.03, ROSE], [0.24, 0.5, 0.021, shade(PAINT.blue, 2)], [0.5, 0.47, 0.013, LEAF]] as const;
  const across = [-1, -0.8, -0.38, 0, 0.38, 0.8, 1];
  tiers.forEach(([from, length, puff, color], k) => {
    const count = 9, step = TAU / count;
    for (let i = 0; i < count; i += 1) {
      sheet(b, "paint", 6, 5, (u, v) => {
        // 横向网格在瓣边加密，金边才是一条细线。
        const at = Math.min(5.999, Math.max(0, u * 6)), n = Math.floor(at);
        const q = across[n] + (across[n + 1] - across[n]) * (at - n);
        const t = Math.min(1, Math.max(0, 1 - v));
        const a = (i + k * 0.5) * step + q * step * 0.5 * Math.min(1, 0.72 + t) * Math.sqrt(Math.max(0, 1 - Math.max(0, (t - 0.45) / 0.55) ** 2.2));
        const s = from + t * length;
        const r = radius(s) + puff * (0.25 + 0.75 * t) * (1 - 0.65 * q * q) + 0.012 * t ** 5;
        return [Math.sin(a) * r, y - s * height, Math.cos(a) * r];
      }, (u, v) => (u < 0.1 || u > 0.9 || v < 0.1 ? GOLD : shade(color, 0.6 + 0.4 * (1 - v))));
    }
  });
  b.lathe("paint", [[0.004, -height - 0.05], [0.024, -height - 0.036], [0.032, -height - 0.012], [0.046, -height + 0.014]], 0, y, 0, 14, GOLD);
}

/** 台明、踏跺与地面。 */
function platform(b: Builder) {
  for (const s of [1, -1]) {
    b.place(0, 0, 0, s > 0 ? 0 : Math.PI, () => {
      for (const [from, to, tone] of [[-SIDE, -0.62, 0.92], [-0.62, 0.7, 1], [0.7, SIDE, 0.88]]) {
        dressed(b, "stone", to - from - 0.004, 0.13, 0.4, (from + to) / 2, FLOOR - 0.065, EDGE - 0.2, shade(WHITE, tone), 0.011);
        b.box("stone", to - from, FLOOR - 0.12, 0.2, (from + to) / 2, (FLOOR - 0.12) / 2, EDGE - 0.115, shade(WHITE, tone * 0.86), "btulr");
      }
      dressed(b, "stone", 0.36, 0.13, (EDGE - 0.4) * 2 - 0.004, SIDE - 0.18, FLOOR - 0.065, 0, shade(WHITE, 0.95), 0.011);
      b.box("brick", 0.2, FLOOR - 0.12, EDGE * 2 - 0.05, SIDE - 0.115, (FLOOR - 0.12) / 2, 0, WHITE, "lfbtu");
      stairs(b, 1.32, FLOOR, 3, EDGE, 0.32, s > 0 ? 71 : 83);
    });
  }
  b.quad("square", [0.36 - SIDE, FLOOR - 0.002, EDGE - 0.4], [SIDE - 0.36, FLOOR - 0.002, EDGE - 0.4], [SIDE - 0.36, FLOOR - 0.002, 0.4 - EDGE], [0.36 - SIDE, FLOOR - 0.002, 0.4 - EDGE]);
}

/** 柱、进深方向的梁架、山花与悬山博风。 */
function frame(b: Builder) {
  for (const s of [-1, 1] as const) {
    const x = s * X;
    for (const z of [Z, -Z]) {
      b.lathe("paint", [[0.139, FLOOR + 0.05], [0.136, 1.9], [0.126, TOP]], x, 0, z, 20, GREEN);
      b.lathe("stone", [[0.21, FLOOR], [0.205, FLOOR + 0.018], [0.165, FLOOR + 0.058], [0.13, FLOOR + 0.062]], x, 0, z, 20, shade(WHITE, 0.82));
    }
    const long = POST + Z, mid = (POST - Z) / 2;
    b.within(pose(x, 0, mid, 0, Math.PI / 2), () => {
      decoBeam(b, long + 0.1, 0.27, 0.17, TOP + 0.125, 0, "fullBeam");
      decoBeam(b, long, 0.17, 0.1, TOP - 0.13, 0, "plainBeam");
    });
    wood(b, 0.18, 0.28, 0.12, x, TOP + 0.125, -Z - 0.09, GREEN);
    // 麻叶梁头：云头轮廓，两面勾金线。
    const [z0, y0] = [POST + 0.09, TOP + 0.125];
    const head = [[0, -0.135], [0, 0.135], [0.17, 0.135], [0.25, 0.1], [0.285, 0.03], [0.26, -0.035], [0.2, -0.045], [0.175, -0.1], [0.11, -0.135]] as const;
    b.slab("paint", head.map(([p, q]) => [z0 + p, y0 + q] as const), x - 0.085, x + 0.085, PAINT.blue);
    for (const f of [-1, 1]) {
      b.within(pose(x + f * 0.085, y0, z0, 0, (f * Math.PI) / 2), () => {
        const side = (p: readonly [number, number]) => [-f * p[0], p[1]] as const;
        const [big, small] = [curl(0.17, 0.035, 0.08, -2.2, 1.4), curl(0.09, -0.065, 0.05, 1.2, -1.2)];
        vine(b, "paint", (t) => side(big(t)), 0.009, 0.012, GOLD, 22);
        vine(b, "paint", (t) => side(small(t)), 0.007, 0.01, GOLD, 16);
      });
    }
    // 山花板与其上的瓜柱、三架梁。
    const line = Array.from({ length: 9 }, (_, i): [number, number] => { const z = POST - (i / 8) * long; return [z, surfaceY(z) - 0.17]; });
    b.slab("paint", [[-Z, TOP + 0.24], [POST, TOP + 0.24], ...line], x - 0.02, x + 0.02, shade(RED, 0.9));
    for (const f of [-1, 1]) {
      const face = x + f * 0.05;
      wood(b, 0.08, 0.17, SPAN + 0.3, face, purlinY(RIDGE + SPAN / 2) - 0.2, RIDGE, GREEN);
      wood(b, 0.08, purlinY(RIDGE) - purlinY(RIDGE + SPAN / 2) + 0.14, 0.17, face, (purlinY(RIDGE) + purlinY(RIDGE + SPAN / 2)) / 2 - 0.08, RIDGE, GREEN);
      for (const q of [-1, 1]) wood(b, 0.08, purlinY(RIDGE + SPAN / 2) - TOP - 0.5, 0.17, face, (purlinY(RIDGE + SPAN / 2) + TOP - 0.02) / 2, RIDGE + (q * SPAN) / 2, GREEN);
    }
    // 博风板随屋面弯曲，檩头处钉七颗梅花钉。
    const reach = ROOF.front - 0.05;
    const curve = (drop: number) => Array.from({ length: 15 }, (_, i): [number, number] => { const z = RIDGE + (i / 7 - 1) * reach; return [z, surfaceY(z) - drop]; });
    b.slab("paint", [...curve(0.36), ...curve(0.05).reverse()], s > 0 ? 2.2 : -2.255, s > 0 ? 2.255 : -2.2, RED);
    for (const z of [POST, RIDGE + SPAN / 2, RIDGE, RIDGE - SPAN / 2, -Z]) {
      b.within(pose(s * 2.255, surfaceY(z) - 0.215, z, 0, (s * Math.PI) / 2), () => {
        stud(b, "metal", 0, 0, 0, 0.019, WHITE, 7, 3);
        for (let i = 0; i < 6; i += 1) stud(b, "metal", Math.cos((i / 6) * TAU) * 0.056, Math.sin((i / 6) * TAU) * 0.056, 0, 0.017, WHITE, 7, 3);
      });
      wood(b, 0.5, 0.13, 0.07, s * (X + 0.34), purlinY(z) - 0.165, z, GREEN);
    }
  }
  for (const z of [POST, -Z]) b.roller("deco", 0.11, X * 2 + 1.2, 0, purlinY(z), z, 14, WHITE, DECO_ROWS.fullPurlin);
  for (const z of [RIDGE + SPAN / 2, RIDGE, RIDGE - SPAN / 2]) b.roller("paint", 0.105, X * 2 + 1.2, 0, purlinY(z), z, 12, RED);
}

/** 前檐：垂莲柱之间自上而下为檐枋、花板、帘笼枋与花罩。 */
function hangingFront(b: Builder) {
  const clear = X - 0.09;
  for (const s of [-1, 1]) {
    wood(b, 0.18, 0.86, 0.18, s * X, TOP - 0.18, POST, GREEN);
    b.within(pose(s * X, 0, POST), () => lotus(b, TOP - 0.73));
    // 垂柱与檐柱之间的骑马雀替。
    b.place(s * X, TOP - 0.215, POST - 0.09, Math.PI / 2, () => sparrow(b, 0.46, 0.3, 0.07));
  }
  decoBeam(b, clear * 2, 0.2, 0.1, TOP + 0.09, POST, "fullBeam");
  decoBeam(b, clear * 2, 0.17, 0.11, TOP - 0.285, POST, "fullBeam");
  const panels = 4, w = (clear * 2) / panels;
  for (let i = 0; i <= panels; i += 1) wood(b, 0.055, 0.19, 0.085, Math.max(0.028 - clear, Math.min(clear - 0.028, i * w - clear)), TOP - 0.105, POST, GREEN);
  for (let i = 0; i < panels; i += 1) {
    const ground = shade(i % 3 ? PAINT.blue : RED, 1.4);
    b.within(pose((i + 0.5) * w - clear, TOP - 0.105, POST), () => {
      b.box("paint", w - 0.05, 0.19, 0.024, 0, 0, 0, ground, "tulr");
      bothFaces(b, () => {
        for (const s of [-1, 1]) {
          b.box("paint", w - 0.05, 0.012, 0.016, 0, s * 0.088, 0.02, GOLD, "b");
          b.box("paint", 0.012, 0.164, 0.016, s * (w / 2 - 0.032), 0, 0.02, GOLD, "b");
          vine(b, "paint", (t) => [s * (0.05 + t * 0.22), 0.028 * Math.sin(t * 7) * s], 0.007, 0.01, GOLD, 12);
          for (const [x, a, l] of [[0.05, 0.62, 0.11], [0.06, -0.62, 0.11], [0.16, 0.5, 0.09]]) {
            leaflet(b, "paint", s * x, 0, 0.012, s > 0 ? a : Math.PI - a, l, 0.03, 0.014, GOLD, s * -Math.sign(a) * 0.2);
          }
          flower(b, "paint", s * 0.272, 0, 0.012, 0.03, 0.02, PEACH, BUD, GOLD);
        }
        flower(b, "paint", 0, 0, 0.013, 0.07, 0.034, GOLD, BUD);
      });
    });
  }
  b.within(pose(0, TOP - 0.37, POST), () => canopyCarving(b, clear));
}

/** 攒边门扇：边抹起框，门心板退后；dir 为门扇自铰链伸出的方向。 */
function framedLeaf(b: Builder, w: number, h: number, dir: 1 | -1) {
  const x = (dir * w) / 2;
  b.box("paint", w - 0.02, h - 0.02, 0.026, x, h / 2, 0, shade(RED, 0.9), "tulr");
  for (const s of [-1, 1]) wood(b, 0.085, h, 0.055, x + (s * (w - 0.085)) / 2, h / 2, 0, RED);
  for (const y of [0.045, 0.62, 0.76, 1.52, 1.66, h - 0.045]) wood(b, w - 0.17, 0.09, 0.05, x, y, 0, RED);
  b.within(new THREE.Matrix4().makeScale(0.6, 0.6, 0.6).setPosition(dir * (w - 0.17), 1.09, 0.013), () => knocker(b, 32, 8));
}

const DRUM = { x: 1.1, y: FLOOR + 0.02, z: Z + 0.3, k: 0.62 } as const;
export const FLOWER_CUBS: readonly Cub[] = [-1, 1].map((s) => (
  { x: FLOWER_GATE.x + s * DRUM.x, y: DRUM.y + DRUM_SEAT * DRUM.k, z: FLOWER_GATE.z + DRUM.z, scale: 0.15 }
));

/** 前柱缝的红门：两扇向内敞开，露出后面的屏门。 */
function redDoor(b: Builder) {
  const lintel = 2.86, h = 2.24;
  const mid = (lintel + FLOOR) / 2, tall = lintel - FLOOR;
  wood(b, 3, 0.2, 0.1, 0, FLOOR + 0.1, Z, shade(RED, 0.85));
  wood(b, 3, 0.17, 0.13, 0, lintel, Z, shade(RED, 0.9));
  b.box("stone", 2.9, 0.03, 0.42, 0, FLOOR + 0.004, Z, shade(WHITE, 0.82));
  decoBeam(b, 3, 0.26, 0.13, TOP - 0.13, Z, "fullBeam");
  b.box("paint", 3, TOP - 0.26 - lintel, 0.03, 0, (TOP - 0.26 + lintel) / 2, Z, shade(RED, 0.95), "tu");
  b.box("paint", 3, surfaceY(Z) - 0.2 - TOP, 0.03, 0, (surfaceY(Z) - 0.2 + TOP) / 2, Z, shade(RED, 0.8), "u");
  for (const s of [-1, 1] as const) {
    wood(b, 0.12, tall, 0.11, s * 1.425, mid, Z, shade(RED, 0.9));
    // 门轴填住门扇与槛框之间的缝。
    b.lathe("paint", [[0.036, FLOOR + 0.05], [0.036, lintel - 0.08]], s * 1.035, 0, Z - 0.095, 10, shade(RED, 0.9));
    wood(b, 0.12, tall, 0.13, s * 1.1, mid, Z, shade(RED, 0.9));
    b.box("paint", 0.24, tall, 0.03, s * 1.26, mid, Z, shade(RED, 0.95), "tulr");
    for (const y of [1.2, 1.36, 2.1, 2.26]) wood(b, 0.22, 0.05, 0.06, s * 1.26, y, Z, RED);
    dressed(b, "stone", 0.2, 0.17, 0.34, s * 1.1, FLOOR + 0.1, Z - 0.04, shade(WHITE, 0.82));
    b.place(s * DRUM.x, DRUM.y, DRUM.z, 0, () => drumStone(b, DRUM.k));
    b.place(s * 1.03, FLOOR + 0.06, Z - 0.09, s * -1.36, () => framedLeaf(b, 1.02, h, s > 0 ? -1 : 1));
  }
  for (const x of [-0.72, -0.24, 0.24, 0.72]) hairpin(b, x, lintel, Z + 0.065, 0.066);
}

/** 屏门斗方的位置：四扇一排，正反两面都贴；另用贴图材质绘制。 */
const SCREEN = { leaf: 0.695, y: FLOOR + 1.45, size: 0.3 } as const;

/** 后柱缝的四扇绿屏门。 */
function screenDoors(b: Builder) {
  const h = 2.36, w = SCREEN.leaf;
  wood(b, 3, 0.09, 0.12, 0, FLOOR + 0.045, -Z, shade(RED, 0.85));
  wood(b, 3, 0.14, 0.12, 0, FLOOR + 0.16 + h, -Z, shade(RED, 0.9));
  decoBeam(b, 3, 0.26, 0.13, TOP - 0.13, -Z, "fullBeam");
  decoBeam(b, 3, purlinY(-Z) - 0.1 - TOP, 0.05, (purlinY(-Z) - 0.1 + TOP) / 2, -Z, "board");
  b.box("paint", 3, TOP - 0.26 - FLOOR - 0.23 - h, 0.03, 0, (TOP - 0.03 + FLOOR + h) / 2, -Z, shade(RED, 0.95), "tu");
  for (const s of [-1, 1]) wood(b, 0.1, h + 0.2, 0.11, s * 1.4425, FLOOR + 0.1 + h / 2, -Z, shade(RED, 0.9));
  for (let i = 0; i < 4; i += 1) {
    const x = (i - 1.5) * w;
    dressed(b, "paint", w - 0.006, h - 0.01, 0.045, x, FLOOR + 0.09 + h / 2, -Z, shade(GREEN, 0.92 + (i % 2) * 0.14), 0.005);
    if (i) b.box("paint", 0.05, h - 0.02, 0.03, x - w / 2, FLOOR + 0.09 + h / 2, -Z, shade(GREEN, 0.6), "tu");
    for (const y of [0.3, h - 0.3]) for (const s of [-1, 1]) b.box("metal", 0.09, 0.022, 0.05, x + s * (w / 2 - 0.05), FLOOR + 0.09 + y, -Z, [0.5, 0.56, 0.8]);
  }
}

/** 斗方贴片几何：uv.x 每字占四分之一。 */
export function buildBlessings(): Builder {
  const b = new Builder();
  const r = SCREEN.size / Math.SQRT2 * 1.04;
  b.place(FLOWER_GATE.x, 0, FLOWER_GATE.z - Z, 0, () => {
    for (const back of [0, Math.PI]) for (let i = 0; i < 4; i += 1) {
      b.place(0, 0, 0, back, () => {
        const x = (i - 1.5) * SCREEN.leaf, y = SCREEN.y, z = 0.0245;
        b.quad("paint", [x, y - r, z], [x + r, y, z], [x, y + r, z], [x - r, y, z], WHITE, [i / 4, 0, (i + 1) / 4, 1]);
      });
    }
  });
  return b;
}

/** 看面墙到前柱之间的短墙，封住门侧的空当：砖砌，两面各留一方抹灰墙心。 */
function returnWalls(b: Builder) {
  const [z0, z1] = [-0.24, Z - 0.09];
  const high = TOP - 0.215 - FLOOR;
  // 墙心只留在看面墙以南露出来的那一段。
  const d = z1 - 0.21, z = (z1 + 0.21) / 2, w = d - 0.26;
  const [low, top] = [FLOOR + 1.02, TOP - 0.36];
  for (const s of [-1, 1]) {
    const x = s * (X + 0.03);
    b.box("brick", 0.32, high, z1 - z0, x, FLOOR + high / 2, (z0 + z1) / 2);
    for (const f of [-1, 1]) b.within(pose(x + f * 0.16, 0, z, 0, (f * Math.PI) / 2), () => {
      b.box("plaster", w, top - low, 0.012, 0, (low + top) / 2, 0.006, shade(WHITE, 0.86), "b");
      dressed(b, "cut", d - 0.02, 0.06, 0.06, 0, FLOOR + 0.93, 0.02, shade(WHITE, 1.05), 0.01);
      for (const e of [-1, 1]) {
        dressed(b, "cut", w + 0.08, 0.045, 0.035, 0, e > 0 ? top : low, 0.014, WHITE, 0.006);
        dressed(b, "cut", 0.045, top - low - 0.045, 0.035, (e * (w + 0.035)) / 2, (low + top) / 2, 0.014, WHITE, 0.006);
      }
    });
  }
}

export function buildFlowerGate(): Builder {
  const b = new Builder();
  b.place(FLOWER_GATE.x, 0, FLOWER_GATE.z, 0, () => {
    platform(b);
    frame(b);
    b.place(0, 0, RIDGE, 0, () => {
      tileRoof(b, ROOF);
      for (const side of [1, -1] as const) rafters(b, ROOF, side, ROOF.front, 0, -2.2, 2.2);
    });
    hangingFront(b);
    redDoor(b);
    screenDoors(b);
    returnWalls(b);
  });
  return b;
}
