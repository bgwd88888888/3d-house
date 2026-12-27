/**
 * 抄手游廊：两折的四檩卷棚廊，把垂花门、厢房与正厅连成一圈。
 *
 * 每段用局部坐标搭建：x 沿廊身，+z 总是转角外侧，-z 是内侧；转角处的方间归前一段，
 * 屋面、椽望在 45° 线上与后一段对接。
 */
import * as THREE from "three";
import { PAINT, type Builder, type Point3, type Rgb } from "@/lib/courtyard/builder";
import { DECO_ROWS } from "@/lib/courtyard/decoration";
import { GABLE, GALLERIES, GALLERY, HALLS, hallWidth, type GalleryRun } from "@/lib/courtyard/layout";
import { JOINERY_PAINT, tint } from "@/lib/courtyard/joinery";
import { RAFTER_DEPTH, rafters, roofTop, tileRoof, type RoofSpec } from "@/lib/courtyard/roof";

const HALF = GALLERY.width / 2;
const FLOOR = GALLERY.base;
const COLUMN = 0.14;
const COLUMN_TOP = FLOOR + GALLERY.column;
/** 台基边缘到中线 */
const PLINTH = HALF + 0.27;
const EAVE = HALF + 0.55;
/** 贴墙一侧的后坡越过墙顶，把雨水排到墙外。 */
const WALL_EAVE = 1.4;
const WALL_FACE = 0.75;
const PURLIN = 0.08;
/** 卷棚的双脊檩到中线的距离 */
const RIDGE_PURLIN = 0.17;
const PLATE = COLUMN_TOP + 0.08 + PURLIN * 2 + RAFTER_DEPTH;
const ridgePurlinY = (spec: RoofSpec) => roofTop(spec, RIDGE_PURLIN) - RAFTER_DEPTH - 0.06;
const BEAM = { height: 0.2, width: 0.1 } as const;
const STONE: Rgb = [0.94, 0.94, 0.92];
const { green: GREEN, frame: RED } = JOINERY_PAINT;
const LATTICE = tint(PAINT.green, 0.95);
const HANGING = 0.36;
const SEAT = FLOOR + 0.48;
/** 自由端首根柱距端头的距离 */
const END_COLUMN = 0.1;

type Corner = "start" | "end";
type Leg = {
  x: number;
  z: number;
  yaw: number;
  length: number;
  corner: Corner;
  walled: boolean;
  /** 短腿正对东西角门，两侧都不设坐凳，从院里可以直穿过去 */
  through: boolean;
  spec: RoofSpec;
  /** 相接的另一段贴墙：转角方间要一直铺到墙根 */
  meetsWall: boolean;
  /** 自由端所接房屋的台基高 */
  landing: number;
};
type Side = 1 | -1;

/** 自由端贴着哪座房的山墙，就按那座房的台基收踏步；接垂花门时台基只差一步。 */
function landingHeight([x, z]: readonly [number, number]): number {
  for (const hall of HALLS) {
    const along = Math.abs(Math.sin(hall.yaw)) > 0.5;
    const halfW = hallWidth(hall) / 2 + GABLE + 0.2;
    const [hx, hz] = along ? [hall.depth / 2, halfW] : [halfW, hall.depth / 2];
    if (Math.abs(x - hall.x) < hx && Math.abs(z - hall.z) < hz) return hall.base;
  }
  return FLOOR + 0.15;
}

function roofSpec(length: number, corner: Corner, outer: number): RoofSpec {
  // 内侧天沟处多伸一掌，压在相邻坡面之下，锯齿形瓦端不会漏缝。
  const lap = 0.1;
  const past = (x: number) => (corner === "start" ? -x : x - length);
  return {
    x0: corner === "start" ? -outer : -0.03,
    x1: corner === "end" ? length + outer : length + 0.03,
    front: outer, back: EAVE, half: HALF, plateY: PLATE, style: "tong", ridge: "round",
    clip: (x, side) => (side > 0 ? [Math.max(0, past(x)), outer] : [0, Math.min(EAVE, lap - past(x))]),
  };
}

function legsOf(run: GalleryRun): Leg[] {
  let points = [...run.points];
  const [a, b, c] = points;
  // 统一走向，使转角外侧恒为局部 +z。
  if ((b[0] - a[0]) * (c[1] - b[1]) - (b[1] - a[1]) * (c[0] - b[0]) > 0) points = points.reverse();
  const outer = run.walled ? WALL_EAVE : EAVE;
  return [0, 1].map((i) => {
    const [from, to] = [points[i], points[i + 1]];
    const [dx, dz] = [to[0] - from[0], to[1] - from[1]];
    const length = Math.hypot(dx, dz);
    const corner: Corner = i === 0 ? "end" : "start";
    const alongX = Math.abs(dx) > Math.abs(dz);
    return {
      x: from[0], z: from[1], yaw: Math.atan2(-dz, dx), length, corner,
      walled: run.walled !== undefined && alongX,
      through: !run.walled && !alongX,
      meetsWall: run.walled !== undefined && !alongX,
      spec: roofSpec(length, corner, outer),
      landing: landingHeight(corner === "end" ? from : to),
    };
  });
}

/** 柱缝位置：自由端到转角方间边线，等分成 2.4 米上下的开间。 */
function stations(leg: Leg): number[] {
  const x0 = leg.corner === "start" ? HALF : END_COLUMN;
  const x1 = leg.length - (leg.corner === "end" ? HALF : END_COLUMN);
  const count = Math.max(1, Math.round((x1 - x0) / 2.45));
  return Array.from({ length: count + 1 }, (_, i) => x0 + ((x1 - x0) * i) / count);
}

/** 贴墙长廊各间中心的世界坐标 x，自垂花门向外排；墙上的什锦窗与挂画据此对位。 */
export function walledBayCenters(run: GalleryRun): number[] {
  const leg = legsOf(run).find((item) => item.walled);
  if (!leg) return [];
  const xs = stations(leg);
  return xs.slice(1).map((x, i) => leg.x + Math.cos(leg.yaw) * (x + xs[i]) * 0.5).sort((p, q) => Math.abs(p) - Math.abs(q));
}

/** 贴墙廊后坡在离脊 offset 米处的瓦面高度；看面墙的墙顶藏在这条曲线之下。 */
export const walledRoofTop = (offset: number) =>
  roofTop({ front: WALL_EAVE, half: HALF, plateY: PLATE, ridge: "round" }, offset);
export const WALLED_ROOF = { eave: WALL_EAVE, wallFace: WALL_FACE } as const;
/** 贴墙长廊里墙面的世界坐标 z，挂画贴着它。 */
export const GALLERY_WALL_Z = GALLERIES.find((run) => run.walled)!.points[0][1] + WALL_FACE;

type Span = { x0: number; x1: number; open: boolean; accent: boolean };

/** 一侧的各间，外侧含转角方间；open 为下院的出口，不设坐凳。 */
function spans(leg: Leg, side: Side, xs: readonly number[]): Span[] {
  const middle = Math.floor((xs.length - 1) / 2);
  const list = xs.slice(1).map((x1, i): Span => {
    const accent = leg.walled && i === middle;
    return { x0: xs[i], x1, open: leg.through || (accent && side < 0), accent };
  });
  if (side > 0) {
    const at = leg.corner === "end" ? leg.length : 0;
    list.push({ x0: at - HALF, x1: at + HALF, open: false, accent: false });
  }
  return list;
}

/** 梅花柱：方柱四角起凹线，下垫方鼓镜。 */
function column(b: Builder, x: number, z: number) {
  const r = COLUMN / 2, n = r - 0.016, m = r - 0.007;
  const quarter: [number, number][] = [[r, n], [m, m], [n, r]];
  const outline = [0, 1, 2, 3].flatMap((turn) => quarter.map(([px, pz]): [number, number] => {
    const [c, s] = [[1, 0], [0, 1], [-1, 0], [0, -1]][turn];
    return [px * c - pz * s, px * s + pz * c];
  }));
  b.box("stone", 0.27, 0.035, 0.27, x, FLOOR + 0.0175, z, STONE, "u");
  b.box("stone", 0.21, 0.035, 0.21, x, FLOOR + 0.0525, z, STONE, "u");
  outline.forEach(([px, pz], i) => {
    const [qx, qz] = outline[(i + 1) % outline.length];
    b.quad("paint", [x + qx, FLOOR + 0.07, z + qz], [x + px, FLOOR + 0.07, z + pz], [x + px, COLUMN_TOP, z + pz], [x + qx, COLUMN_TOP, z + qz], GREEN);
  });
}

/** 步步锦棂条：边框之内再套一圈，长短棂条错位相接。 */
function lattice(b: Builder, x0: number, x1: number, y0: number, y1: number, z: number) {
  const rail = 0.042, bar = 0.018, inset = 0.075;
  const row = (xa: number, xb: number, y: number, size = bar, depth = 0.026, color: Rgb = LATTICE) =>
    b.box("paint", xb - xa, size, depth, (xa + xb) / 2, y, z, color, "lr");
  const post = (x: number, ya: number, yb: number, size = bar, depth = 0.026, color: Rgb = LATTICE) =>
    b.box("paint", size, yb - ya, depth, x, (ya + yb) / 2, z, color, "tu");
  row(x0, x1, y0 + rail / 2, rail, 0.05, RED);
  row(x0, x1, y1 - rail / 2, rail, 0.05, RED);
  post(x0 + rail / 2, y0 + rail, y1 - rail, rail, 0.05, RED);
  post(x1 - rail / 2, y0 + rail, y1 - rail, rail, 0.05, RED);
  const [l, r, d, u] = [x0 + rail, x1 - rail, y0 + rail, y1 - rail];
  const [li, ri, di, ui] = [l + inset, r - inset, d + inset, u - inset];
  row(li, ri, di);
  row(li, ri, ui);
  post(li, d, u);
  post(ri, d, u);
  const cells = Math.max(2, Math.round((ri - li) / 0.42));
  const step = (ri - li) / cells;
  for (let i = 0; i < cells; i += 1) {
    const x = li + (i + 0.5) * step;
    post(x, d, di);
    post(x, ui, u);
    if (i) post(li + i * step, di, ui);
    if (i % 2 === 0) row(li + i * step, li + (i + 1) * step, (di + ui) / 2);
  }
  row(l, li, (d + u) / 2);
  row(ri, r, (d + u) / 2);
}

/** 花牙子：楣子与柱相交处的卷草木雕。 */
function bracket(b: Builder, x: number, y: number, z: number, facing: Side) {
  const shape = new THREE.Shape();
  shape.moveTo(0, 0);
  shape.lineTo(0, -0.17);
  shape.lineTo(0.022, -0.17);
  shape.quadraticCurveTo(0.03, -0.11, 0.07, -0.108);
  shape.quadraticCurveTo(0.115, -0.115, 0.1, -0.075);
  shape.quadraticCurveTo(0.16, -0.085, 0.19, -0.05);
  shape.quadraticCurveTo(0.25, -0.06, 0.31, -0.02);
  shape.lineTo(0.31, 0);
  shape.closePath();
  const eye = (cx: number, cy: number, rx: number, ry: number, tilt: number) => {
    const hole = new THREE.Path();
    hole.absellipse(cx, cy, rx, ry, 0, Math.PI * 2, true, tilt);
    shape.holes.push(hole);
  };
  eye(0.05, -0.062, 0.024, 0.032, 0.5);
  eye(0.128, -0.034, 0.034, 0.018, 0.1);
  const carved = new THREE.ExtrudeGeometry(shape, { depth: 0.022, bevelEnabled: false, curveSegments: 3 });
  carved.translate(0, 0, -0.011);
  b.place(x, y, z, facing > 0 ? 0 : Math.PI, () => b.geometry("paint", carved, LATTICE));
}

/** 檐枋、垫板、檐檩与楣子、坐凳；wallSide 贴墙，省去楣子与坐凳。 */
function bay(b: Builder, span: Span, z: number, side: Side, wallSide: boolean) {
  const { x0, x1 } = span;
  const inner0 = x0 + COLUMN / 2, inner1 = x1 - COLUMN / 2;
  const mid = (x0 + x1) / 2, width = inner1 - inner0;
  const y = COLUMN_TOP - BEAM.height / 2;
  const [v0, v1] = DECO_ROWS[span.accent ? "fullBeam" : "plainBeam"];
  const [bottom, top, w] = [y - BEAM.height / 2, y + BEAM.height / 2, BEAM.width / 2];
  b.quad("deco", [inner0, bottom, z + w], [inner1, bottom, z + w], [inner1, top, z + w], [inner0, top, z + w], undefined, [0, v0, 1, v1]);
  b.quad("deco", [inner1, bottom, z - w], [inner0, bottom, z - w], [inner0, top, z - w], [inner1, top, z - w], undefined, [0, v0, 1, v1]);
  b.box("paint", width, 0.004, BEAM.width, mid, bottom + 0.002, z, GREEN, "fblrt");
  b.box("paint", x1 - x0, 0.08, 0.05, mid, COLUMN_TOP + 0.04, z, PAINT.darkRed, "lrtu");
  b.roller("deco", PURLIN, x1 - x0, mid, COLUMN_TOP + 0.08 + PURLIN, z, 14, undefined, DECO_ROWS.plainPurlin);
  if (wallSide) return;
  lattice(b, inner0, inner1, bottom - HANGING, bottom, z);
  if (width > 1.4) {
    bracket(b, inner0, bottom - HANGING, z, 1);
    bracket(b, inner1, bottom - HANGING, z, -1);
  }
  if (span.open) return;
  b.box("paint", width, 0.05, 0.3, mid, SEAT - 0.025, z, PAINT.darkRed, "lr");
  b.box("paint", width, 0.03, 0.24, mid, SEAT - 0.065, z, GREEN, "lrt");
  lattice(b, inner0, inner1, FLOOR + 0.05, SEAT - 0.08, z + side * 0.02);
}

/** 四架梁、瓜柱与月梁；梁头挑出檐檩之外。 */
function frame(b: Builder, x: number, spec: RoofSpec) {
  const y = COLUMN_TOP + 0.1;
  b.box("paint", 0.15, 0.2, GALLERY.width + 0.36, x, y, 0, GREEN);
  for (const side of [-1, 1]) {
    b.box("paint", 0.09, 0.2, 0.1, x, y + 0.2, side * RIDGE_PURLIN, GREEN, "tu");
    // 梁头彩画只点一方青绿。
    b.box("paint", 0.11, 0.15, 0.004, x, y, side * (HALF + 0.182), PAINT.blue, "lrtu");
  }
  const top = ridgePurlinY(spec) - 0.06;
  b.box("paint", 0.12, top - y - 0.26, RIDGE_PURLIN * 2 + 0.22, x, (top + y + 0.26) / 2, 0, GREEN);
}

/** 任意方向的细圆木。 */
function roundRod(b: Builder, from: Point3, to: Point3, radius: number) {
  const dir = new THREE.Vector3(to[0] - from[0], to[1] - from[1], to[2] - from[2]);
  const length = dir.length();
  dir.normalize();
  const up = new THREE.Vector3(1, 0, 0);
  const out = new THREE.Vector3().crossVectors(dir, up);
  b.within(new THREE.Matrix4().makeBasis(dir, up, out).setPosition(...from), () => b.roller("paint", radius, length, length / 2, 0, 0, 8, PAINT.red));
}

type Range = (x: number) => readonly [number, number];

/** 需要斜切或止于墙面的椽望：逐档按 range 给出的离脊范围收短；eave 为真时带飞椽与连檐。 */
function cutRafters(b: Builder, spec: RoofSpec, side: Side, x0: number, x1: number, range: Range, eave: boolean) {
  const under = (a: number) => roofTop(spec, a) - 0.15;
  const count = Math.max(1, Math.round((x1 - x0) / 0.225));
  const rows = 5;
  for (let i = 0; i < count; i += 1) {
    const [xl, xr] = [x0 + ((x1 - x0) * i) / count, x0 + ((x1 - x0) * (i + 1)) / count];
    const at = (x: number, t: number) => {
      const [near, far] = range(x);
      const a = near + (far - near) * t;
      return [x, under(a), side * a] as const;
    };
    for (let s = 0; s < rows; s += 1) {
      const [p, q, m, n] = [at(xl, s / rows), at(xr, s / rows), at(xr, (s + 1) / rows), at(xl, (s + 1) / rows)];
      if (side > 0) b.quad("paint", p, q, m, n, PAINT.darkRed);
      else b.quad("paint", q, p, n, m, PAINT.darkRed);
    }
    const x = (xl + xr) / 2;
    const [near, far] = range(x);
    const elbow = eave ? Math.min(far, HALF + (far - HALF) * 0.62) : far;
    const mid = Math.max(near, elbow * 0.5);
    for (const [a, c] of [[near, mid], [mid, elbow]] as const) {
      if (c - a > 0.03) roundRod(b, [x, under(a) - 0.055, side * a], [x, under(c) - 0.055, side * c], 0.04);
    }
    const root = Math.max(near, elbow - 0.02), tip = far - 0.035;
    if (eave && tip > root) b.beam("paint", [x, roofTop(spec, root) - 0.131, side * root], [x, roofTop(spec, tip) - 0.131, side * tip], 0.066, 0.066, PAINT.green, PAINT.gold);
  }
}

/** 扣脊筒瓦：沿 from→to 覆在脊上的一趟半圆瓦。 */
export function ridgeTube(b: Builder, from: Point3, to: Point3, radius: number) {
  const dir = new THREE.Vector3(to[0] - from[0], to[1] - from[1], to[2] - from[2]);
  const length = dir.length();
  dir.normalize();
  const side = new THREE.Vector3().crossVectors(new THREE.Vector3(0, 1, 0), dir).normalize();
  const up = new THREE.Vector3().crossVectors(dir, side);
  b.within(new THREE.Matrix4().makeBasis(side, up, dir).setPosition(...from), () => {
    const ids = Array.from({ length: 7 }, (_, i) => {
      const a = Math.PI * (1 - i / 6);
      const [c, h] = [Math.cos(a), Math.sin(a)];
      return [0, length].map((z) => b.vertex("tile", c * radius, h * radius, z, c, h, 0, 1900.05 + (0.4 * i) / 6, z + 2, [0.95, 0.95, 0.95]));
    });
    for (let i = 1; i < ids.length; i += 1) {
      b.triangle("tile", ids[i - 1][0], ids[i][1], ids[i][0]);
      b.triangle("tile", ids[i - 1][0], ids[i - 1][1], ids[i][1]);
    }
    // 两端封口，从檐下仰看时不会透空。
    for (const [z, facing] of [[0, -1], [length, 1]] as const) {
      const rim = Array.from({ length: 7 }, (_, i) => {
        const a = (Math.PI * (facing > 0 ? i : 6 - i)) / 6;
        return b.vertex("tile", Math.cos(a) * radius, Math.sin(a) * radius, z, 0, 0, facing, 1900.25, 2, [0.9, 0.9, 0.9]);
      });
      for (let i = 2; i < rim.length; i += 1) b.triangle("tile", rim[0], rim[i - 1], rim[i]);
    }
  });
}

/** 整段椽望：直段用通用椽子，转角三角区按 45° 线裁开。 */
function soffit(b: Builder, leg: Leg) {
  const { spec, length } = leg;
  const atStart = leg.corner === "start";
  const corner = atStart ? 0 : length;
  const past = (x: number) => (atStart ? -x : x - length);
  const outerTo = leg.walled ? WALL_FACE + 0.02 : spec.front;
  const [ox0, ox1] = atStart ? [0, spec.x1] : [spec.x0, length];
  if (leg.walled) cutRafters(b, spec, 1, ox0, ox1, () => [0, outerTo], false);
  else rafters(b, spec, 1, spec.front, 0, ox0, ox1);
  // 转角伸到墙外的一角由砖檐承托，椽子止于墙面。
  const past1 = leg.meetsWall ? WALL_FACE + 0.02 : outerTo;
  const [hx0, hx1] = atStart ? [-past1, 0] : [length, length + past1];
  cutRafters(b, spec, 1, hx0, hx1, (x) => [past(x), outerTo], !leg.walled);
  if (!leg.walled) b.box("paint", hx1 - hx0, 0.1, 0.07, (hx0 + hx1) / 2, roofTop(spec, spec.front) - 0.075, spec.front - 0.05, RED);
  const [ix0, ix1] = atStart ? [EAVE, spec.x1] : [spec.x0, length - EAVE];
  rafters(b, spec, -1, EAVE, 0, ix0, ix1);
  const [vx0, vx1] = atStart ? [corner, EAVE] : [length - EAVE, corner];
  cutRafters(b, spec, -1, vx0, vx1, (x) => [0, -past(x)], false);
}

/** 转角的角梁、天沟梁与戗脊，沿 45° 线随屋面起伏。 */
function mitre(b: Builder, leg: Leg) {
  const { spec, length } = leg;
  const along = (side: Side, reach: number, drop: number, w: number, h: number, part: "paint" | "cut", color?: Rgb, first = 0) => {
    const steps = 6;
    const at = (i: number) => {
      const a = (reach * i) / steps;
      return [length + side * a, roofTop(spec, a) + drop, side * a] as const;
    };
    for (let i = first; i < steps; i += 1) b.beam(part, at(i), at(i + 1), w, h, color);
  };
  const outer = leg.walled || leg.meetsWall ? WALL_FACE : spec.front - 0.06;
  along(1, outer, -0.24, 0.11, 0.17, "paint", GREEN);
  along(-1, EAVE - 0.16, -0.24, 0.11, 0.17, "paint", GREEN);
  // 戗脊自圆脊之下探出，头一段只有瓦没有砖胎。
  along(1, spec.front - 0.04, 0.06, 0.15, 0.1, "cut", undefined, 1);
  const steps = 6, reach = spec.front;
  const crest = (i: number): Point3 => {
    const a = (reach * i) / steps;
    return [length + a, roofTop(spec, a) + (i ? 0.095 : 0.02) + (i === steps ? 0.035 : 0), a];
  };
  for (let i = 0; i < steps; i += 1) ridgeTube(b, crest(i), crest(i + 1), 0.072);
}

/** 台基：阶条石收边、下砌砖，廊心墁方砖。转角方间归前一段，后一段从方间边缘接起。 */
function plinth(b: Builder, leg: Leg) {
  const edge = 0.32, inner = PLINTH - edge, wall = WALL_FACE + 0.02;
  const { length } = leg;
  const isFirst = leg.corner === "end";
  // 自转角量起的位置换成局部 x；负值越过转角。
  const at = (offset: number) => (isFirst ? length - offset : offset);
  const free = isFirst ? -0.05 : length + 0.05;
  const [px0, px1] = ordered(free, at(isFirst ? -(leg.meetsWall ? wall : inner) : inner));
  const outer = leg.walled ? wall : inner;
  b.quad("square", [px0, FLOOR, outer], [px1, FLOOR, outer], [px1, FLOOR, -inner], [px0, FLOOR, -inner], undefined,
    [px0 / 3.2, (0.2 - outer) / 3.2, px1 / 3.2, (0.2 + inner) / 3.2]);
  const curb = (from: number, side: Side) => {
    const [x0, x1] = ordered(free, from);
    const count = Math.max(1, Math.round((x1 - x0) / 1.25));
    const w = (x1 - x0) / count;
    for (let i = 0; i < count; i += 1) {
      const tone = 0.88 + ((i * 7 + side * 2 + 5) % 5) * 0.03;
      b.box("stone", w - 0.004, 0.13, edge, x0 + (i + 0.5) * w, FLOOR - 0.065, side * (PLINTH - edge / 2), [tone, tone, tone * 0.985]);
    }
    b.box("brick", x1 - x0, FLOOR - 0.13, 0.1, (x0 + x1) / 2, (FLOOR - 0.13) / 2, side * (PLINTH - 0.07), undefined, "tu");
  };
  if (!leg.walled) curb(at(isFirst ? -(leg.meetsWall ? wall : PLINTH) : -(leg.meetsWall ? wall : inner)), 1);
  curb(at(isFirst ? inner : PLINTH), -1);
}

const ordered = (p: number, q: number): [number, number] => (p < q ? [p, q] : [q, p]);

/** 出口处的如意踏跺，以及廊端升到屋内台基的踏步。 */
function steps(b: Builder, leg: Leg, xs: readonly number[]) {
  for (const side of [1, -1] as const) {
    for (const span of spans(leg, side, xs)) {
      if (!span.open) continue;
      b.box("stone", 1.5, FLOOR / 2, 0.36, (span.x0 + span.x1) / 2, FLOOR / 4, side * (PLINTH + 0.16), STONE, "u");
    }
  }
  const risers = Math.ceil((leg.landing - FLOOR) / 0.15 - 0.01);
  for (let i = 1; i < risers; i += 1) {
    const deep = 0.3 * (risers - i);
    const x = leg.corner === "end" ? deep / 2 - 0.05 : leg.length + 0.05 - deep / 2;
    b.box("stone", deep, 0.15, GALLERY.width - COLUMN - 0.02, x, FLOOR + (i - 0.5) * 0.15, 0, STONE, "u");
  }
}

/** 瓦下的灰背：瓦缝之间看见的是灰泥，而不是椽子或天光。 */
function bedding(b: Builder, leg: Leg) {
  const { spec, length } = leg;
  const isFirst = leg.corner === "end";
  const free = isFirst ? spec.x0 + 0.02 : spec.x1 - 0.02;
  const rows = 6;
  for (const side of [1, -1] as const) {
    const reach = (side > 0 ? spec.front : spec.back) - 0.07;
    const at = (i: number) => {
      const a = (reach * i) / rows;
      const past = side * a + (side < 0 ? 0.06 : 0);
      return { z: side * a, y: roofTop(spec, a) - 0.1, x: isFirst ? length + past : -past };
    };
    for (let i = 0; i < rows; i += 1) {
      const [p, q] = side > 0 ? [at(i + 1), at(i)] : [at(i), at(i + 1)];
      const [l, r] = isFirst ? [[free, free], [p.x, q.x]] : [[p.x, q.x], [free, free]];
      b.quad("cut", [l[0], p.y, p.z], [r[0], p.y, p.z], [r[1], q.y, q.z], [l[1], q.y, q.z], [0.5, 0.5, 0.49], [0, 0, 0, 0]);
    }
  }
}

/** 廊端的博缝板，遮住椽望与瓦垄的断面。 */
function bargeboard(b: Builder, leg: Leg) {
  const { spec } = leg;
  const x = leg.corner === "end" ? spec.x0 : spec.x1;
  const samples = Array.from({ length: 17 }, (_, i) => -EAVE + ((EAVE + (leg.walled ? WALL_FACE : spec.front)) * i) / 16);
  const top = samples.map((z): [number, number] => [z, roofTop(spec, z) + 0.01]);
  const bottom = samples.map((z): [number, number] => [z, roofTop(spec, z) - 0.24]).reverse();
  b.slab("paint", [...top, ...bottom], x - 0.015, x + 0.015, tint(PAINT.red, 0.5));
}

export function buildGallery(b: Builder, run: GalleryRun) {
  for (const leg of legsOf(run)) {
    b.place(leg.x, 0, leg.z, leg.yaw, () => {
      const xs = stations(leg);
      const isFirst = leg.corner === "end";
      plinth(b, leg);
      steps(b, leg, xs);
      for (const x of xs) {
        frame(b, x, leg.spec);
        for (const side of [1, -1]) {
          // 内侧角柱由前一段立，后一段不重复。
          if (isFirst || side > 0 || x !== xs[0]) column(b, x, side * HALF);
        }
      }
      if (isFirst) column(b, leg.length + HALF, HALF);
      for (const side of [1, -1] as const) {
        for (const span of spans(leg, side, xs)) bay(b, span, side * HALF, side, leg.walled && side > 0);
        const [r0, r1] = isFirst ? [0, leg.length + side * RIDGE_PURLIN] : [-side * RIDGE_PURLIN, leg.length];
        b.roller("paint", 0.06, r1 - r0, (r0 + r1) / 2, ridgePurlinY(leg.spec), side * RIDGE_PURLIN, 12, GREEN);
      }
      soffit(b, leg);
      if (isFirst) mitre(b, leg);
      bedding(b, leg);
      tileRoof(b, leg.spec);
      bargeboard(b, leg);
    });
  }
}
