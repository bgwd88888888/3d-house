/**
 * 看面墙、院墙、月洞门与影壁。
 *
 * 墙体用局部坐标：x 沿墙身自起点向终点，z = 0 为墙厚中线。线脚一律由 sweep 沿轮廓扫出，
 * 门洞、什锦窗、砖框与须弥座共用同一套收口。
 */
import * as THREE from "three";
import { seeded } from "@/lib/cottage/random";
import type { Builder, Part, Rgb } from "@/lib/courtyard/builder";
import { ridgeTube, walledBayCenters, walledRoofTop, WALLED_ROOF } from "@/lib/courtyard/gallery";
import { GALLERIES, MOON_GATE_RADIUS, SCREEN_WALL, type GalleryRun, type WallSpec } from "@/lib/courtyard/layout";
import { JOINERY_PAINT } from "@/lib/courtyard/joinery";
import { roofTop, tileRoof, type RoofSpec } from "@/lib/courtyard/roof";

type Contour = readonly THREE.Vector2[];
type Section = readonly (readonly [offset: number, z: number])[];
type Rect = readonly [x0: number, y0: number, x1: number, y1: number];
type SweepOptions = {
  closed?: boolean;
  color?: Rgb;
  /** 券脸：每几段弧算一块砖；各块分色，砖缝与 cut 材质每 0.32 米一道的缝对齐 */
  voussoir?: number;
};

const TILE_SIZE: Partial<Record<Part, number>> = { brick: 1.92, stone: 1.6, cut: 1.6, plaster: 1.8, paint: 0.9 };
const grey = (k: number): Rgb => [k, k, k * 0.99];

export const rectContour = ([x0, y0, x1, y1]: Rect): Contour =>
  [new THREE.Vector2(x0, y0), new THREE.Vector2(x1, y0), new THREE.Vector2(x1, y1), new THREE.Vector2(x0, y1)];

function arc(cx: number, cy: number, r: number, from: number, to: number, steps: number): THREE.Vector2[] {
  return Array.from({ length: steps + 1 }, (_, i) => {
    const a = from + ((to - from) * i) / steps;
    return new THREE.Vector2(cx + Math.cos(a) * r, cy + Math.sin(a) * r);
  });
}

/**
 * 截面沿轮廓扫掠。轮廓在 xy 平面内逆时针；截面的 offset 向外为正，自外缘经正面走到内缘。
 * 转折小于四十度的相邻边按圆弧处理，其余保持折角。
 */
export function sweep(b: Builder, part: Part, contour: Contour, section: Section, { closed = true, color, voussoir }: SweepOptions = {}) {
  const n = contour.length;
  const edges = closed ? n : n - 1;
  const normals = Array.from({ length: edges }, (_, i) => {
    const [p, q] = [contour[i], contour[(i + 1) % n]];
    return new THREE.Vector2(q.y - p.y, p.x - q.x).normalize();
  });
  // 折角处沿角平分线外推，线脚才能严丝合缝地斜接。
  const corners = contour.map((_, i) => {
    const after = normals[Math.min(i, edges - 1)];
    const before = closed ? normals[(i + edges - 1) % edges] : normals[Math.max(0, i - 1)];
    const mitre = before.clone().add(after).divideScalar(1 + before.dot(after));
    return { mitre, smooth: before.dot(after) > 0.77 };
  });
  const k = 1 / (TILE_SIZE[part] ?? 1);
  let along = 0;
  for (let i = 0; i < edges; i += 1) {
    const j = (i + 1) % n;
    const [p, q] = [contour[i], contour[j]];
    const run = p.distanceTo(q);
    const tangent = q.clone().sub(p).divideScalar(run);
    const stone = voussoir ? Math.floor(i / voussoir) : 0;
    const tone = voussoir ? grey(0.86 + ((stone * 11) % 7) * 0.04) : color;
    const [u0, u1] = voussoir ? [i, i + 1].map((e) => (0.1 + (0.2 * e) / voussoir) / k) : [along, along + run];
    let travelled = 0;
    for (let s = 1; s < section.length; s += 1) {
      const [o0, z0] = section[s - 1], [o1, z1] = section[s];
      const step = Math.hypot(o1 - o0, z1 - z0);
      const [radial, facing] = [(z1 - z0) / step, (o0 - o1) / step];
      const put = (at: number, o: number, z: number, u: number, v: number) => {
        const base = contour[at], { mitre: m, smooth } = corners[at];
        const side = smooth ? m : normals[i];
        // 斜接处沿边的位置随外推量变化，砖缝才能垂直于线脚。
        const slip = smooth ? 0 : m.dot(tangent) * o;
        return b.vertex(part, base.x + m.x * o, base.y + m.y * o, z, side.x * radial, side.y * radial, facing, (u + slip) * k, v * k, tone);
      };
      const a = put(i, o0, z0, u0, travelled);
      const c = put(j, o0, z0, u1, travelled);
      const d = put(j, o1, z1, u1, travelled + step);
      const e = put(i, o1, z1, u0, travelled + step);
      b.triangle(part, a, c, d);
      b.triangle(part, a, d, e);
      travelled += step;
    }
    along += run;
  }
}

/** 平整墙面，可带洞口；轮廓画在 xy 平面，朝 +z。cut 材质按 uv 画砖缝，整块的砖面把 uv 压成零以免多出竖缝。 */
function sheet(b: Builder, part: Part, outline: Contour, z: number, holes: readonly Contour[] = [], color?: Rgb) {
  const shape = new THREE.Shape([...outline]);
  shape.holes = holes.map((points) => new THREE.Path([...points]));
  const geometry = new THREE.ShapeGeometry(shape);
  geometry.translate(0, 0, z);
  b.geometry(part, geometry, color, part === "cut" ? 0 : 1 / (TILE_SIZE[part] ?? 1));
}

/** 墙的两面各画一次；背面绕竖轴转半圈，flip 负责把 x 坐标对调过去。 */
function bothFaces(b: Builder, draw: (flip: (x: number) => number, back: boolean) => void) {
  draw((x) => x, false);
  b.within(new THREE.Matrix4().makeRotationY(Math.PI), () => draw((x) => -x, true));
}

const span = (flip: (x: number) => number, x0: number, y0: number, x1: number, y1: number): Rect =>
  [Math.min(flip(x0), flip(x1)), y0, Math.max(flip(x0), flip(x1)), y1];

const FOOT = 0.16;
const DADO = 1.02;
const DADO_OUT = 0.016;

/** 条石墙脚：逐块留缝，深浅略有出入。 */
function footing(b: Builder, x0: number, x1: number, thickness: number, seed: number) {
  const random = seeded(seed);
  const count = Math.max(1, Math.round((x1 - x0) / 1.15));
  const w = (x1 - x0) / count;
  for (let i = 0; i < count; i += 1) {
    b.box("stone", w - 0.005, FOOT, thickness + 0.1, x0 + (i + 0.5) * w, FOOT / 2, 0, grey(0.82 + random() * 0.16), "u");
  }
}

/** 冰盘檐：直檐、半混、枭、盖板，逐皮挑出；菱角檐用于临街院墙。 */
const EAVE_SECTION: Section = [
  [0, 0], [0.03, 0], [0.03, 0.045], [0.034, 0.05], [0.05, 0.056], [0.062, 0.07], [0.066, 0.09],
  [0.07, 0.095], [0.082, 0.105], [0.1, 0.112], [0.11, 0.115], [0.11, 0.15], [0, 0.15],
];
const EAVE_HEIGHT = 0.15;

function cornice(b: Builder, x0: number, x1: number, thickness: number, y: number, toothed: boolean, faces: "both" | "front" = "both") {
  const length = x1 - x0, mid = (x0 + x1) / 2;
  const half = thickness / 2;
  if (faces === "both" && toothed) {
    b.box("cut", length, 0.05, thickness + 0.06, mid, y + 0.025, 0);
    b.box("cut", length, 0.045, thickness + 0.06, mid, y + 0.0725, 0, grey(0.62), "tu");
    b.box("cut", length, 0.055, thickness + 0.22, mid, y + 0.1225, 0);
    bothFaces(b, (flip) => {
      const [left, , right] = span(flip, x0, 0, x1, 0);
      const count = Math.round((right - left) / 0.17);
      const w = (right - left) / count;
      for (let i = 0; i < count; i += 1) {
        const x = left + i * w, tone = grey(0.86 + ((i * 5) % 7) * 0.03);
        const [z0, z1] = [half + 0.03, half + 0.1];
        b.quad("cut", [x, y + 0.05, z0], [x + w / 2, y + 0.05, z1], [x + w / 2, y + 0.095, z1], [x, y + 0.095, z0], tone);
        b.quad("cut", [x + w / 2, y + 0.05, z1], [x + w, y + 0.05, z0], [x + w, y + 0.095, z0], [x + w / 2, y + 0.095, z1], tone);
      }
    });
    return;
  }
  const outline: Contour = rectContour([x0, -half, x1, half]);
  if (faces === "both") {
    b.within(UPRIGHT, () => sweep(b, "cut", outline, EAVE_SECTION.map(([o, h]) => [o, y + h])));
    return;
  }
  b.within(UPRIGHT, () => sweep(b, "cut", [new THREE.Vector2(x0, -half), new THREE.Vector2(x1, -half)], EAVE_SECTION.map(([o, h]) => [o, y + h]), { closed: false }));
}

/** 把 xy 平面的轮廓放平：轮廓 y 向北，截面的 z 向上。 */
const UPRIGHT = new THREE.Matrix4().makeRotationX(-Math.PI / 2);

type Slope = { x0: number; x1: number; reach: number; top: (z: number) => number };

/**
 * 墙帽上的小筒瓦。院墙周长百余米，沿用正屋的瓦件会多出十几万个三角形，
 * 而坡面只有四十厘米长，两折的弧面与平的瓦当就足够。
 */
function capTiles(b: Builder, { x0, x1, reach, top }: Slope) {
  const count = Math.max(1, Math.round((x1 - x0) / 0.215));
  const pitch = (x1 - x0) / count;
  const r = 0.054, steps = 2;
  const random = seeded(Math.round((x1 - x0) * 100));
  const cover = [0, 1, 2, 3, 4].map((i) => {
    const a = Math.PI * (1 - i / 4);
    return { x: Math.cos(a) * r, y: Math.sin(a) * r, nx: Math.cos(a), ny: Math.max(0.15, Math.sin(a)), kind: 0.05 + 0.1 * i };
  });
  const pan = [0, 1, 2].map((i) => ({ x: r + (pitch - 2 * r) * (i / 2), y: i === 1 ? -0.026 : 0.004, nx: 0.6 * (1 - i), ny: 0.85, kind: 0.55 + 0.2 * i }));
  bothFaces(b, (flip, back) => {
    for (let i = 0; i < count; i += 1) {
      const cx = Math.min(flip(x0), flip(x1)) + i * pitch + r;
      // 千位以上的垄号代表筒瓦。
      const id = 1000 + i + (back ? 500 : 0);
      const lift = (random() - 0.5) * 0.008;
      const tone = grey(0.9 + random() * 0.14);
      for (const shape of [cover, pan]) {
        let below: number[] = [];
        for (let s = 0; s <= steps; s += 1) {
          const z = reach * (1 - s / steps);
          const grade = (top(Math.max(0, z - 0.03)) - top(z + 0.03)) / 0.06;
          const row = shape.map((q) => b.vertex("tile", cx + q.x, top(z) + lift + q.y, z, q.nx, q.ny, q.ny * grade, id + q.kind, (reach * s) / steps, tone));
          for (let k = 1; s && k < row.length; k += 1) {
            b.triangle("tile", below[k - 1], below[k], row[k]);
            b.triangle("tile", below[k - 1], row[k], row[k - 1]);
          }
          below = row;
        }
      }
      const eave = top(reach) + lift;
      const fan = (points: readonly (readonly [number, number])[], z: number, kind: number) => {
        const ids = points.map(([px, py]) => b.vertex("tile", cx + px, eave + py, z - py * 0.2, px * 4, -0.2, 1, id + kind, 0.07, tone));
        for (let k = 2; k < ids.length; k += 1) b.triangle("tile", ids[0], ids[k - 1], ids[k]);
      };
      fan(Array.from({ length: 10 }, (_, k) => [Math.cos(k * 0.628) * 0.058, 0.004 + Math.sin(k * 0.628) * 0.058] as const), reach + 0.012, 0.25);
      const mid = pitch / 2, w = mid - r + 0.012;
      fan([[mid, -0.026], [mid - w, 0.004], [mid - w * 0.7, -0.05], [mid, -0.08], [mid + w * 0.7, -0.05], [mid + w, 0.004]], reach + 0.006, 0.75);
    }
  });
}

/** 墙帽：灰背找坡、两坡筒瓦，上压一道扣脊筒瓦。总高约 0.3 米。 */
function coping(b: Builder, x0: number, x1: number, thickness: number, y: number) {
  const reach = thickness / 2 + 0.2;
  const curve = { half: reach, plateY: y + 0.035, front: reach, ridge: "round" } as const;
  const top = (z: number) => roofTop(curve, z);
  const line = Array.from({ length: 11 }, (_, i): [number, number] => {
    const z = (reach - 0.04) * (1 - i / 5);
    return [z, top(z) - 0.04];
  });
  b.slab("cut", [...line, [-(reach - 0.04), y], [reach - 0.04, y]], x0, x1, grey(0.7));
  capTiles(b, { x0, x1, reach, top });
  const mid = (x0 + x1) / 2, length = x1 - x0;
  b.box("cut", length, 0.075, 0.13, mid, top(0) + 0.03, 0);
  b.box("cut", length, 0.022, 0.19, mid, top(0) + 0.078, 0);
  ridgeTube(b, [x0, top(0) + 0.085, 0], [x1, top(0) + 0.085, 0], 0.062);
}

/** 退花碱：下碱比上身厚出的一线，抹成陡坡不存雨水。 */
function setback(b: Builder, x0: number, x1: number, z: number) {
  b.quad("brick", [x0, DADO, z + DADO_OUT], [x1, DADO, z + DADO_OUT], [x1, DADO + 0.03, z], [x0, DADO + 0.03, z], grey(0.8), [x0 / 1.92, 0.01, x1 / 1.92, 0.02]);
}

/** 墙芯：阴影贴图只画背光面，墙后窄台会漏进一线阳光，墙里立一片薄板把它挡住。 */
function core(b: Builder, x0: number, x1: number, y0: number, y1: number) {
  b.box("brick", x1 - x0 - 0.02, y1 - y0, 0.02, (x0 + x1) / 2, (y0 + y1) / 2, 0);
}

/** 不带洞口的墙身：下碱略厚于上身。 */
function plainBody(b: Builder, x0: number, x1: number, thickness: number, top: number) {
  const mid = (x0 + x1) / 2;
  core(b, x0, x1, 0, top);
  b.box("brick", x1 - x0, DADO - FOOT, thickness + DADO_OUT * 2, mid, (DADO + FOOT) / 2, 0, grey(0.94), "tu");
  bothFaces(b, (flip) => {
    const [left, , right] = span(flip, x0, 0, x1, 0);
    setback(b, left, right, thickness / 2);
  });
  b.box("brick", x1 - x0, top - DADO, thickness, mid, (top + DADO) / 2, 0, undefined, "tu");
}

/** 廊子贴在哪道墙上，那一截墙就让后坡盖住墙顶。 */
function coveringRun(wall: WallSpec): GalleryRun | undefined {
  return GALLERIES.find((run) => run.walled && Math.sign(run.points[0][0]) === Math.sign(wall.from[0] + wall.to[0])
    && Math.abs(run.points[0][1] + WALLED_ROOF.wallFace + wall.thickness / 2 - wall.from[1]) < 0.05);
}

function freeWall(b: Builder, x0: number, x1: number, thickness: number, height: number, toothed: boolean) {
  footing(b, x0, x1, thickness, Math.round(x1 * 37 + height * 100));
  plainBody(b, x0, x1, thickness, height);
  cornice(b, x0, x1, thickness, height, toothed);
  coping(b, x0, x1, thickness, height + EAVE_HEIGHT);
}

const WINDOWS = ["fan", "round", "hexagon", "vase"] as const;
type WindowKind = (typeof WINDOWS)[number];
const WINDOW_Y = 1.72;

/** 什锦窗洞口：扇面、满月、六方、宝瓶，均左右对称，两面可共用。 */
function windowContour(kind: WindowKind, cx: number, cy: number): THREE.Vector2[] {
  if (kind === "round") return arc(cx, cy, 0.34, 0, Math.PI * 2, 36).slice(0, -1);
  if (kind === "hexagon") return arc(cx, cy, 0.39, 0, Math.PI * 2, 6).slice(0, -1);
  if (kind === "fan") {
    const open = 0.76, apex = cy - 0.45;
    return [...arc(cx, apex, 0.68, Math.PI / 2 - open, Math.PI / 2 + open, 14), ...arc(cx, apex, 0.27, Math.PI / 2 + open, Math.PI / 2 - open, 8)];
  }
  const right = new THREE.SplineCurve([
    [0.17, -0.41], [0.2, -0.33], [0.265, -0.19], [0.28, -0.05], [0.235, 0.08], [0.165, 0.2], [0.15, 0.3], [0.19, 0.41],
  ].map(([x, y]) => new THREE.Vector2(x, y))).getPoints(14);
  const left = right.map((p) => new THREE.Vector2(cx - p.x, cy + p.y)).reverse();
  return [...right.map((p) => new THREE.Vector2(cx + p.x, cy + p.y)), ...left];
}

/** 糊纸窗心：贴图坐标按“窗号 + 局部 0..1”给出。 */
function pane(b: Builder, outline: Contour, z: number, seed: number) {
  const box = new THREE.Box2().setFromPoints([...outline]);
  const size = box.getSize(new THREE.Vector2());
  const geometry = new THREE.ShapeGeometry(new THREE.Shape([...outline]));
  geometry.translate(0, 0, z);
  const uv = geometry.getAttribute("uv");
  for (let i = 0; i < uv.count; i += 1) {
    uv.setXY(i, seed + 0.002 + 0.996 * ((uv.getX(i) - box.min.x) / size.x), (uv.getY(i) - box.min.y) / size.y);
  }
  b.geometry("paper", geometry);
}

function latticeWindow(b: Builder, kind: WindowKind, cx: number, thickness: number, seed: number) {
  const contour = windowContour(kind, cx, WINDOW_Y);
  const z = thickness / 2;
  sweep(b, "cut", contour, [
    [0.105, z], [0.105, z + 0.022], [0.095, z + 0.032], [0.045, z + 0.032], [0.034, z + 0.02], [0.012, z + 0.02], [0, z + 0.012], [0, z - 0.1],
  ]);
  sweep(b, "paint", contour, [[0, z - 0.045], [-0.034, z - 0.045], [-0.034, z - 0.1]], { color: JOINERY_PAINT.frame });
  pane(b, contour, z - 0.09, seed);
  const box = new THREE.Box2().setFromPoints([...contour]);
  const size = box.getSize(new THREE.Vector2());
  const bar = (w: number, h: number, x: number, y: number) => b.box("paint", w, h, 0.02, x, y, z - 0.08, JOINERY_PAINT.green, "b");
  for (const f of [-1, 1]) {
    bar(0.016, size.y, cx + f * size.x * 0.14, WINDOW_Y);
    bar(size.x, 0.016, cx, box.min.y + size.y * (0.5 + f * 0.15));
  }
}

/** 磨砖边框围出的白灰软心。 */
function plasterPanel(b: Builder, inner: Rect, z: number) {
  sweep(b, "cut", rectContour(inner), [
    [0.15, z], [0.15, z + 0.022], [0.138, z + 0.032], [0.07, z + 0.032], [0.058, z + 0.02], [0.03, z + 0.02], [0.02, z + 0.028], [0.006, z + 0.022], [0, z + 0.006],
  ]);
  sheet(b, "plaster", rectContour(inner), z + 0.007);
}

/** 看面墙：贴廊的一截由廊子后坡遮雨，墙上间错开什锦窗与白灰软心；余下一截自带墙帽。 */
function galleryWall(b: Builder, wall: WallSpec, length: number, run: GalleryRun) {
  const { thickness: t } = wall;
  const outward = Math.sign(run.points[0][0]);
  const local = (x: number) => x - wall.from[0];
  const corner = local(run.points[1][0] + outward * WALLED_ROOF.eave);
  const [x0, x1] = outward > 0 ? [0, corner] : [corner, length];
  const crown = walledRoofTop(WALLED_ROOF.eave - 0.05) - 0.045;
  const top = crown - EAVE_HEIGHT;
  footing(b, x0, x1, t, 11 + outward);
  core(b, x0, x1, 0, crown);
  b.box("brick", x1 - x0, DADO - FOOT, t + DADO_OUT * 2, (x0 + x1) / 2, (DADO + FOOT) / 2, 0, grey(0.94), "tu");
  b.box("brick", x1 - x0, crown - DADO, t, (x0 + x1) / 2, (crown + DADO) / 2, 0, undefined, "fbtu");
  const bays = walledBayCenters(run).map(local);
  const windows = [1, 3].map((bay, i) => ({ x: bays[bay], kind: WINDOWS[(outward > 0 ? 2 : 0) + i], seed: 40 + bay * 2 + outward }));
  // 廊内一面一直砌到望板底下。
  const ceiling = walledRoofTop(WALLED_ROOF.wallFace) - 0.16;
  bothFaces(b, (flip, back) => {
    const rect = span(flip, x0, DADO, x1, back ? ceiling : top);
    const face = rectContour(rect);
    setback(b, rect[0], rect[2], t / 2);
    sheet(b, "brick", face, t / 2, windows.map(({ x, kind }) => windowContour(kind, flip(x), WINDOW_Y)));
    for (const { x, kind, seed } of windows) latticeWindow(b, kind, flip(x), t, seed);
  });
  plasterPanel(b, [bays[0] - 0.9, 1.32, bays[0] + 0.9, 2.46], t / 2);
  cornice(b, x0, x1, t, top, false, "front");
  // 墙顶到瓦面之间的灰背。
  const axis = WALLED_ROOF.wallFace + t / 2;
  const bedding = (from: number, to: number, ceil: number) => {
    const slope = [5, 4, 3, 2, 1, 0].map((i): [number, number] => {
      const z = -t / 2 + 0.01 + ((WALLED_ROOF.eave - 0.05 - WALLED_ROOF.wallFace) * i) / 5;
      return [z, Math.max(crown + 0.002, Math.min(ceil, walledRoofTop(axis + z)) - 0.055)];
    });
    b.slab("cut", [[slope[5][0], crown], [slope[0][0], crown], ...slope], Math.min(from, to), Math.max(from, to), grey(0.5));
  };
  // 过了戗脊，瓦面改向侧面跌落，灰背随之分级降低。
  const inward = (offset: number) => corner - outward * (WALLED_ROOF.eave - offset);
  bedding(outward > 0 ? x0 : x1, inward(WALLED_ROOF.wallFace), Infinity);
  const drop = (WALLED_ROOF.eave - WALLED_ROOF.wallFace) / 6;
  for (let i = 0; i < 6; i += 1) {
    const a = WALLED_ROOF.wallFace + drop * i;
    bedding(inward(a), inward(a + drop), walledRoofTop(a + drop));
  }
  const [f0, f1] = outward > 0 ? [corner, length] : [0, corner];
  freeWall(b, f0, f1, t, top, false);
}

const SILL = 0.22;
/** 月洞门圆心高；圆底落在门槛石之下，形成可以跨过的平口。 */
const MOON_Y = MOON_GATE_RADIUS + 0.12;
const RING = 0.27;
/** 月洞门上的砖匾：题名由组件另贴。 */
export const GATE_PLAQUE = { width: 0.86, height: 0.3, y: MOON_Y + MOON_GATE_RADIUS + RING + 0.215, out: 0.03 } as const;

/** 月洞门：砖墙留圆洞，两面镶磨砖券脸，券洞内侧逐砖发券。 */
function moonGateWall(b: Builder, wall: WallSpec, length: number, cx: number) {
  const { thickness: t, height } = wall;
  const hole = MOON_GATE_RADIUS + 0.02;
  const low = Math.asin((SILL - MOON_Y) / MOON_GATE_RADIUS);
  const atHeight = (y: number) => Math.asin((y - MOON_Y) / hole);
  const sill = Math.cos(low) * MOON_GATE_RADIUS + 0.16;
  footing(b, 0, cx - sill, t, 71);
  footing(b, cx + sill, length, t, 73);
  core(b, 0, cx - hole - 0.05, 0, height);
  core(b, cx + hole + 0.05, length, 0, height);
  core(b, cx - hole - 0.05, cx + hole + 0.05, MOON_Y + hole + 0.05, height);
  b.box("stone", sill * 2, SILL, t + 0.16, cx, SILL / 2, 0, grey(0.95), "u");
  for (const side of [-1, 1]) b.box("stone", 1.35, SILL / 2, 0.36, cx, SILL / 4, side * (t / 2 + 0.26), grey(0.9), "u");
  for (const x of [0, length]) b.box("brick", 0.002, height - FOOT, t, x, (height + FOOT) / 2, 0, undefined, "fbtu");

  bothFaces(b, (flip) => {
    const [left, , right] = span(flip, 0, 0, length, 0);
    const c = flip(cx);
    const z = t / 2;
    const at = (x: number, y: number) => new THREE.Vector2(x, y);
    const start = atHeight(FOOT), shoulder = atHeight(DADO);
    const dado = grey(0.94);
    sheet(b, "brick", [at(left, FOOT), ...arc(c, MOON_Y, hole, Math.PI - start, Math.PI - shoulder, 14), at(left, DADO)], z + DADO_OUT, [], dado);
    sheet(b, "brick", [at(right, DADO), ...arc(c, MOON_Y, hole, shoulder, start, 14), at(right, FOOT)], z + DADO_OUT, [], dado);
    sheet(b, "brick", [at(left, height), at(left, DADO), ...arc(c, MOON_Y, hole, Math.PI - shoulder, shoulder, 32), at(right, DADO), at(right, height)], z);
    for (const [a, d] of [[left, c - hole], [c + hole, right]]) setback(b, a, d, z);

    // 券脸由二十八块扇形砖拼成。
    sweep(b, "cut", arc(c, MOON_Y, MOON_GATE_RADIUS, low, Math.PI - low, 56), [
      [RING, z], [RING, z + 0.03], [RING - 0.012, z + 0.042], [RING - 0.036, z + 0.042], [RING - 0.048, z + 0.028],
      [0.062, z + 0.028], [0.05, z + 0.044], [0.018, z + 0.044], [0, z + 0.03], [0, z - 0.05],
    ], { closed: false, voussoir: 2 });
    const { width: w, height: h, y, out } = GATE_PLAQUE;
    const plaque: Rect = [c - w / 2, y - h / 2, c + w / 2, y + h / 2];
    sweep(b, "cut", rectContour(plaque), [[0.05, z], [0.05, z + out + 0.018], [0.036, z + out + 0.026], [0.014, z + out + 0.026], [0, z + out]]);
    sheet(b, "cut", rectContour(plaque), z + out, [], grey(1.12));
  });
  sweep(b, "brick", arc(cx, MOON_Y, MOON_GATE_RADIUS + 0.004, low, Math.PI - low, 56), [[0, t / 2], [0, -t / 2]], { closed: false, color: grey(0.92) });
  cornice(b, 0, length, t, height, false);
  coping(b, 0, length, t, height + EAVE_HEIGHT);
}

export function buildWall(b: Builder, wall: WallSpec) {
  const [dx, dz] = [wall.to[0] - wall.from[0], wall.to[1] - wall.from[1]];
  const length = Math.hypot(dx, dz);
  b.place(wall.from[0], 0, wall.from[1], Math.atan2(-dz, dx), () => {
    if (wall.moonGate !== undefined) return moonGateWall(b, wall, length, wall.moonGate);
    const run = coveringRun(wall);
    if (run) galleryWall(b, wall, length, run);
    else freeWall(b, 0, length, wall.thickness, wall.height, true);
  });
}

const PLINTH_TOP = 0.56;
const BODY_TOP = 2.26;
const PIER = 0.42;
const HALF_WIDTH = SCREEN_WALL.width / 2;
const FRAME: Section = [[0, 0.2], [0, 0.262], [-0.05, 0.262], [-0.062, 0.25], [-0.09, 0.238], [-0.12, 0.238], [-0.134, 0.252], [-0.158, 0.252], [-0.172, 0.236], [-0.176, 0.212]];
/** 影壁心：四周线枋子以内的净空，南面作画、北面砌方砖。 */
export const SCREEN_PANEL = {
  x: HALF_WIDTH - PIER - 0.176, y0: PLINTH_TOP + 0.176, y1: BODY_TOP - 0.176, z: 0.216,
} as const;

/** 影壁石座：圭角、下枋、束腰、上枋的简化须弥座。 */
function sumeru(b: Builder) {
  const outline = rectContour([-HALF_WIDTH, -SCREEN_WALL.thickness / 2, HALF_WIDTH, SCREEN_WALL.thickness / 2]);
  b.within(UPRIGHT, () => {
    sweep(b, "stone", outline, [[0.2, 0], [0.2, 0.07], [0.15, 0.075]], { color: grey(0.86) });
    sweep(b, "stone", outline, [
      [0.15, 0.07], [0.15, 0.13], [0.142, 0.14], [0.125, 0.145], [0.125, 0.22], [0.118, 0.23], [0.09, 0.238], [0.062, 0.26], [0.052, 0.285], [0.046, 0.29],
      [0.046, 0.375], [0.052, 0.38], [0.062, 0.405], [0.09, 0.43], [0.112, 0.438], [0.118, 0.446], [0.118, 0.525], [0.11, 0.535], [0, PLINTH_TOP], [-0.08, PLINTH_TOP],
    ], { color: grey(1) });
  });
}

type Relief = (u: number, v: number) => readonly [x: number, y: number, rise: number, shade: number];

/** 由高度函数生成的浮雕；u、v 均为 0..1，沿 u、v 构成右手面。shade 压暗凹处，漫射光下也读得清。 */
function relief(b: Builder, at: Relief, nu: number, nv: number, z: number) {
  const grid = new THREE.PlaneGeometry(1, 1, nu, nv);
  const { position, uv } = grid.attributes;
  const points = Array.from({ length: position.count }, (_, i) => at(uv.getX(i), uv.getY(i)));
  points.forEach(([x, y, rise], i) => position.setXYZ(i, x, y, rise));
  grid.computeVertexNormals();
  const { normal } = grid.attributes;
  const ids = points.map(([x, y, rise, shade], i) =>
    b.vertex("cut", x, y, z + rise, normal.getX(i), normal.getY(i), normal.getZ(i), 0, 0, grey(shade)));
  const { array } = grid.index!;
  for (let i = 0; i < array.length; i += 3) b.triangle("cut", ids[array[i]], ids[array[i + 1]], ids[array[i + 2]]);
  grid.dispose();
}

/** 一片花瓣：自 (x, y) 朝 angle 伸出，瓣边没入底面，瓣心微凹。 */
function petal(b: Builder, x: number, y: number, angle: number, reach: number, width: number, lift: number, z: number) {
  const [c, s] = [Math.cos(angle), Math.sin(angle)];
  relief(b, (u, v) => {
    // 取样向瓣边加密，八格就能卷出圆边。
    const across = Math.sin((u - 0.5) * Math.PI), along = Math.sin((v * Math.PI) / 2);
    const round = Math.min(1, 1.5 * Math.cos((u - 0.5) * Math.PI)) * Math.min(1, 1.6 * Math.cos((v * Math.PI) / 2));
    const side = across * width * (0.2 + 0.36 * Math.sin(Math.PI * (0.1 + 0.62 * along)));
    const out = reach * along * (1 - 0.2 * across * across);
    const rise = lift * (0.45 + 0.4 * along + 0.25 * across * across) * round - 0.004;
    return [x + c * out + s * side, y + s * out - c * side, rise, 0.4 + 0.95 * along * (0.35 + 0.65 * round)];
  }, 8, 6, z);
}

/** 花蕊：一颗半球小珠。 */
function bead(b: Builder, x: number, y: number, r: number, lift: number, z: number) {
  relief(b, (u, v) => {
    const a = -u * Math.PI * 2, rho = Math.max(0.03, Math.sin((v * Math.PI) / 2));
    return [x - Math.sin(a) * rho * r, y + Math.cos(a) * rho * r, lift + r * Math.cos((v * Math.PI) / 2), 1.35 - 0.7 * v];
  }, 9, 3, z);
}

/** 中心花：衬叶之上三层牡丹瓣，外套圆线脚。 */
function centreFlower(b: Builder, z: number) {
  const radius = 0.44;
  const random = seeded(88);
  sheet(b, "cut", arc(0, 0, radius + 0.004, 0, Math.PI * 2, 44).slice(0, -1), z + 0.003, [], grey(0.62));
  for (const [count, reach, width, lift, shift] of [[8, 0.435, 0.15, 0.02, 0.5], [8, 0.4, 0.215, 0.038, 0], [7, 0.285, 0.165, 0.054, 0.4], [5, 0.175, 0.13, 0.068, 0.1]] as const) {
    for (let i = 0; i < count; i += 1) {
      const angle = ((i + shift + (random() - 0.5) * 0.16) / count) * Math.PI * 2;
      petal(b, 0, 0, angle, reach * (0.95 + random() * 0.07), width * (0.92 + random() * 0.16), lift, z);
    }
  }
  for (let i = 0; i < 7; i += 1) bead(b, i && Math.cos(i * 1.047) * 0.03, i && Math.sin(i * 1.047) * 0.03, 0.016, 0.05, z);
  sweep(b, "cut", arc(0, 0, radius + 0.03, 0, Math.PI * 2, 44).slice(0, -1), [[0.045, z], [0.04, z + 0.02], [0.02, z + 0.03], [0, z + 0.02], [-0.006, z]]);
}

/** 岔角：自框角向内展开的四分之一朵花，横长竖短；sx、sy 指向框心。 */
function cornerFlower(b: Builder, x: number, y: number, sx: number, sy: number, z: number) {
  for (const [count, scale, width, lift] of [[5, 1, 0.135, 0.026], [4, 0.7, 0.125, 0.04], [3, 0.42, 0.095, 0.052]] as const) {
    for (let i = 0; i < count; i += 1) {
      const a = (0.08 + (0.84 * i) / (count - 1)) * (Math.PI / 2);
      petal(b, x, y, Math.atan2(sy * Math.sin(a), sx * Math.cos(a)), scale * Math.hypot(0.56 * Math.cos(a), 0.4 * Math.sin(a)), width, lift, z);
    }
  }
  bead(b, x, y, 0.03, 0.03, z);
}

/** 方砖斜砌：把菱形逐块裁进框内，砖缝处露出深色的底灰。 */
function diagonalBricks(b: Builder, rect: Rect, z: number) {
  const [x0, y0, x1, y1] = rect;
  // 底灰略伸进线枋子背后，砖缝尽头才不透光。
  sheet(b, "cut", rectContour([x0 - 0.02, y0 - 0.02, x1 + 0.02, y1 + 0.02]), z - 0.006, [], grey(0.45));
  const half = 0.36 / Math.SQRT2, gap = 0.0022;
  const random = seeded(1750);
  const planes = [[1, 0, x0], [-1, 0, -x1], [0, 1, y0], [0, -1, -y1]] as const;
  const cy = (y0 + y1) / 2;
  for (let j = -5; j <= 5; j += 1) {
    for (let i = -12; i <= 12; i += 1) {
      const c = [i * half * 2 + (j % 2 ? half : 0), cy + j * half];
      const r = half - gap;
      let points: [number, number][] = [[c[0] - r, c[1]], [c[0], c[1] - r], [c[0] + r, c[1]], [c[0], c[1] + r]];
      for (const [nx, ny, d] of planes) points = clip(points, nx, ny, d);
      if (points.length < 3) continue;
      const tone = grey(0.86 + random() * 0.24);
      const tilt = (random() - 0.5) * 0.02;
      const n = Math.hypot(1, tilt);
      const ids = points.map(([x, y]) => b.vertex("cut", x, y, z, tilt / n, 0, 1 / n, 0, 0, tone));
      for (let k = 2; k < ids.length; k += 1) b.triangle("cut", ids[0], ids[k - 1], ids[k]);
    }
  }
}

/** 半平面裁剪：保留 n·p ≥ d 的部分。 */
function clip(points: [number, number][], nx: number, ny: number, d: number): [number, number][] {
  return points.flatMap((p, i) => {
    const q = points[(i + 1) % points.length];
    const [a, c] = [p[0] * nx + p[1] * ny - d, q[0] * nx + q[1] * ny - d];
    const out: [number, number][] = a >= 0 ? [p] : [];
    if (a * c < 0) out.push([p[0] + ((q[0] - p[0]) * a) / (a - c), p[1] + ((q[1] - p[1]) * a) / (a - c)]);
    return out;
  });
}

/** 仿木檐口：砖额枋、垫板与檩，上出圆、方两层砖椽。 */
function brickEaves(b: Builder) {
  const w = SCREEN_WALL.width, t = SCREEN_WALL.thickness;
  const y = BODY_TOP;
  b.box("cut", w + 0.02, 0.19, t + 0.02, 0, y + 0.095, 0);
  b.box("cut", w + 0.1, 0.045, t + 0.1, 0, y + 0.2125, 0, grey(0.92));
  b.box("cut", w + 0.02, 0.16, t - 0.06, 0, y + 0.31, 0, grey(0.8), "tu");
  for (const x of [-HALF_WIDTH + PIER / 2, HALF_WIDTH - PIER / 2]) b.box("cut", PIER + 0.03, 0.2, t + 0.045, x, y + 0.095, 0, grey(0.94));
  bothFaces(b, () => {
    b.roller("cut", 0.062, w + 0.14, 0, y + 0.297, t / 2 + 0.005, 12);
    for (const side of [-1, 1]) {
      const end = new THREE.Matrix4().makeRotationY((side * Math.PI) / 2).setPosition(side * (w / 2 + 0.07), y + 0.297, t / 2 + 0.005);
      b.within(end, () => sheet(b, "cut", arc(0, 0, 0.062, 0, Math.PI * 2, 12).slice(0, -1), 0));
    }
    // 枋心的浅框，免得额枋是一条光面。
    for (const [a, c] of [[-1.98, -0.72], [-0.66, 0.66], [0.72, 1.98]] as const) {
      sweep(b, "cut", rectContour([a, y + 0.045, c, y + 0.145]), [[0.022, t / 2 + 0.01], [0.016, t / 2 + 0.024], [0.006, t / 2 + 0.024], [0, t / 2 + 0.011]]);
    }
    const count = Math.round((w + 0.1) / 0.135);
    for (let i = 0; i < count; i += 1) {
      const x = -(w + 0.1) / 2 + ((i + 0.5) * (w + 0.1)) / count;
      b.beam("cut", [x, y + 0.392, t / 2 - 0.06], [x, y + 0.38, t / 2 + 0.13], 0.056, 0.05, grey(0.96), grey(1.12));
      b.beam("cut", [x, y + 0.452, t / 2 - 0.02], [x, y + 0.444, t / 2 + 0.215], 0.05, 0.044, grey(0.96), grey(1.12));
    }
  });
  b.box("cut", w + 0.14, 0.02, t + 0.22, 0, y + 0.42, 0, grey(0.9));
  b.box("cut", w + 0.16, 0.026, t + 0.42, 0, y + 0.483, 0, grey(0.95));
}

/** 一字影壁：石座、砖柱、影壁心、仿木砖檐与清水脊瓦顶。以自身中心为原点。 */
export function buildScreenWall(b: Builder) {
  const { thickness: t } = SCREEN_WALL;
  const { x: px, y0, y1, z } = SCREEN_PANEL;
  sumeru(b);
  core(b, -HALF_WIDTH, HALF_WIDTH, 0, BODY_TOP + 0.45);
  const pier = HALF_WIDTH - PIER / 2;
  for (const side of [-1, 1]) {
    b.box("brick", PIER, BODY_TOP - PLINTH_TOP, t, side * pier, (BODY_TOP + PLINTH_TOP) / 2, 0, undefined, "tu");
    b.box("cut", PIER + 0.03, 0.09, t + 0.03, side * pier, PLINTH_TOP + 0.045, 0);
    b.box("cut", PIER + 0.03, 0.05, t + 0.03, side * pier, BODY_TOP - 0.025, 0);
  }
  const inner = HALF_WIDTH - PIER;
  const panel: Rect = [-px, y0, px, y1];
  bothFaces(b, (_, back) => {
    sweep(b, "cut", rectContour([-inner, PLINTH_TOP, inner, BODY_TOP]), FRAME);
    if (!back) return sheet(b, "plaster", rectContour(panel), z, [], grey(1.12));
    diagonalBricks(b, panel, z);
    b.within(new THREE.Matrix4().makeTranslation(0, (y0 + y1) / 2, 0), () => centreFlower(b, z));
    for (const sx of [-1, 1]) for (const sy of [-1, 1]) cornerFlower(b, sx * (px - 0.055), sy > 0 ? y1 - 0.055 : y0 + 0.055, -sx, -sy, z);
  });
  brickEaves(b);
  const reach = t / 2 + 0.33;
  const spec: RoofSpec = { x0: -HALF_WIDTH - 0.14, x1: HALF_WIDTH + 0.14, front: reach, back: reach, half: reach, plateY: BODY_TOP + 0.56, style: "tong", ridge: "qing" };
  const line = Array.from({ length: 11 }, (_, i): [number, number] => {
    const at = (reach - 0.05) * (1 - i / 5);
    return [at, roofTop(spec, at) - 0.03];
  });
  b.slab("cut", [...line, [-(reach - 0.05), BODY_TOP + 0.49], [reach - 0.05, BODY_TOP + 0.49]], spec.x0 + 0.03, spec.x1 - 0.03);
  tileRoof(b, spec);
}
