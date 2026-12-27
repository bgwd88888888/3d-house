/**
 * 院内铺地、后园花池与门前胡同的地面。
 *
 * 同一平面上的不同铺法互不重叠：先把院子切成网格，每格只归一种铺法，
 * 弯曲或破碎的边界再按标量场裁切，因此不会出现共面闪烁。
 */
import * as THREE from "three";
import { Builder, type Part, type Rgb } from "@/lib/courtyard/builder";
import {
  CROSS_PATHS, FLOWER_GATE, GABLE, GATE, HALLS, hallWidth, PATH_HALF, PROPS, STREET, YARD_TREES, type HallSpec,
} from "@/lib/courtyard/layout";
import { pondOutline } from "@/lib/courtyard/pond";
import { fbm2, noise2, seeded, segmentDistance, smoothstep } from "@/lib/cottage/random";

type Rect = readonly [x0: number, z0: number, x1: number, z1: number];
type Field = (x: number, z: number) => number;
export type Surface = {
  part: Part;
  y: Field;
  color: (x: number, z: number) => Rgb;
  uv: (x: number, z: number) => readonly [number, number];
};
type Spot = readonly [number, number];

const inside = ([x0, z0, x1, z1]: Rect, x: number, z: number, grow = 0) =>
  x > x0 - grow && x < x1 + grow && z > z0 - grow && z < z1 + grow;
const rectDistance = ([x0, z0, x1, z1]: Rect, x: number, z: number) =>
  Math.hypot(Math.max(x0 - x, 0, x - x1), Math.max(z0 - z, 0, z - z1));

/** 把特征边界并入均匀网格，保证相邻铺法共用顶点。 */
export function cuts(lo: number, hi: number, step: number, marks: readonly number[] = []): number[] {
  const sorted = [lo, ...marks.filter((m) => m > lo + 0.02 && m < hi - 0.02).sort((a, b) => a - b), hi];
  const out = [lo];
  for (const mark of sorted) {
    const from = out[out.length - 1];
    if (mark - from < 0.004) continue;
    const parts = Math.ceil((mark - from) / step);
    for (let i = 1; i <= parts; i += 1) out.push(from + ((mark - from) * i) / parts);
  }
  return out;
}

/** 沿场的零线裁掉负值一侧；交点按坐标定序求解，相邻三角形得到同一个点。 */
function clip(polygon: Spot[], field: Field): Spot[] {
  const values = polygon.map(([x, z]) => field(x, z));
  if (values.every((v) => v >= 0)) return polygon;
  const out: Spot[] = [];
  polygon.forEach((p, i) => {
    const j = (i + 1) % polygon.length;
    const q = polygon[j];
    if (values[i] >= 0) out.push(p);
    if (values[i] >= 0 === values[j] >= 0) return;
    const ordered = p[0] < q[0] || (p[0] === q[0] && p[1] < q[1]);
    let [a, b] = ordered ? [p, q] : [q, p];
    const keep = (ordered ? values[i] : values[j]) >= 0;
    for (let k = 0; k < 9; k += 1) {
      const mid: Spot = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
      if (field(mid[0], mid[1]) >= 0 === keep) a = mid; else b = mid;
    }
    out.push([(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]);
  });
  return out;
}

/** 按网格铺一层曲面；keep 返回格子是否属于这种铺法，fields 再做精细裁切。 */
export function sheet(b: Builder, xs: readonly number[], zs: readonly number[], surface: Surface, keep?: (i: number, j: number) => boolean, fields: readonly Field[] = []) {
  const { part, y, color, uv } = surface;
  const ids = new Map<string, number>();
  const at = ([x, z]: Spot) => {
    const key = `${Math.round(x * 2000)},${Math.round(z * 2000)}`;
    let id = ids.get(key);
    if (id === undefined) {
      const e = 0.05;
      const nx = (y(x - e, z) - y(x + e, z)) / (2 * e), nz = (y(x, z - e) - y(x, z + e)) / (2 * e);
      const n = Math.hypot(nx, 1, nz);
      const [u, v] = uv(x, z);
      id = b.vertex(part, x, y(x, z), z, nx / n, 1 / n, nz / n, u, v, color(x, z));
      ids.set(key, id);
    }
    return id;
  };
  for (let i = 1; i < xs.length; i += 1) {
    for (let j = 1; j < zs.length; j += 1) {
      if (keep && !keep(i, j)) continue;
      const [x0, x1, z0, z1] = [xs[i - 1], xs[i], zs[j - 1], zs[j]];
      let polygon: Spot[] = [[x0, z1], [x1, z1], [x1, z0], [x0, z0]];
      for (const field of fields) if (polygon.length) polygon = clip(polygon, field);
      if (polygon.length < 3) continue;
      const corner = polygon.map(at);
      for (let k = 1; k < corner.length - 1; k += 1) {
        if (corner[0] !== corner[k] && corner[k] !== corner[k + 1] && corner[0] !== corner[k + 1]) b.triangle(part, corner[0], corner[k], corner[k + 1]);
      }
    }
  }
}

/** 贴图按旋转后的世界坐标铺贴；meters 为贴图边长。 */
const planar = (meters: number, degrees = 0, ox = 0, oz = 0) => {
  const c = Math.cos((degrees * Math.PI) / 180) / meters, s = Math.sin((degrees * Math.PI) / 180) / meters;
  return (x: number, z: number): readonly [number, number] => [(x - ox) * c - (z - oz) * s, -(x - ox) * s - (z - oz) * c];
};
const shade = (rgb: Rgb, k: number): Rgb => [rgb[0] * k, rgb[1] * k, rgb[2] * k];
const blend = (a: Rgb, c: Rgb, t: number): Rgb => [a[0] + (c[0] - a[0]) * t, a[1] + (c[1] - a[1]) * t, a[2] + (c[2] - a[2]) * t];

/** 一块四边略有倒角的石板；轮廓为俯视逆时针的凸多边形，各块独立取纹理。 */
function flagstone(b: Builder, outline: readonly Spot[], y: number, joint: number, tint: Rgb, rand: () => number, depth = 0.045) {
  const inset = (amount: number): Spot[] => outline.map((p, i) => {
    const a = outline[(i + outline.length - 1) % outline.length], c = outline[(i + 1) % outline.length];
    const e = [p[0] - a[0], p[1] - a[1]], f = [c[0] - p[0], c[1] - p[1]];
    const le = Math.hypot(...e) || 1, lf = Math.hypot(...f) || 1;
    // 俯视逆时针时，边的左手侧朝内。
    const n = [e[1] / le, -e[0] / le], m = [f[1] / lf, -f[0] / lf];
    const k = amount / Math.max(0.35, 1 + n[0] * m[0] + n[1] * m[1]);
    return [p[0] + (n[0] + m[0]) * k, p[1] + (n[1] + m[1]) * k];
  });
  const rim = inset(joint), top = inset(joint + 0.007);
  // 太细的碎片收缝后会翻面，留给苔藓填。
  if (outline.some((p, i) => {
    const j = (i + 1) % outline.length;
    return (outline[j][0] - p[0]) * (top[j][0] - top[i][0]) + (outline[j][1] - p[1]) * (top[j][1] - top[i][1]) <= 0;
  })) return;
  const [u, v, turn] = [rand() * 3, rand() * 3, rand() < 0.5 ? 1 : 0];
  const map = ([x, z]: Spot): readonly [number, number] => (turn ? [x / 1.6 + u, z / 1.6 + v] : [z / 1.6 + u, -x / 1.6 + v]);
  const tilt = [(rand() - 0.5) * 0.004, (rand() - 0.5) * 0.004];
  const [cx, cz] = [outline[0][0], outline[0][1]];
  const level = ([x, z]: Spot) => y + (x - cx) * tilt[0] + (z - cz) * tilt[1];
  const face = top.map((p) => b.vertex("stone", p[0], level(p), p[1], 0, 1, 0, ...map(p), tint));
  for (let i = 1; i < face.length - 1; i += 1) b.triangle("stone", face[0], face[i], face[i + 1]);
  rim.forEach((p, i) => {
    const j = (i + 1) % rim.length;
    const q = rim[j];
    const l = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1;
    const nx = -(q[1] - p[1]) / l, nz = (q[0] - p[0]) / l;
    const ring = (s: Spot, h: number, ny: number, k: number) => b.vertex("stone", s[0], h, s[1], nx * (1 - ny), ny, nz * (1 - ny), ...map([s[0], s[1] + h]), shade(tint, k));
    // 倒角与侧壁都细过一个像素，法线与颜色必须处处相同，否则插值外推会闪出白点。
    const lower = [ring(p, level(p) - 0.005, 0.85, 0.8), ring(q, level(q) - 0.005, 0.85, 0.8)];
    const upper = [ring(top[j], level(top[j]), 0.85, 0.8), ring(top[i], level(top[i]), 0.85, 0.8)];
    b.triangle("stone", lower[0], lower[1], upper[0]);
    b.triangle("stone", lower[0], upper[0], upper[1]);
    if (!depth) return;
    const side = ([[p, depth], [q, depth], [q, 0.005], [p, 0.005]] as const).map(([at, down]) => ring(at, level(at) - down, 0.2, 0.3));
    b.triangle("stone", side[0], side[1], side[2]);
    b.triangle("stone", side[0], side[2], side[3]);
  });
}

const box4 = (x0: number, z0: number, x1: number, z1: number): Spot[] => [[x0, z1], [x1, z1], [x1, z0], [x0, z0]];
const stoneTint = (rand: () => number): Rgb => {
  const k = 0.82 + rand() * 0.3, warm = (rand() - 0.4) * 0.1;
  return [k * (1 + warm), k, k * (1 - warm * 1.3)];
};

/** 牙子砖：立砌的条砖一块接一块，顶面略高出地面。 */
function edging(b: Builder, points: readonly Spot[], rand: () => number, proud = 0.005, brick = 0.24) {
  for (let i = 1; i < points.length; i += 1) {
    const [a, c] = [points[i - 1], points[i]];
    const run = Math.hypot(c[0] - a[0], c[1] - a[1]);
    if (run < 0.05) continue;
    const count = Math.max(1, Math.round(run / brick));
    // 两侧地面不等高时砖要挨紧并做出端面，否则砖缝会漏光。
    const raised = proud > 0.006, joint = raised ? 0 : 0.004;
    const yaw = Math.atan2(-(c[1] - a[1]), c[0] - a[0]);
    b.place(a[0], 0, a[1], yaw, () => {
      for (let k = 0; k < count; k += 1) {
        const tone = 0.58 + rand() * 0.3, height = proud + 0.06 + (rand() - 0.5) * 0.004;
        b.box("cut", run / count - joint, height, 0.058, ((k + 0.5) * run) / count, height / 2 - 0.06, (rand() - 0.5) * 0.005, [tone, tone, tone * 0.98], raised ? "u" : "url");
      }
    });
  }
}

const isSide = (hall: HallSpec) => Math.abs(Math.sin(hall.yaw)) > 0.5;
/** 房屋台基轮廓外扩后的占地。 */
function footprint(hall: HallSpec, front: number, gable: number): Rect {
  const w = hallWidth(hall) / 2 + gable, d = hall.depth / 2 + front;
  const [hx, hz] = isSide(hall) ? [d, w] : [w, d];
  return [hall.x - hx, hall.z - hz, hall.x + hx, hall.z + hz];
}

const PLATFORM_OUT = 0.62;
const APRON = 0.62;
const CORES = [
  ...HALLS.map((hall) => footprint(hall, -0.25, 0)),
  [-GATE.bay / 2, GATE.z - GATE.depth / 2, GATE.bay / 2, GATE.z + GATE.depth / 2] as Rect,
];
const PLATFORMS = HALLS.map((hall) => footprint(hall, PLATFORM_OUT, GABLE + 0.06));
const APRONS = HALLS.map((hall) => footprint(hall, PLATFORM_OUT + APRON, GABLE + 0.06 + APRON));

/** 后园花池范围；四周留出走道。 */
export const GARDEN: Rect = [-15.6, -33.9, 15.6, -24.1];
const PITS = YARD_TREES.filter((tree) => !inside(GARDEN, tree.x, tree.z)).map(({ x, z, pit }): Rect => [x - pit / 2, z - pit / 2, x + pit / 2, z + pit / 2]);
const DRAINS: readonly Spot[] = [-1, 1].flatMap((s): Spot[] => [
  [s * 18.4, 28.5], [s * 12.7, 24.9], [s * 12.7, 12], [s * 12.7, 1.6], [s * 12.7, -12.5], [s * 17.9, -34.6],
]);
const DRAIN = 0.26;

const CROSS_HALF = 0.95;
/** 甬路：影壁四周、中轴与通往厢房的横路；树池压在横路上时，路面在树下放宽绕行。 */
const PATHS: readonly Rect[] = [
  [-4.9, FLOWER_GATE.z, 4.9, 36.2],
  [-PATH_HALF, 10.6, PATH_HALF, FLOWER_GATE.z], [-PATH_HALF, -14, PATH_HALF, 3.4],
  ...CROSS_PATHS.map((z): Rect => [-14, z - CROSS_HALF, 14, z + CROSS_HALF]),
  ...PITS.filter(([x0, z0, , z1]) => CROSS_PATHS.some((z) => z0 < z + CROSS_HALF && z1 > z - CROSS_HALF) && Math.abs(x0) < 14)
    .map(([x0, z0, x1, z1]): Rect => [x0 - 0.95, z0 - 0.95, x1 + 0.95, z1 + 0.95]),
];

type Kind = "none" | "path" | "apron" | "front" | "main" | "inner" | "rear" | "alley";
function kindAt(x: number, z: number): Kind {
  if (CORES.some((r) => inside(r, x, z)) || PITS.some((r) => inside(r, x, z)) || inside(GARDEN, x, z)) return "none";
  if (DRAINS.some(([dx, dz]) => Math.abs(x - dx) < DRAIN && Math.abs(z - dz) < DRAIN)) return "none";
  if (PATHS.some((r) => inside(r, x, z))) return "path";
  if (APRONS.some((r) => inside(r, x, z))) return "apron";
  if (z > FLOWER_GATE.z) return "front";
  if (Math.abs(x) > 15.6) return "alley";
  return z > 6 ? "main" : z > -19 ? "inner" : "rear";
}

const platformDistance: Field = (x, z) => PLATFORMS.reduce((best, r) => Math.min(best, rectDistance(r, x, z)), 9);
/** 院面起伏只有几毫米，陈设脚下保持水平；散水由台基向外找坡。 */
const yardY: Field = (x, z) => {
  const still = PROPS.reduce((k, prop) => Math.min(k, smoothstep(prop.radius, prop.radius + 0.7, Math.hypot(x - prop.x, z - prop.z))), 1);
  const dip = smoothstep(0.55, 0.78, fbm2(x * 0.23 + 9, z * 0.23 - 4, 2)) * 0.011;
  return ((noise2(x * 0.9, z * 0.9) - 0.75) * 0.006 - dip) * still + 0.035 * (1 - smoothstep(0, APRON, platformDistance(x, z)));
};
/** 踩踏处发白，墙根与背阴处返潮生苔。 */
function yardTone(x: number, z: number, worn: number): Rgb {
  const broad = fbm2(x * 0.32 + 5, z * 0.32, 3), patch = fbm2(x * 0.8 - 20, z * 0.8 + 3, 3);
  const damp = (1 - smoothstep(0.1, 1.1, platformDistance(x, z) + (patch - 0.5) * 1.4)) * 0.6;
  const moss = damp * smoothstep(0.42, 0.7, patch);
  const dry: Rgb = blend([0.86, 0.87, 0.88], [1.14, 1.1, 1.03], smoothstep(0.3, 0.7, broad));
  return blend(shade(dry, (0.97 + worn * 0.1) * (1 - damp * 0.24)), [0.6, 0.7, 0.46], moss * 0.6);
}

const STYLES: Record<Exclude<Kind, "none">, { part: Part; uv: Surface["uv"]; worn: number }> = {
  path: { part: "square", uv: planar(3.2, 0, 0.2, 0), worn: 1 },
  apron: { part: "strip", uv: planar(1.92), worn: 0 },
  front: { part: "strip", uv: planar(1.92), worn: 0.4 },
  main: { part: "strip", uv: planar(1.92, 45), worn: 0.4 },
  inner: { part: "strip", uv: planar(1.92, 90), worn: 0.4 },
  rear: { part: "strip", uv: planar(1.92), worn: 0.2 },
  alley: { part: "strip", uv: planar(1.92, 90), worn: 0.5 },
};

/** 找出两类铺地的交界线，连成尽量长的线段。 */
function borders(xs: readonly number[], zs: readonly number[], kinds: Kind[][], wanted: (a: Kind, c: Kind) => boolean): [Spot, Spot][] {
  const runs: [Spot, Spot][] = [];
  const walk = (lines: number, cells: number, test: (line: number, cell: number) => boolean, spot: (line: number, cell: number) => Spot) => {
    for (let line = 1; line < lines - 1; line += 1) {
      let from = -1;
      for (let cell = 1; cell <= cells; cell += 1) {
        const on = cell < cells && test(line, cell);
        if (on && from < 0) from = cell - 1;
        if (!on && from >= 0) { runs.push([spot(line, from), spot(line, cell - 1)]); from = -1; }
      }
    }
  };
  walk(xs.length, zs.length, (i, j) => wanted(kinds[i][j], kinds[i + 1][j]), (i, j) => [xs[i], zs[j]]);
  walk(zs.length, xs.length, (j, i) => wanted(kinds[i][j], kinds[i][j + 1]), (j, i) => [xs[i], zs[j]]);
  return runs;
}

/** 石雕沟漏：钱眼纹镂空，雨水由此入暗沟。 */
function drainCover(b: Builder, x: number, z: number) {
  const shape = new THREE.Shape();
  shape.moveTo(-0.27, -0.27).lineTo(0.27, -0.27).lineTo(0.27, 0.27).lineTo(-0.27, 0.27).closePath();
  shape.holes.push(new THREE.Path().moveTo(-0.032, -0.032).lineTo(-0.032, 0.032).lineTo(0.032, 0.032).lineTo(0.032, -0.032).closePath());
  for (let k = 0; k < 4; k += 1) {
    const at = (r: number, a: number) => new THREE.Vector2(Math.cos(a + (k * Math.PI) / 2) * r, Math.sin(a + (k * Math.PI) / 2) * r);
    const petal = new THREE.Path();
    const [p, q] = [at(0.19, 0.12), at(0.19, Math.PI / 2 - 0.12)];
    petal.moveTo(p.x, p.y);
    const mid = at(0.262, Math.PI / 4), low = at(0.075, Math.PI / 4);
    petal.quadraticCurveTo(mid.x, mid.y, q.x, q.y).quadraticCurveTo(low.x, low.y, p.x, p.y);
    shape.holes.push(petal);
  }
  const slab = new THREE.ExtrudeGeometry(shape, { depth: 0.07, bevelEnabled: false, curveSegments: 4 }).rotateX(-Math.PI / 2).translate(x, -0.066, z);
  b.geometry("stone", slab, [0.86, 0.87, 0.86], 1 / 1.6);
  // 盖下的砖砌沟井：四壁朝内，越深越暗。
  const [w, low, dark] = [0.26, -0.42, [0.16, 0.16, 0.15] as Rgb];
  for (let k = 0; k < 4; k += 1) {
    b.place(x, 0, z, (k * Math.PI) / 2, () => b.quad("brick", [-w, low, -w], [w, low, -w], [w, -0.06, -w], [-w, -0.06, -w], dark));
  }
  b.quad("brick", [x - w, low, z + w], [x + w, low, z + w], [x + w, low, z - w], [x - w, low, z - w], shade(dark, 0.4));
}

/** 后园小径中线。 */
const TRAILS: readonly (readonly Spot[])[] = [
  smoothLine([[-15.6, -27], [-12.2, -25.7], [-7.4, -25.9], [-3.4, -27.2], [-0.4, -29.2], [0.4, -30.8]]),
  smoothLine([[-1.3, -28.6], [0.6, -26.4], [4.2, -25.35], [8.6, -25.2], [12.2, -26.2], [15.6, -27.8]]),
];
const TRAIL_HALF = 0.58;
/** 石桌所在的卵石花街，北侧敞向走道。 */
const TERRACE = { x: 0.4, z: -32.6, radius: 2 } as const;

function smoothLine(points: readonly Spot[]): Spot[] {
  const curve = new THREE.CatmullRomCurve3(points.map(([x, z]) => new THREE.Vector3(x, 0, z)), false, "centripetal");
  return curve.getSpacedPoints(Math.round(curve.getLength() / 0.4)).map((p): Spot => [p.x, p.z]);
}
const lineDistance = (line: readonly Spot[], x: number, z: number) =>
  line.slice(1).reduce((best, q, i) => Math.min(best, segmentDistance(x, z, line[i][0], line[i][1], q[0], q[1])), Infinity);
const trailDistance: Field = (x, z) => Math.min(...TRAILS.map((line) => lineDistance(line, x, z))) - TRAIL_HALF;
const terraceField: Field = (x, z) => TERRACE.radius - Math.hypot(x - TERRACE.x, z - TERRACE.z);

const POND = pondOutline();
/** 池外为正、池内为负的距离。 */
const pondField: Field = (x, z) => {
  let odd = false;
  POND.forEach(([ax, az], i) => {
    const [bx, bz] = POND[(i + 1) % POND.length];
    if (az > z !== bz > z && x < ((bx - ax) * (z - az)) / (bz - az) + ax) odd = !odd;
  });
  const d = lineDistance([...POND, POND[0]], x, z);
  return odd ? -d : d;
};

/** 冰裂纹：反复用一条斜线切开最大的石块，直到大小合适；坐标为沿路与跨路距离。 */
function crackedIce(length: number, width: number, rand: () => number): Spot[][] {
  const queue: Spot[][] = [];
  for (let s = 0; s < length; s += 2) queue.push(box4(s, 0, Math.min(length, s + 2), width));
  const done: Spot[][] = [];
  const area = (p: Spot[]) => Math.abs(p.reduce((sum, [x, y], i) => sum + x * p[(i + 1) % p.length][1] - p[(i + 1) % p.length][0] * y, 0)) / 2;
  while (queue.length) {
    const p = queue.pop()!;
    if (area(p) < 0.1 + rand() * 0.16) { done.push(p); continue; }
    const c = p.reduce((s, [x, y]) => [s[0] + x / p.length, s[1] + y / p.length], [0, 0]);
    const edge = p.reduce((best, a, i) => {
      const q = p[(i + 1) % p.length], l = Math.hypot(q[0] - a[0], q[1] - a[1]);
      return l > best.l ? { l, a: Math.atan2(q[1] - a[1], q[0] - a[0]) } : best;
    }, { l: 0, a: 0 });
    // 大致横切最长边，才不会裂成细条。
    const angle = edge.a + Math.PI / 2 + (rand() - 0.5) * 1.25;
    const [nx, ny] = [Math.sin(angle), -Math.cos(angle)];
    const offset = nx * c[0] + ny * c[1] + (rand() - 0.5) * 0.16;
    for (const sign of [1, -1]) {
      const half = clip(p, (x, y) => sign * (nx * x + ny * y - offset));
      if (half.length > 2) queue.push(half.filter((v, i) => Math.hypot(v[0] - half[(i + 1) % half.length][0], v[1] - half[(i + 1) % half.length][1]) > 0.05));
    }
  }
  return done.filter((p) => p.length > 2);
}

function trail(b: Builder, line: readonly Spot[], blocked: Field, rand: () => number) {
  const step = Math.hypot(line[1][0] - line[0][0], line[1][1] - line[0][1]);
  const at = (s: number, t: number): Spot => {
    const f = Math.min(line.length - 1.0001, Math.max(0, s / step)), i = Math.floor(f);
    const [p, q] = [line[i], line[i + 1]];
    const smooth = (k: number) => {
      const [m, n] = [line[Math.max(0, k - 1)], line[Math.min(line.length - 1, k + 1)]];
      return Math.atan2(n[1] - m[1], n[0] - m[0]);
    };
    const angle = smooth(i) + (smooth(i + 1) - smooth(i)) * (f - i);
    return [p[0] + (q[0] - p[0]) * (f - i) - Math.sin(angle) * t, p[1] + (q[1] - p[1]) * (f - i) + Math.cos(angle) * t];
  };
  const length = step * (line.length - 1);
  for (const cell of crackedIce(length, TRAIL_HALF * 2, rand)) {
    const world = cell.map(([s, t]) => at(s, t - TRAIL_HALF)).reverse();
    if (cell.length < 3) continue;
    const signed = world.reduce((sum, p, i) => sum + p[0] * world[(i + 1) % world.length][1] - world[(i + 1) % world.length][0] * p[1], 0);
    const kept = clip(signed < 0 ? world : world.reverse(), blocked);
    if (kept.length > 2) flagstone(b, kept, 0.004 + rand() * 0.004, 0.009, stoneTint(rand), rand);
  }
  for (const side of [-1, 1]) {
    const edge = Array.from({ length: Math.ceil(length / 0.24) + 1 }, (_, k) => at(Math.min(length, k * 0.24), side * (TRAIL_HALF + 0.035)));
    for (let k = 1; k < edge.length; k += 1) {
      // 末一块砖裁短，正好抵住花街或另一条小径的边。
      const [p, q] = [blocked(...edge[k - 1]), blocked(...edge[k])];
      const cut = (from: Spot, to: Spot, t: number): Spot => [from[0] + (to[0] - from[0]) * t, from[1] + (to[1] - from[1]) * t];
      const a = p < 0 ? cut(edge[k], edge[k - 1], q / (q - p)) : edge[k - 1];
      const c = q < 0 ? cut(edge[k - 1], edge[k], p / (p - q)) : edge[k];
      if (Math.max(p, q) > 0 && inside(GARDEN, (a[0] + c[0]) / 2, (a[1] + c[1]) / 2, -0.05)) edging(b, [a, c], rand, 0.02);
    }
  }
}

/** uv.y 取这个值的地面画成卵石花街。 */
export const PEBBLES = 100;
/** 花池土面：小径与池岸处低平，中间堆出缓坡。uv = 苔藓、卵石权重。 */
const gardenY: Field = (x, z) => {
  const path = Math.min(trailDistance(x, z), -terraceField(x, z));
  const open = smoothstep(0.1, 1.6, path) * smoothstep(0, 1.3, Math.min(x - GARDEN[0], GARDEN[2] - x, z - GARDEN[1], GARDEN[3] - z)) * smoothstep(0.2, 1.4, pondField(x, z));
  const mound = 0.02 + 0.3 * fbm2(x * 0.42 + 3, z * 0.42, 3) + 0.035 * noise2(x * 2.3, z * 2.3);
  return -0.022 + 0.016 * smoothstep(0, 0.1, path) + mound * open;
};
/** 院内任意一点的地面高度：只有后园花池起坡，花草与母鸡按它落地。 */
export function yardHeight(x: number, z: number): number {
  const [x0, z0, x1, z1] = GARDEN;
  return x > x0 && x < x1 && z > z0 && z < z1 ? gardenY(x, z) : 0;
}

function buildGarden(stone: Builder, earth: Builder, rand: () => number) {
  const [x0, z0, x1, z1] = GARDEN;
  // 土面往牙子砖底下多伸几厘米，砖缝里才不会漏光。
  const under = 0.02;
  const xs = cuts(x0 - under, x1 + under, 0.32), zs = cuts(z0 - under, z1 + under, 0.32);
  const ground = (pebble: number): Surface => ({
    part: "plaster",
    y: pebble ? () => -0.004 : gardenY,
    color: (x, z) => shade([1, 1, 1], pebble ? 1 : 0.72 + 0.5 * fbm2(x * 0.7, z * 0.7 + 8, 3)),
    uv: (x, z) => {
      if (pebble) return [0, PEBBLES];
      const path = trailDistance(x, z);
      const grow = smoothstep(0.34, 0.66, fbm2(x * 0.75 + 31, z * 0.75, 4) + 0.14 * (1 - smoothstep(0, 1, path)));
      const roots = YARD_TREES.reduce((k, tree) => Math.min(k, smoothstep(0.5, 1.6, Math.hypot(x - tree.x, z - tree.z))), 1);
      return [grow * roots, 0];
    },
  });
  sheet(earth, xs, zs, ground(0), undefined, [pondField, (x, z) => 0.08 - terraceField(x, z)]);
  sheet(earth, xs, zs, ground(1), undefined, [terraceField]);
  const offTerrace: Field = (x, z) => -terraceField(x, z) - 0.05;
  trail(stone, TRAILS[0], offTerrace, rand);
  trail(stone, TRAILS[1], (x, z) => lineDistance(TRAILS[0], x, z) - TRAIL_HALF - 0.05, rand);
  const ring = Array.from({ length: 52 }, (_, i): Spot => [TERRACE.x + Math.cos((i / 51) * 6.2832) * 2.03, TERRACE.z + Math.sin((i / 51) * 6.2832) * 2.03]);
  for (let i = 1; i < ring.length; i += 1) if (ring[i][1] > z0 + 0.05 && ring[i - 1][1] > z0 + 0.05) edging(stone, [ring[i - 1], ring[i]], rand, 0.01);
  // 花池边：两层立砖，小径与花街进出处断开。
  const rim = (a: Spot, c: Spot) => {
    const run = Math.hypot(c[0] - a[0], c[1] - a[1]), count = Math.round(run / 0.24);
    for (let k = 0; k < count; k += 1) {
      const p: Spot = [a[0] + ((c[0] - a[0]) * k) / count, a[1] + ((c[1] - a[1]) * k) / count];
      const q: Spot = [a[0] + ((c[0] - a[0]) * (k + 1)) / count, a[1] + ((c[1] - a[1]) * (k + 1)) / count];
      const open = Math.min(trailDistance(p[0], p[1]), trailDistance(q[0], q[1]), -terraceField(p[0], p[1])) < 0.02;
      edging(stone, [p, q], rand, open ? 0.007 : 0.085);
    }
  };
  rim([x0, z0], [x1, z0]);
  rim([x1, z0], [x1, z1]);
  rim([x1, z1], [x0, z1]);
  rim([x0, z1], [x0, z0]);
}

/** 返回两组几何：砖石构件用合院材质，泥土苔藓由地面专用材质着色。 */
export function buildPaving(): { stone: Builder; earth: Builder } {
  const stone = new Builder(), earth = new Builder();
  const rand = seeded(616);
  const rects = [...CORES, ...PITS, GARDEN, ...PATHS, ...APRONS, ...DRAINS.map(([x, z]): Rect => [x - DRAIN, z - DRAIN, x + DRAIN, z + DRAIN])];
  const xs = cuts(-19.8, 19.8, 0.9, [...rects.flatMap((r) => [r[0], r[2]]), -15.6, 15.6]);
  const zs = cuts(-41.2, 41.2, 0.9, [...rects.flatMap((r) => [r[1], r[3]]), FLOWER_GATE.z, 6, -19]);
  const kinds: Kind[][] = xs.map((x, i) => zs.map((z, j) => (i && j ? kindAt((x + xs[i - 1]) / 2, (z + zs[j - 1]) / 2) : "none")));
  for (const [kind, style] of Object.entries(STYLES)) {
    sheet(stone, xs, zs, { part: style.part, y: yardY, color: (x, z) => yardTone(x, z, style.worn), uv: style.uv }, (i, j) => kinds[i][j] === kind);
  }
  const laid = (a: Kind, c: Kind, kind: Kind) => (a === kind) !== (c === kind) && a !== "none" && c !== "none";
  for (const run of borders(xs, zs, kinds, (a, c) => laid(a, c, "path") || laid(a, c, "apron"))) edging(stone, run, rand);
  for (const [x, z] of DRAINS) drainCover(stone, x, z);
  for (const [x0, z0, x1, z1] of PITS) {
    // 四边首尾相错半砖，转角才砌得严。
    const w = 0.029;
    for (const side of [[[x0 - w, z0], [x1 - w, z0]], [[x1, z0 - w], [x1, z1 - w]], [[x1 + w, z1], [x0 + w, z1]], [[x0, z1 + w], [x0, z0 + w]]] as const) edging(stone, side, rand, 0.055);
    sheet(earth, cuts(x0, x1, 0.27), cuts(z0, z1, 0.27), {
      part: "plaster",
      y: (x, z) => -0.018 + 0.06 * smoothstep(0, 0.7, Math.min(x - x0, x1 - x, z - z0, z1 - z)) + 0.025 * noise2(x * 5, z * 5),
      color: (x, z) => shade([1, 1, 1], 0.7 + 0.45 * noise2(x * 2, z * 2)),
      uv: (x, z) => [smoothstep(0.5, 0.8, fbm2(x * 1.3 + 7, z * 1.3, 2)) * 0.8, 0],
    });
  }
  // 房屋占地下垫一层土，台基接缝处才不会看穿到天上。
  for (const [x0, z0, x1, z1] of CORES) {
    sheet(earth, cuts(x0, x1, 6), cuts(z0, z1, 6), { part: "plaster", y: () => -0.05, color: () => [0.5, 0.5, 0.5], uv: () => [0, 0] });
  }
  buildGarden(stone, earth, rand);
  return { stone, earth };
}

/** 街巷范围：门前胡同与东、西、北三面夹道。 */
export const LANES = { street: 45, side: 26, north: -46.65 } as const;
const COURT: Rect = [-6.2, 41.2, 6.2, 44.83];
const ROAD = { z0: 44.97, z1: 47.43 } as const;
/** 路缘石半宽，夹在石路与砖面之间。 */
const KERB = 0.07;
const GUTTER = { z0: 49.16, z1: 49.62 } as const;

const laneY: Field = (x, z) => (fbm2(x * 0.45, z * 0.45 + 60, 3) - 0.62) * 0.05;
/** 夯土黄灰，路心踩得发亮，墙根落叶积尘偏深。 */
const DUST: Rgb = [1.86, 1.88, 1.9];
const dustTone = (x: number, z: number): Rgb => shade(DUST, 0.72 + 0.62 * fbm2(x * 0.35 + 2, z * 0.35, 4));

/** 浮土漫到砖面上的宽度；uv.y 记到砖面边缘的相对距离，保持线性才能与裁切线对齐。 */
const FRINGE = 0.42;
/** 砖面与夯土的分界参差不齐；band 为到砖面边缘的距离，正值在砖面内。 */
function brokenPaving(stone: Builder, earth: Builder, xs: number[], zs: number[], band: Field, degrees: number, skip?: (x: number, z: number) => boolean) {
  const brick: Field = (x, z) => band(x, z) + (fbm2(x * 1.6 + 13, z * 1.6, 4) - 0.5) * 1.7 - 1.3 * smoothstep(0.66, 0.78, fbm2(x * 0.8 - 9, z * 0.8 + 2, 3));
  const keep = (i: number, j: number) => !skip?.((xs[i] + xs[i - 1]) / 2, (zs[j] + zs[j - 1]) / 2);
  // 砖面整格铺到夯土底下，浮土打散的地方才总有砖垫着。
  sheet(stone, xs, zs, {
    part: "strip", y: laneY, uv: planar(1.92, degrees),
    color: (x, z) => blend(yardTone(x, z, 0.7), [1.02, 0.96, 0.85], 0.8 * (1 - smoothstep(0, 0.8, brick(x, z)))),
  }, (i, j) => keep(i, j) && [xs[i - 1], xs[i]].some((x) => [zs[j - 1], zs[j]].some((z) => brick(x, z) > 0)));
  sheet(earth, xs, zs, {
    part: "plaster", color: dustTone,
    y: (x, z) => laneY(x, z) + 0.013,
    uv: (x, z) => [smoothstep(0.58, 0.8, fbm2(x * 0.7 + 50, z * 0.7, 3)) * 0.55, -brick(x, z) / FRINGE],
  }, keep, [(x, z) => FRINGE - brick(x, z)]);
}

/** 条石路面：每块长短不一，顺路方向错缝；路心的石缝填满灰土，不必做侧壁。 */
function slabRows(b: Builder, [x0, z0, x1, z1]: Rect, rows: number, length: number, rand: () => number, wall = 0) {
  const depth = (z1 - z0) / rows;
  for (let r = 0; r < rows; r += 1) {
    for (let x = x0 - rand() * length * 0.8; x < x1 - 0.12;) {
      const next = Math.min(x1, x + length * (0.7 + rand() * 0.6));
      const from = Math.max(x0, x), to = x1 - next < 0.2 ? x1 : next;
      if (to - from > 0.12) flagstone(b, box4(from, z0 + r * depth, to, z0 + (r + 1) * depth), -0.002 + rand() * 0.005, 0.005, stoneTint(rand), rand, wall);
      x = to;
    }
  }
}

/** 胡同与夹道的路面、路缘石和明沟。 */
export function buildLanes(): { stone: Builder; earth: Builder } {
  const stone = new Builder(), earth = new Builder();
  const rand = seeded(909);
  const { street, side, north } = LANES;
  const slabs: Rect[] = [COURT, [-street, ROAD.z0, street, ROAD.z1]];
  const paved: Rect[] = [COURT, [-street, ROAD.z0 - KERB * 2, street, ROAD.z1 + KERB * 2]];
  const xs = cuts(-street, street, 0.7, [COURT[0], COURT[2], -19.8, 19.8, -side, side]);
  const zs = cuts(COURT[1], STREET.z1 + 0.2, 0.42, [ROAD.z0 - KERB * 2, ROAD.z1 + KERB * 2, GUTTER.z0, GUTTER.z1]);
  const covered = (x: number, z: number) => paved.some((r) => inside(r, x, z)) || (z > GUTTER.z0 && z < GUTTER.z1);
  brokenPaving(stone, earth, xs, zs, (x, z) => {
    const foot = Math.abs(x) < 20 ? 43.1 - z : -1;
    return Math.max(foot, 2.9 - Math.abs(z - (ROAD.z0 + ROAD.z1) / 2), z > GUTTER.z1 ? -0.3 : -2);
  }, 0, covered);
  for (const r of paved) {
    sheet(earth, cuts(r[0], r[2], 1.5), cuts(r[1], r[3], 1.5), { part: "plaster", y: () => -0.013, color: (x, z) => shade(dustTone(x, z), 0.62), uv: () => [0.3, 0] });
  }
  slabRows(stone, COURT, 6, 1.35, rand);
  slabRows(stone, slabs[1], 4, 1.15, rand);
  // 路缘石压住石路与砖面的接缝。
  for (const z of [ROAD.z0 - KERB, ROAD.z1 + KERB]) slabRows(stone, [-street, z - KERB, street, z + KERB], 1, 0.9, rand, 0.05);
  for (const x of [COURT[0], COURT[2]]) edging(stone, [[x, COURT[1]], [x, COURT[3]]], rand, 0.008);
  gutter(stone, rand);
  const walkway = (half: number, centre: number): Field => (x) => Math.max(20.75 - Math.abs(x), half - Math.abs(Math.abs(x) - centre));
  const lengthwise = cuts(north, COURT[1], 0.62);
  for (const s of [-1, 1]) {
    const across = s > 0 ? cuts(19.8, side + 0.2, 0.45) : cuts(-side - 0.2, -19.8, 0.45);
    brokenPaving(stone, earth, across, lengthwise, walkway(1.25, 23.3), 90);
  }
  brokenPaving(stone, earth, cuts(-19.8, 19.8, 0.62), cuts(north - 0.2, -41.2, 0.45), (_, z) => Math.max(z + 42.4, 1 - Math.abs(z + 44.3)), 0);
  return { stone, earth };
}

/** 明沟：两侧条石夹一道石底，过门处盖石板。 */
function gutter(b: Builder, rand: () => number) {
  const { street } = LANES;
  const { z0, z1 } = GUTTER;
  for (const z of [z0 + 0.06, z1 - 0.06]) {
    for (let x = -street; x < street;) {
      const next = Math.min(street, x + 0.8 + rand() * 0.5);
      b.box("stone", next - x - 0.006, 0.24, 0.13, (x + next) / 2, -0.105 + rand() * 0.008, z, stoneTint(rand), "u");
      x = next;
    }
  }
  const [low, a, c] = [-0.15, z0 + 0.1, z1 - 0.1];
  b.quad("stone", [-street, low, c], [street, low, c], [street, low, a], [-street, low, a], [0.36, 0.36, 0.31]);
  for (let x = -street + 3; x < street; x += 5.2 + rand() * 9) {
    for (let k = 0; k < 3; k += 1) flagstone(b, box4(x + k * 0.46, z0 - 0.04, x + (k + 1) * 0.46, z1 + 0.04), 0.036 + rand() * 0.005, 0.005, stoneTint(rand), rand, 0.03);
  }
}
