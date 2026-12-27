/**
 * 小式硬山房屋：台基踏跺、柱梁檩枋、装修、山墙墀头、封护檐与合瓦屋面。
 * 前后檐都按“朝 +z 的一面”绘制，背面整体转半圈；尺寸全部由 HallSpec 推算。
 */
import * as THREE from "three";
import { seeded, smoothstep } from "@/lib/cottage/random";
import { PAINT, type Builder, type Rgb } from "@/lib/courtyard/builder";
import { DECO_ROWS } from "@/lib/courtyard/decoration";
import {
  bracket, column, doorBay, dryBrick, JOINERY_PAINT, lattice, ribbon, rosette, spiral, tint, windowBay, type JoineryStyle,
} from "@/lib/courtyard/joinery";
import { columnRadius, eaveReach, GABLE, GALLERIES, hallWidth, type HallSpec } from "@/lib/courtyard/layout";
import { coursePieces, RAFTER_DEPTH, rafters, roofBand, roofTop, tileRoof, type RoofSpec } from "@/lib/courtyard/roof";

const WHITE: Rgb = [1, 1, 1];
const grey = (k: number): Rgb => [k, k, k];
type Side = 1 | -1;

/** 山墙厚 0.42：内皮越过柱中线 0.12。 */
const GABLE_INNER = GABLE - 0.42;
const KERB_WIDTH = 0.42;
const APRON = 0.75;
const PLINTH_EDGE = 0.06;
/** 踏跺级数；阶条石与每级踏步同高，正面石缝才能对齐。 */
const risers = (floor: number) => Math.max(2, Math.round(floor / 0.15));

export type HallFrame = {
  hall: HallSpec;
  /** 梢间柱中线、山墙外皮 */
  w: number;
  face: number;
  /** 各柱中线的 x */
  axes: readonly number[];
  half: number;
  radius: number;
  floor: number;
  /** 檐柱顶 */
  top: number;
  /** 枋高、垫板高、檩半径 */
  beam: number;
  pad: number;
  purlin: number;
  /** 墀头前皮与后檐墙外皮的 |z| */
  pier: number;
  rear: number;
  /** 博缝砖高 */
  fascia: number;
  roof: RoofSpec;
};

export function hallFrame(hall: HallSpec): HallFrame {
  const w = hallWidth(hall) / 2;
  const half = hall.depth / 2;
  const radius = columnRadius(hall.column);
  const d = radius * 2;
  const reach = half + eaveReach(hall.column);
  const [pad, purlin] = [d * 0.5, d * 0.4];
  const top = hall.base + hall.column;
  let x = -w;
  return {
    hall, w, half, radius, top, pad, purlin,
    face: w + GABLE,
    axes: [-w, ...hall.bays.map((bay) => (x += bay))],
    floor: hall.base,
    beam: d,
    pier: half + eaveReach(hall.column) * 0.54,
    rear: half + GABLE,
    fascia: 0.26 + (hall.column - 2.45) * 0.11,
    roof: {
      x0: -w - GABLE - 0.11, x1: w + GABLE + 0.11, front: reach, back: hall.back === "open" ? reach : half + GABLE + 0.27,
      half, plateY: top + pad + purlin * 2 + RAFTER_DEPTH, style: "he", ridge: hall.bays.length > 2 ? "qing" : "round",
    },
  };
}

const goldPlane = (f: HallFrame, porch: number) => f.half - porch;
/** 金柱比檐柱高出的量：檩条始终贴着椽底。 */
const goldRise = (f: HallFrame, porch: number) => roofTop(f.roof, goldPlane(f, porch)) - f.roof.plateY;

/** 山墙某一侧是否接游廊：只在真有游廊端头的地方开门洞。 */
export function gableDoor(hall: HallSpec, side: Side): boolean {
  if (!hall.passage) return false;
  const along = side * (hallWidth(hall) / 2 + GABLE), out = hall.depth / 2 - hall.porch / 2;
  const [c, s] = [Math.cos(hall.yaw), Math.sin(hall.yaw)];
  const x = hall.x + c * along + s * out, z = hall.z - s * along + c * out;
  return GALLERIES.some((run) => [run.points[0], run.points[run.points.length - 1]].some(([px, pz]) => Math.hypot(px - x, pz - z) < 0.5));
}

/** 四边略微倒棱的石料；每块深浅不同，块与块之间留细缝。 */
function stone(b: Builder, x0: number, x1: number, y0: number, y1: number, z0: number, z1: number, tone: number) {
  const g = 0.002, c = 0.008;
  const [l, r, back, front] = [x0 + g, x1 - g, z0 + g, z1 - g];
  const color = grey(tone);
  b.box("stone", r - l, y1 - c - y0, front - back, (l + r) / 2, (y0 + y1 - c) / 2, (back + front) / 2, color, "tu");
  const low = y1 - c;
  const k = 1 / 1.6;
  b.quad("stone", [l + c, y1, front - c], [r - c, y1, front - c], [r - c, y1, back + c], [l + c, y1, back + c], color, [l * k, -front * k, r * k, -back * k]);
  b.quad("stone", [l, low, front], [r, low, front], [r - c, y1, front - c], [l + c, y1, front - c], color);
  b.quad("stone", [r, low, back], [l, low, back], [l + c, y1, back + c], [r - c, y1, back + c], color);
  b.quad("stone", [r, low, front], [r, low, back], [r - c, y1, back + c], [r - c, y1, front - c], color);
  b.quad("stone", [l, low, back], [l, low, front], [l + c, y1, front - c], [l + c, y1, back + c], color);
}

/** 沿 x 铺一行条石，长度在 1–1.4 米间变化。 */
function stoneRow(b: Builder, x0: number, x1: number, y0: number, y1: number, z0: number, z1: number, seed: number) {
  const random = seeded(seed);
  const count = Math.max(1, Math.round((x1 - x0) / 1.25));
  const cuts = Array.from({ length: count + 1 }, (_, i) => x0 + ((x1 - x0) * (i + (i > 0 && i < count ? (random() - 0.5) * 0.24 : 0))) / count);
  for (let i = 0; i < count; i += 1) stone(b, cuts[i], cuts[i + 1], y0, y1, z0, z1, 0.88 + random() * 0.2);
  // 缝里填灰：台基内部是空的，不填会从缝里透出天空，成为闪烁的白点。
  for (const cut of cuts.slice(1, -1)) b.box("stone", 0.012, y1 - y0 - 0.014, z1 - z0 - 0.028, cut, (y0 + y1) / 2 - 0.007, (z0 + z1) / 2, grey(0.42), "lru");
}

function plinth(b: Builder, f: HallFrame) {
  const { hall, face, half, floor } = f;
  const x = face + PLINTH_EDGE;
  const front = half + APRON;
  const back = hall.back === "open" ? front : half + GABLE + 0.05;
  const kerb = floor - floor / risers(floor);
  const seed = Math.round(hall.x * 13 + hall.z * 7);
  // 台帮砌砖，四角埋头石，脚下一圈土衬石贴地。
  b.box("brick", x * 2 - 0.04, kerb + 0.1, front + back - 0.04, 0, (kerb - 0.1) / 2, (front - back) / 2, grey(0.92), "tu");
  for (const [z0, z1] of [[front - 0.1, front + 0.04], [-back - 0.04, -back + 0.1]]) stoneRow(b, -x - 0.04, x + 0.04, -0.1, 0.035, z0, z1, seed + z1);
  for (const s of [-1, 1]) {
    b.box("stone", 0.1, 0.135, front + back, s * (x - 0.01), -0.0325, (front - back) / 2, grey(0.94), "u");
    for (const [z0, z1] of [[front - 0.2, front - 0.008], [-back + 0.008, -back + 0.2]]) {
      stone(b, s > 0 ? x - 0.2 : -x + 0.008, s > 0 ? x - 0.008 : -x + 0.2, 0.03, kerb, z0, z1, 0.95);
    }
  }
  stoneRow(b, -x, x, kerb, floor, front - KERB_WIDTH, front, seed + 5);
  const inner = hall.back === "open" ? KERB_WIDTH : 0.2;
  stoneRow(b, -x, x, kerb, floor, -back, -back + inner, seed + 6);
  for (const s of [-1, 1] as const) {
    b.place(s * x, 0, 0, (s * Math.PI) / 2, () => {
      const [from, to] = [-(front - KERB_WIDTH), back - inner];
      stoneRow(b, s > 0 ? from : -to, s > 0 ? to : -from, kerb, floor, -0.2, 0, seed + 8 + s);
    });
  }
  // 方砖略压进阶条石的倒棱，盖住两者之间的缝。
  const [side, z0, z1] = [x - 0.195, front - KERB_WIDTH + 0.005, -back + inner - 0.005], y = floor - 0.002;
  b.quad("square", [-side, y, z0], [side, y, z0], [side, y, z1], [-side, y, z1],
    WHITE, [-x / 3.2, 0, x / 3.2, (front + back) / 3.2]);
}

/** 踏跺：每级约 0.15 高、0.32 深，两侧垂带压边，末端落在与地齐平的砚窝石上。 */
function steps(b: Builder, f: HallFrame, x0: number, x1: number) {
  const rise = risers(f.floor);
  const h = f.floor / rise, tread = 0.32, side = 0.28;
  const front = f.half + APRON;
  const run = (rise - 1) * tread;
  const random = seeded(Math.round(x0 * 31 + f.half * 17));
  for (let i = 1; i < rise; i += 1) {
    const y = f.floor - h * i, z = front + (i - 1) * tread;
    const cut = x0 + side + (x1 - x0 - side * 2) * (0.4 + random() * 0.2);
    for (const [l, r] of [[x0 + side, cut], [cut, x1 - side]]) stone(b, l, r, Math.max(-0.08, y - h - 0.02), y, z - 0.03, z + tread, 0.9 + random() * 0.16);
  }
  stone(b, x0 - 0.05, x1 + 0.05, -0.08, 0.018, front + run - 0.02, front + run + 0.36, 0.96);
  const end = front + run + 0.12;
  for (const [l, r] of [[x0, x0 + side], [x1 - side, x1]]) {
    const slope = (z: number) => f.floor * (1 - (z - front) / (end - front)) + 0.018;
    const drop = 0.12;
    b.slab("stone", [[front - 0.002, slope(front)], [front - 0.002, slope(front) - drop], [end - 0.12, 0.018], [end, 0.018]], l, r, grey(0.98));
    b.slab("brick", [[front - 0.01, slope(front) - drop], [front - 0.01, -0.05], [end - 0.14, -0.05], [end - 0.14, 0.018]], l + 0.02, r - 0.02, grey(0.9));
  }
}

/** 彩画枋：前后两面贴彩画，底面刷绿。 */
function paintedBeam(b: Builder, x0: number, x1: number, y0: number, y1: number, z: number, thick: number, row: keyof typeof DECO_ROWS) {
  const [v0, v1] = DECO_ROWS[row];
  const h = thick / 2;
  b.quad("deco", [x0, y0, z + h], [x1, y0, z + h], [x1, y1, z + h], [x0, y1, z + h], WHITE, [0, v0, 1, v1]);
  b.quad("deco", [x1, y0, z - h], [x0, y0, z - h], [x0, y1, z - h], [x1, y1, z - h], WHITE, [0, v0, 1, v1]);
  b.box("paint", x1 - x0, y1 - y0, thick, (x0 + x1) / 2, (y0 + y1) / 2, z, tint(PAINT.green, 0.8), "fblr");
}

/** 一缝檐檩：枋、垫板、檩层层相叠；y 为枋顶（柱头）高。 */
function purlinLine(b: Builder, f: HallFrame, axes: readonly number[], y: number, z: number) {
  const full = f.hall.painted === "full";
  for (let i = 1; i < axes.length; i += 1) {
    const [x0, x1] = [axes[i - 1], axes[i]];
    const gap = f.radius * 0.9;
    paintedBeam(b, x0 + gap, x1 - gap, y - f.beam, y, z, f.radius * 1.5, full ? "fullBeam" : "plainBeam");
    paintedBeam(b, x0 + gap, x1 - gap, y, y + f.pad + 0.02, z, 0.06, "board");
    b.roller("deco", f.purlin, x1 - x0, (x0 + x1) / 2, y + f.pad + f.purlin, z, 14, WHITE, DECO_ROWS[full ? "fullPurlin" : "plainPurlin"]);
  }
}

/** 梁头：坐在柱头上、托着檩条，端面做彩画池子。 */
function beamHead(b: Builder, f: HallFrame, x: number, y: number, z: number) {
  const w = f.radius * 2.1, h = f.pad + f.purlin * 1.1, out = f.radius * 1.9;
  b.box("paint", w, h, out + f.radius, x, y + h / 2, z + (out - f.radius) / 2, tint(PAINT.green, 0.8), "b");
  const face = z + out;
  const inset = (d: number, dz: number, color: Rgb) => b.quad("paint",
    [x - w / 2 + d, y + d, face + dz], [x + w / 2 - d, y + d, face + dz], [x + w / 2 - d, y + h - d, face + dz], [x - w / 2 + d, y + h - d, face + dz], color);
  inset(0.014, 0.0015, tint(PAINT.cream, 0.55));
  inset(0.021, 0.003, tint(PAINT.blue, 1.1));
  if (f.hall.painted === "full") rosette(b, "paint", x, y + h / 2, face + 0.003, h * 0.3, 8, 0.008, JOINERY_PAINT.gilt);
}

/** 廊步：抱头梁与穿插枋把檐柱拉回金柱。 */
function porchTies(b: Builder, f: HallFrame, x: number, porch: number) {
  const [v0, v1] = DECO_ROWS[f.hall.painted === "full" ? "fullBeam" : "plainBeam"];
  const tie = (w: number, y0: number, y1: number) => {
    const [z0, z1] = [f.half - porch, f.half];
    b.quad("deco", [x + w, y0, z1], [x + w, y0, z0], [x + w, y1, z0], [x + w, y1, z1], WHITE, [0, v0, 0.42, v1]);
    b.quad("deco", [x - w, y0, z0], [x - w, y0, z1], [x - w, y1, z1], [x - w, y1, z0], WHITE, [0.42, v0, 0, v1]);
    b.box("paint", w * 2, y1 - y0, porch, x, (y0 + y1) / 2, (z0 + z1) / 2, tint(PAINT.green, 0.8), "fblr");
  };
  tie(f.radius * 0.95, f.top, f.top + f.pad + f.purlin);
  tie(f.radius * 0.6, f.top - f.beam * 1.9, f.top - f.beam);
}

const styleOf = (hall: HallSpec): JoineryStyle => {
  const main = hall.painted === "full";
  const service = hall.depth < 5;
  return {
    pattern: main ? (hall.back === "open" ? "lantern" : "step") : service ? "arrow" : "step",
    transom: main ? "lantern" : "border",
    sash: service ? JOINERY_PAINT.chestnut : JOINERY_PAINT.green,
    gilt: main,
  };
};

/** 前檐或后檐的木构与装修；back 为真时已转到背面，开间左右对调。 */
function facade(b: Builder, f: HallFrame, porch: number, treads: readonly number[], back: boolean) {
  const { hall, axes, half, floor, radius, top } = f;
  const last = axes.length - 1;
  const fronts = back ? [...hall.fronts].reverse() : hall.fronts;
  const at = back ? axes.map((_, i) => -axes[last - i]) : axes;
  const seed = Math.abs(Math.round(hall.x * 3 + hall.z * 5)) * 40 + (back ? 700 : 0);
  const plane = goldPlane(f, porch), rise = porch ? goldRise(f, porch) : 0;
  const inner = porch ? radius * 1.06 : radius;
  const style = styleOf(hall);

  purlinLine(b, f, at, top, half);
  for (const x of at) {
    column(b, x, half, floor, top, radius, { drum: radius * 0.42 });
    beamHead(b, f, x, top, half);
    if (porch) {
      column(b, x, plane, floor, top + rise, inner, { drum: radius * 0.42 });
      porchTies(b, f, x, porch);
    }
  }
  if (porch) purlinLine(b, f, at, top + rise, plane);
  const centre = treads[Math.floor(treads.length / 2)] ?? 0;
  for (let i = 0; i < last; i += 1) {
    const opening = { x0: at[i] + inner * 0.9, x1: at[i + 1] - inner * 0.9, y0: floor, y1: top + rise - f.beam, z: plane + 0.04, seed: seed + i * 40, style };
    if (fronts[i] === "door") doorBay(b, opening, i === centre);
    else windowBay(b, opening, hall.column > 3 ? 0.92 : 0.85);
    if (!porch) continue;
    const clear = opening.x1 - opening.x0;
    const y = top - f.beam;
    for (const [x, dir] of [[at[i] + radius * 0.92, 1], [at[i + 1] - radius * 0.92, -1]] as const) {
      bracket(b, x, y, half, clear * 0.23, f.beam * 0.95, dir, hall.painted === "full");
    }
  }
  for (const bay of treads) {
    const i = back ? last - 1 - bay : bay;
    steps(b, f, at[i], at[i + 1]);
  }
}

/** 博缝下皮：近檐口处渐平，正好落在盘头上。 */
const fasciaFoot = (f: HallFrame, z: number) => {
  const reach = z > 0 ? f.roof.front : f.roof.back;
  const flat = smoothstep(reach - 0.85, reach - 0.25, Math.abs(z));
  const [along, level] = [roofTop(f.roof, z) - 0.05, roofTop(f.roof, reach) - 0.12];
  return along + (level - along) * flat - f.fascia;
};

type Opening = { z0: number; z1: number; top: number };

/** 山墙一侧：砖身随屋面曲线收顶，下碱磨砖，上有拔檐与博缝。 */
function gable(b: Builder, f: HallFrame, s: Side, door: Opening | null) {
  const { face, floor, pier, rear, roof, hall } = f;
  const x = (d: number, e: number): [number, number] => (s > 0 ? [f.w + d, f.w + e] : [-f.w - e, -f.w - d]);
  const zBack = hall.back === "open" ? -pier : 0.004 - rear;
  const under = (z: number) => roofTop(roof, z) - 0.12;
  const wall = (z0: number, z1: number, foot: number) => {
    const n = Math.max(2, Math.ceil((z1 - z0) / 0.5));
    const crest = Array.from({ length: n + 1 }, (_, i): [number, number] => { const z = z1 + ((z0 - z1) * i) / n; return [z, under(z)]; });
    // 屋脊处补一个折点，否则尖顶会被削平。
    if (z0 < -0.05 && z1 > 0.05 && !crest.some(([z]) => Math.abs(z) < 0.01)) crest.splice(crest.findIndex(([z]) => z < 0), 0, [0, under(0)]);
    const [l, r] = x(GABLE_INNER, GABLE);
    b.slab("brick", [[z0, foot], [z1, foot], ...crest], l, r);
  };
  const skirt = floor + hall.column * 0.31;
  const seed = Math.round(hall.x * 11 + hall.z * 3 + s);
  const ledge = 0.014;
  const dado = (z0: number, z1: number) => {
    b.place(s * face, 0, 0, (s * Math.PI) / 2, () => {
      const [u0, u1] = s > 0 ? [-z1, -z0] : [z0, z1];
      dryBrick(b, u0, u1, floor, skirt, ledge, seed, 0.94);
      b.quad("cut", [u0, skirt, ledge], [u1, skirt, ledge], [u1, skirt + 0.012, 0], [u0, skirt + 0.012, 0], grey(0.9));
    });
  };
  if (door) {
    wall(zBack, door.z0, floor); wall(door.z0, door.z1, door.top); wall(door.z1, pier, floor);
    dado(zBack, door.z0); dado(door.z1, pier);
    passage(b, f, s, door);
  } else {
    wall(zBack, pier, floor);
    dado(zBack, pier);
  }
  const foot = (z: number) => fasciaFoot(f, z);
  const [zf, zb] = [roof.front - 0.1, -(roof.back - 0.05)];
  // 两层拔檐逐层外挑，博缝略收，披水砖再挑出压顶。
  roofBand(b, "cut", x(GABLE - 0.02, GABLE + 0.035), [zb + 0.1, zf - 0.13], (z) => foot(z) - 0.108, (z) => foot(z) - 0.056, 0.29, seed + 1, 0.95);
  roofBand(b, "cut", x(GABLE - 0.02, GABLE + 0.07), [zb + 0.05, zf - 0.1], (z) => foot(z) - 0.056, foot, 0.29, seed + 2, 1);
  roofBand(b, "cut", x(GABLE - 0.02, GABLE + 0.045), [zb, zf], foot, (z) => roofTop(roof, z) - 0.05, 0.31, seed + 3, 0.92);
}

/** 廊门筒子：山墙上通往抄手游廊的门洞，木筒子板衬里，砖线脚收边，高差用踏步接平。 */
function passage(b: Builder, f: HallFrame, s: Side, door: Opening) {
  const { floor, face } = f;
  const mid = (door.z0 + door.z1) / 2, width = door.z1 - door.z0;
  b.place(s * face, 0, mid, (s * Math.PI) / 2, () => {
    const paint = tint(JOINERY_PAINT.frame, 0.7);
    for (const q of [-1, 1]) {
      b.box("paint", 0.05, door.top - floor, 0.46, q * (width / 2 - 0.025), (door.top + floor) / 2, -0.21, paint, "u");
      b.box("cut", 0.09, door.top - floor + 0.09, 0.03, q * (width / 2 + 0.045), (door.top + floor + 0.09) / 2, 0.012, grey(1));
    }
    b.box("paint", width - 0.1, 0.05, 0.46, 0, door.top - 0.025, -0.21, paint, "lr");
    b.box("cut", width, 0.09, 0.03, 0, door.top + 0.045, 0.012, grey(1), "lr");
    b.box("cut", width + 0.3, 0.05, 0.075, 0, door.top + 0.115, 0.03, grey(0.94));
  });
}

/** 墀头：角柱石、压面石、砖身，盘头逐层挑出，最上斜嵌雕花戗檐砖。朝 +z 绘制。 */
function pierHead(b: Builder, f: HallFrame, s: Side) {
  const { floor, hall, pier, roof, w } = f;
  const [x0, x1] = s > 0 ? [w + GABLE_INNER, w + GABLE] : [-w - GABLE, -w - GABLE_INNER];
  const mid = (x0 + x1) / 2, width = x1 - x0;
  const skirt = floor + hall.column * 0.31;
  stone(b, x0 - 0.022, x1 + 0.022, floor, skirt - 0.11, pier - 0.2, pier + 0.018, 0.97);
  stone(b, x0 - 0.024, x1 + 0.024, skirt - 0.11, skirt + 0.014, pier - 0.55, pier + 0.02, 1.02);

  const tip = roof.front;
  const crown = roofTop(roof, tip) - 0.1;
  const lean = 0.11;
  const tile = f.fascia + 0.02;
  const foot = crown - tile;
  const total = tip - 0.1 - lean - pier;
  // 荷叶墩、半混、炉口、枭、两层盘头：[层高, 挑出比例, 是否圆角]
  const courses = [[0.05, 0.12, 0], [0.055, 0.34, 1], [0.032, 0.4, 0], [0.055, 0.68, -1], [0.052, 0.88, 0], [0.056, 1, 0]] as const;
  let y = foot - courses.reduce((sum, [h]) => sum + h, 0);
  // 盘头以下的砖身在 gable 里；这里只砌挑出部分。
  let previous = 0;
  courses.forEach(([h, k, curve], i) => {
    const [a, c] = [pier + previous * total, pier + k * total];
    const outer: [number, number][] = curve === 0 ? [[c, y], [c, y + h]]
      : Array.from({ length: 6 }, (_, j) => {
        const t = j / 5;
        return [a + (c - a) * (curve > 0 ? Math.sin((t * Math.PI) / 2) : 1 - Math.cos((t * Math.PI) / 2)), y + h * t];
      });
    const flare = i === 4 ? 0.035 : i === 5 ? 0.07 : 0;
    b.slab("cut", [[pier - 0.06, y], ...outer, [pier - 0.06, y + h]], s > 0 ? x0 : x0 - flare, s > 0 ? x1 + flare : x1, grey(0.9 + 0.05 * (i % 3)));
    y += h;
    previous = k;
  });
  b.slab("cut", [[pier - 0.06, foot], [tip - 0.1 - lean, foot], [tip - 0.1, crown], [pier - 0.06, crown + 0.05]], x0, x1, grey(0.94));
  carvedTile(b, mid, foot, tip - 0.1 - lean, width, tile, lean);
}

/** 戗檐砖雕：回纹边框，当心一朵团花，四角卷草。 */
function carvedTile(b: Builder, x: number, y: number, z: number, w: number, h: number, lean: number) {
  const angle = Math.atan2(lean, h), length = Math.hypot(lean, h);
  b.place(x, y, z, 0, () => {
    b.within(tilt(angle), () => {
      const [hw, m] = [w / 2 - 0.028, length / 2];
      const hh = m - 0.028;
      ribbon(b, "cut", [[-hw, m - hh], [hw, m - hh], [hw, m + hh], [-hw, m + hh], [-hw, m - hh]], 0.001, 0.022, 0.012, grey(1.04));
      const r = Math.min(hw, hh);
      rosette(b, "cut", 0, m, 0.001, r * 0.5, 8, 0.022, grey(1.08));
      rosette(b, "cut", 0, m, 0.012, r * 0.26, 6, 0.018, grey(1.02));
      for (const p of [-1, 1]) for (const q of [-1, 1]) ribbon(b, "cut", spiral(p * hw * 0.6, m + q * hh * 0.62, r * 0.27, 1.4, p * q), 0.001, r * 0.11, 0.014, grey(1.05));
    });
  });
}

/** 绕 x 轴前倾。 */
const tilt = (angle: number) => new THREE.Matrix4().makeRotationX(angle);

/** 后檐墙：下碱、砖身与封护檐；临街一面每间开一个小高窗。已转到朝 +z。 */
function rearWall(b: Builder, f: HallFrame) {
  const { face, floor, hall, rear, roof } = f;
  const seed = Math.round(hall.x * 5 + hall.z * 9);
  const skirt = floor + hall.column * 0.31;
  const lip = roofTop(roof, roof.back) - 0.014;
  const cornice = 0.4;
  const crown = lip - cornice;
  const ledge = 0.014;
  dryBrick(b, -face, face, floor, skirt, rear + ledge, seed, 0.94);
  b.quad("cut", [-face, skirt, rear + ledge], [face, skirt, rear + ledge], [face, skirt + 0.012, rear], [-face, skirt + 0.012, rear], grey(0.9));
  for (const s of [-1, 1]) {
    const at = s * (face - 0.12);
    stone(b, at - 0.142, at + 0.142, floor, skirt - 0.1, rear - 0.1, rear + 0.022, 0.97);
    stone(b, at - 0.144 - (s > 0 ? 0.2 : 0), at + 0.144 + (s < 0 ? 0.2 : 0), skirt - 0.1, skirt + 0.014, rear - 0.1, rear + 0.024, 1.02);
  }
  const holes = hall.back === "street" ? f.axes.slice(1).map((x, i) => -(x + f.axes[i]) / 2).reverse() : [];
  const window = { w: 0.92, h: 0.62, y: floor + hall.column * 0.66 };
  let from = -face;
  const panel = (x0: number, x1: number, y0: number, y1: number) => b.box("brick", x1 - x0, y1 - y0, 0.42, (x0 + x1) / 2, (y0 + y1) / 2, rear - 0.21, WHITE, "blrtu");
  for (const x of holes) {
    panel(from, x - window.w / 2, skirt, crown);
    panel(x - window.w / 2, x + window.w / 2, skirt, window.y);
    panel(x - window.w / 2, x + window.w / 2, window.y + window.h, crown);
    from = x + window.w / 2;
    highWindow(b, x, window.y, window.w, window.h, rear, seed + Math.round(x * 10));
  }
  panel(from, face, skirt, crown);
  f.axes.forEach((x, i) => {
    vent(b, x, crown - 0.32, rear);
    // 墙角已有角柱石，下面的透风让开。
    if (i > 0 && i < f.axes.length - 1) vent(b, x, floor + 0.1, rear + ledge);
  });
  sealedCornice(b, -face, face, crown, lip, rear, roof.back, seed);
}

/** 透风：墙内木柱上下各留一块镂空砖，让柱身透气防潮。 */
function vent(b: Builder, x: number, y: number, z: number) {
  const [w, h] = [0.13, 0.2];
  b.box("cut", w, h, 0.012, x, y + h / 2, z + 0.002, grey(1.02), "b");
  for (const [dx, dy, r] of [[0, 0.05, 0.02], [-0.03, 0.1, 0.018], [0.03, 0.1, 0.018], [0, 0.15, 0.02]] as const) {
    b.quad("cut", [x + dx - r, y + dy, z + 0.009], [x + dx, y + dy - r, z + 0.009], [x + dx + r, y + dy, z + 0.009], [x + dx, y + dy + r, z + 0.009], grey(0.04));
  }
}

/** 高窗：砖套线脚、石窗台，内为直棂。 */
function highWindow(b: Builder, x: number, y: number, w: number, h: number, z: number, seed: number) {
  const reveal = 0.16;
  const [l, r, t] = [x - w / 2, x + w / 2, y + h];
  b.quad("cut", [l, y, z], [r, y, z], [r, y, z - reveal], [l, y, z - reveal], grey(0.9));
  b.quad("cut", [l, t, z - reveal], [r, t, z - reveal], [r, t, z], [l, t, z], grey(0.8));
  b.quad("cut", [l, y, z], [l, y, z - reveal], [l, t, z - reveal], [l, t, z], grey(0.9));
  b.quad("cut", [r, y, z - reveal], [r, y, z], [r, t, z], [r, t, z - reveal], grey(0.9));
  for (const [border, out, tone] of [[0.085, 0.018, 0.98], [0.035, 0.034, 1.06]] as const) {
    for (const s of [-1, 1]) b.box("cut", border, h, out + 0.02, x + s * (w / 2 + border / 2), y + h / 2, z + out / 2 - 0.01, grey(tone), "btu");
    b.box("cut", w + border * 2, border, out + 0.02, x, t + border / 2, z + out / 2 - 0.01, grey(tone), "b");
  }
  stone(b, l - 0.12, r + 0.12, y - 0.075, y, z - 0.1, z + 0.055, 1);
  const frame = 0.05;
  for (const s of [-1, 1]) {
    b.box("paint", frame, h, 0.06, x + s * (w / 2 - frame / 2), y + h / 2, z - reveal + 0.03, JOINERY_PAINT.frame, "btu");
    b.box("paint", w - frame * 2, frame, 0.06, x, y + h / 2 + s * (h / 2 - frame / 2), z - reveal + 0.029, JOINERY_PAINT.frame, "blr");
  }
  lattice(b, "step", w - frame * 2, h - frame * 2, x, y + h / 2, z - reveal + 0.045, { color: JOINERY_PAINT.green, seed: Math.abs(seed) });
}

/** 封护檐：直檐、半混、菱角、枭、盖板逐层挑出，托住檐口瓦。 */
function sealedCornice(b: Builder, x0: number, x1: number, y0: number, y1: number, wall: number, reach: number, seed: number) {
  const out = reach - 0.06 - wall;
  const h = y1 - y0;
  const random = seeded(seed + 99);
  const back = wall - 0.1;
  coursePieces(x0, x1, seed + 98, (l, r, color) => {
    const course = (from: number, to: number, line: readonly (readonly [number, number])[]) =>
      b.slab("cut", [[back, y0 + h * from], ...line.map(([k, t]): [number, number] => [wall + out * k, y0 + h * t]), [back, y0 + h * to]], l, r, color);
    course(0, 0.13, [[0.14, 0], [0.14, 0.13]]);
    course(0.13, 0.28, [[0.14, 0.13], [0.24, 0.15], [0.3, 0.19], [0.33, 0.24], [0.33, 0.28]]);
    course(0.44, 0.58, [[0.6, 0.44], [0.6, 0.58]]);
    course(0.58, 0.82, [[0.6, 0.58], [0.63, 0.66], [0.72, 0.74], [0.88, 0.8], [0.88, 0.82]]);
    course(0.82, 1, [[1, 0.82], [1, 1]]);
  });
  // 菱角檐：砖角朝外斜砌，一排三角形阴影。
  b.box("cut", x1 - x0, h * 0.16, 0.1, (x0 + x1) / 2, y0 + h * 0.36, wall + out * 0.3 - 0.05, grey(0.5), "blrtu");
  const teeth = Math.round((x1 - x0) / 0.125);
  const [ty0, ty1, tz0, tz1] = [y0 + h * 0.28, y0 + h * 0.44, wall + out * 0.3, wall + out * 0.55];
  for (let i = 0; i < teeth; i += 1) {
    const l = x0 + ((x1 - x0) * i) / teeth, r = x0 + ((x1 - x0) * (i + 1)) / teeth, m = (l + r) / 2;
    const color = grey(0.92 + random() * 0.14);
    b.quad("cut", [l, ty0, tz0], [m, ty0, tz1], [m, ty1, tz1], [l, ty1, tz0], color);
    b.quad("cut", [m, ty0, tz1], [r, ty0, tz0], [r, ty1, tz0], [m, ty1, tz1], color);
  }
}

export function buildHall(b: Builder, hall: HallSpec) {
  const f = hallFrame(hall);
  const { half, radius, roof, w } = f;
  b.place(hall.x, 0, hall.z, hall.yaw, () => {
    plinth(b, f);
    facade(b, f, hall.porch, hall.steps, false);
    tileRoof(b, roof);
    // 椽子只排到山墙内皮，望板与连檐再往外伸，盖住墀头。
    const soffit = (side: Side, porch: number) => rafters(b, roof, side, roof.front, half - porch - radius, -w, w, tint(PAINT.green, 0.85), GABLE);
    soffit(1, hall.porch);
    for (const s of [-1, 1] as const) {
      const mid = half - hall.porch / 2;
      gable(b, f, s, gableDoor(hall, s) ? { z0: mid - 0.46, z1: mid + 0.46, top: f.floor + 2.05 } : null);
      pierHead(b, f, s);
    }
    b.place(0, 0, 0, Math.PI, () => {
      if (hall.back !== "open") {
        rearWall(b, f);
        return;
      }
      facade(b, f, 0, hall.backSteps ?? [], true);
      for (const s of [-1, 1] as const) pierHead(b, f, s);
    });
    if (hall.back === "open") soffit(-1, 0);
  });
}
