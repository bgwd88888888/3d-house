/**
 * 广亮大门：门扇装在中柱缝，前后各半间敞廊；墀头、抱鼓石与雀替都是真实浮雕。
 * 局部坐标以大门中心为原点，+Z 朝胡同；前后两半结构相同，转 180° 复用。
 */
import * as THREE from "three";
import { seeded } from "@/lib/cottage/random";
import { Builder, PAINT, type Part, type Rgb } from "@/lib/courtyard/builder";
import { DECO_ROWS } from "@/lib/courtyard/decoration";
import { GATE, LIONS } from "@/lib/courtyard/layout";
import { BUD, curl, flower, leaflet, PEONY, pose, shade, sheet, stud, vine } from "@/lib/courtyard/plaque";
import { rafters, roofTop, tileRoof, type RoofSpec } from "@/lib/courtyard/roof";

type Vec3 = [number, number, number];
const WHITE: Rgb = [1, 1, 1];
const TAU = Math.PI * 2;
const BLUESTONE: Rgb = [1.02, 1.03, 1];
/** 敞廊里照不到天光，阳光从地面反上来的那份暖光直接算进顶点色。 */
const BOUNCE: Rgb = [1.5, 1.38, 1.22];
/** 黄铜底色偏橙，乘上这个系数拉回旧铜的黄。 */
const BRASS: Rgb = [1.02, 1.22, 1.9];

/** 倒棱的方料：石活、槛框的棱线要能接住高光。 */
export function dressed(b: Builder, part: Part, w: number, h: number, d: number, x: number, y: number, z: number, color: Rgb = WHITE, bevel = 0.01) {
  const H = [w / 2, h / 2, d / 2];
  const spot = (axis: number, value: number, p: number, q: number): Vec3 => {
    const out: Vec3 = [0, 0, 0];
    out[axis] = value; out[(axis + 1) % 3] = p; out[(axis + 2) % 3] = q;
    return out;
  };
  const facet = (points: Vec3[], uv?: readonly [number, number, number, number]) => {
    const [p, q, r] = points.map((v) => new THREE.Vector3(...v));
    if (q.sub(p).cross(r.sub(p)).dot(p) < 0) points.reverse();
    if (points.length === 4) return b.quad(part, points[0], points[1], points[2], points[3], color, uv);
    const n = p.set(...points[0]).add(q.set(...points[1])).add(r.set(...points[2])).normalize();
    const [i, j, k] = points.map((v) => b.vertex(part, ...v, n.x, n.y, n.z, v[0], v[1], color));
    b.triangle(part, i, j, k);
  };
  const shift = (x * 0.73 + y * 1.9 + z * 0.61) % 1;
  b.within(pose(x, y, z), () => {
    for (let a = 0; a < 3; a += 1) {
      const [p, q] = [H[(a + 1) % 3] - bevel, H[(a + 2) % 3] - bevel];
      for (const s of [-1, 1]) {
        facet([spot(a, s * H[a], -p, -q), spot(a, s * H[a], p, -q), spot(a, s * H[a], p, q), spot(a, s * H[a], -p, q)],
          [shift, shift, shift + (s > 0 ? p : q) * 1.25, shift + (s > 0 ? q : p) * 1.25]);
        for (const t of [-1, 1]) {
          facet([spot(a, bevel - H[a], s * (p + bevel), t * q), spot(a, H[a] - bevel, s * (p + bevel), t * q), spot(a, H[a] - bevel, s * p, t * (q + bevel)), spot(a, bevel - H[a], s * p, t * (q + bevel))]);
          if (a === 0) for (const k of [-1, 1]) facet([[k * H[0], s * p, t * q], [k * (H[0] - bevel), s * H[1], t * q], [k * (H[0] - bevel), s * p, t * H[2]]]);
        }
      }
    }
  });
}

/** 矩形截面逐层收放的石座；profile 自下而上为 [宽, 深, 高度]。 */
function plinth(b: Builder, profile: readonly (readonly [number, number, number])[], color: Rgb, chiselled = false) {
  const plain = [0.37, 0.61, 0.37, 0.61] as const;
  for (let i = 1; i < profile.length; i += 1) {
    const [w0, d0, y0] = profile[i - 1], [w1, d1, y1] = profile[i];
    for (let k = 0; k < 4; k += 1) {
      const [p0, q0, p1, q1] = k % 2 ? [d0, w0, d1, w1] : [w0, d0, w1, d1];
      b.within(pose(0, 0, 0, 0, (k * Math.PI) / 2), () => b.quad("stone", [-p0 / 2, y0, q0 / 2], [p0 / 2, y0, q0 / 2], [p1 / 2, y1, q1 / 2], [-p1 / 2, y1, q1 / 2], color, chiselled ? [k * 0.21, y0 / 1.6, k * 0.21 + p0 / 1.6, y1 / 1.6] : plain));
    }
  }
  const [w, d, y] = profile[profile.length - 1];
  b.quad("stone", [-w / 2, y, d / 2], [w / 2, y, d / 2], [w / 2, y, -d / 2], [-w / 2, y, -d / 2], color, plain);
}

/** 蹲在石座上的小石狮，由门前石狮的模型缩制，与大狮共用材质。 */
export type Cub = { x: number; y: number; z: number; scale: number };
/** 比例为 1 的抱鼓石，顶上狮座的高度。 */
export const DRUM_SEAT = 0.836;

/** 抱鼓石：须弥座、荷叶托、鼓身与顶上的狮座；鼓面朝 ±X，k 为整体比例。 */
export function drumStone(b: Builder, k: number, c: Rgb = BLUESTONE) {
  b.within(new THREE.Matrix4().makeScale(k, k, k), () => {
    plinth(b, [[0.31, 0.66, 0], [0.31, 0.66, 0.055], [0.27, 0.6, 0.085], [0.235, 0.55, 0.1], [0.235, 0.55, 0.175], [0.27, 0.6, 0.2], [0.3, 0.64, 0.215], [0.3, 0.64, 0.28]], c);
    const drum = (r: number, t: number, y: number, z: number, sides: number) => b.within(pose(0, y, z, 0, 0, -Math.PI / 2), () => {
      const rim = [[r * 0.93, -t / 2], [r, -t / 2 + 0.016], [r * 1.025, 0], [r, t / 2 - 0.016], [r * 0.93, t / 2]];
      for (let i = 1; i < rim.length; i += 1) {
        const [[r0, y0], [r1, y1]] = [rim[i - 1], rim[i]];
        sheet(b, "stone", sides, 1, (u, v) => { const d = r0 + (r1 - r0) * v; return [Math.sin(u * TAU) * d, y0 + (y1 - y0) * v, Math.cos(u * TAU) * d]; }, c);
      }
    });
    drum(0.235, 0.19, 0.575, 0, 32);
    for (const z of [-0.19, 0.19]) drum(0.062, 0.2, 0.333, z, 14);
    b.box("stone", 0.17, 0.1, 0.32, 0, 0.32, 0, shade(c, 0.8));
    for (const s of [-1, 1]) {
      b.within(pose(s * 0.095, 0.575, 0, 0, (s * Math.PI) / 2), () => {
        // 鼓面外圈起棱，圈内落地起一朵宝相花。
        const face = [[0.2186, 0], [0.206, 0.012], [0.192, 0.012], [0.184, -0.006], [0, -0.006]];
        for (let i = 1; i < face.length; i += 1) {
          const [[r0, z0], [r1, z1]] = [face[i - 1], face[i]];
          sheet(b, "stone", 32, 1, (u, v) => { const d = r0 + (r1 - r0) * v; return [Math.cos(u * TAU) * d, Math.sin(u * TAU) * d, z0 + (z1 - z0) * v]; }, i === 4 ? shade(c, 0.5) : c);
        }
        flower(b, "stone", 0, 0, -0.008, 0.112, 0.036, c, k > 0.8 ? PEONY : BUD);
        for (let i = 0; i < 7; i += 1) leaflet(b, "stone", Math.cos((i / 7) * TAU) * 0.085, Math.sin((i / 7) * TAU) * 0.085, -0.007, (i / 7) * TAU + 0.2, 0.094, 0.042, 0.016, c, 0.25);
        for (const z of [-0.19, 0.19]) flower(b, "stone", -s * z, -0.242, 0.006, 0.046, 0.012, c, BUD);
      });
      // 座面搭一方锦袱，尖角垂到束腰。
      b.within(pose(s * 0.1505, 0.28, 0, 0, (s * Math.PI) / 2), () => {
        const cloth = (u: number, v: number): Vec3 => [(u - 0.5) * 0.44 * (1 - v), -v * 0.19, 0.004 + 0.004 * Math.sin(v * Math.PI)];
        sheet(b, "stone", 6, 5, (u, v) => cloth(u, 1 - v), (u, v) => shade(c, v < 0.1 || u < 0.1 || u > 0.9 ? 1 : 0.72));
        flower(b, "stone", 0, -0.055, 0.006, 0.042, 0.014, c, BUD);
        for (const d of [-1, 1]) leaflet(b, "stone", d * 0.04, -0.045, 0.006, d > 0 ? -0.15 : Math.PI + 0.15, 0.09, 0.022, 0.01, c);
      });
      const nails = k > 0.8 ? 24 : 16;
      for (let i = 0; i < nails; i += 1) {
        const a = (i / nails) * TAU;
        b.within(pose(s * 0.066, 0.575 + Math.sin(a) * 0.236, Math.cos(a) * 0.236, -a), () => stud(b, "stone", 0, 0, 0, 0.0085, c, 5, 2));
      }
    }
    dressed(b, "stone", 0.15, 0.06, 0.25, 0, DRUM_SEAT - 0.03, 0, c, 0.012);
  });
}

/** 踏跺：逐级条石与两侧垂带，自 z0 向 +Z 落到地面。 */
export function stairs(b: Builder, half: number, base: number, risers: number, z0: number, tread: number, seed: number) {
  const rand = seeded(seed);
  const h = base / risers;
  const inner = half - 0.17;
  for (let i = 0; i < risers - 1; i += 1) {
    const cuts = [-inner, -inner * (0.25 + rand() * 0.25), inner * (0.25 + rand() * 0.25), inner];
    for (let c = 1; c < cuts.length; c += 1) {
      const w = cuts[c] - cuts[c - 1];
      dressed(b, "stone", w - 0.004, h + 0.02, tread + 0.05, (cuts[c] + cuts[c - 1]) / 2, base - h * (i + 1.5) - 0.01, z0 + tread * (i + 0.5) - 0.02, shade(WHITE, 0.84 + rand() * 0.2), 0.014);
    }
  }
  const end = z0 + tread * (risers - 1) + 0.16;
  for (const s of [-1, 1]) {
    const x = s * half;
    b.slab("stone", [[z0, base - 0.17], [z0, base], [z0 + 0.03, base], [end, 0.045], [end, 0], [end - 0.36, 0]], x - 0.17, x + 0.17, shade(WHITE, 0.95));
    b.slab("stone", [[z0, 0], [z0, base - 0.16], [end - 0.34, 0]], x - 0.145, x + 0.145, shade(WHITE, 0.72));
  }
}

/** 贴彩画的枋：前后两面取图集中的一行，底面刷绿。 */
export function decoBeam(b: Builder, length: number, h: number, d: number, y: number, z: number, row: keyof typeof DECO_ROWS) {
  const [v0, v1] = DECO_ROWS[row];
  const x = length / 2, y0 = y - h / 2, y1 = y + h / 2;
  b.quad("deco", [-x, y0, z + d / 2], [x, y0, z + d / 2], [x, y1, z + d / 2], [-x, y1, z + d / 2], WHITE, [0, v0, 1, v1]);
  b.quad("deco", [x, y0, z - d / 2], [-x, y0, z - d / 2], [-x, y1, z - d / 2], [x, y1, z - d / 2], WHITE, [0, v0, 1, v1]);
  b.box("paint", length, h, d, 0, y, z, PAINT.green, "fblr");
}

/** 雀替：顶边贴枋底、根部贴柱，自原点向 +X 伸出；两面起卷草。 */
export function sparrow(b: Builder, length: number, h: number, t: number) {
  const drop = (u: number) => h * Math.max(0, 1 - u) ** 0.9 * (0.86 + 0.14 * Math.cos(u * Math.PI * 5)) + 0.035;
  const ground = (u: number, v: number): Rgb => (v < 0.1 || u > 0.97 ? PAINT.gold : v < 0.3 ? PAINT.green : PAINT.blue);
  sheet(b, "paint", 14, 5, (u, v) => [u * length, -drop(u) * (1 - v), t / 2], ground);
  sheet(b, "paint", 14, 5, (u, v) => [(1 - u) * length, -drop(1 - u) * (1 - v), -t / 2], (u, v) => ground(1 - u, v));
  sheet(b, "paint", 16, 1, (u, v) => [u * length, -drop(u), (v - 0.5) * t], PAINT.gold);
  const scrolls = [[0.17, 0.46, 0.3, 2.6, 1.5], [0.42, 0.36, 0.22, 2.4, -1.4], [0.64, 0.24, 0.15, 2.6, 1.3], [0.82, 0.16, 0.09, 2.4, -1.2]];
  for (const back of [false, true]) {
    b.within(back ? pose(length, 0, -t / 2, 0, Math.PI) : pose(0, 0, t / 2), () => {
      const flip = (p: readonly [number, number]) => [back ? length - p[0] : p[0], p[1]] as const;
      for (const [x, y, r, start, turns] of scrolls) {
        const path = curl(x * length, -y * h, r * h, start, turns);
        // 茎宽随卷径收细，否则卷心处自相重叠。
        const stem = 0.002 + r * h * 0.085;
        vine(b, "paint", (s) => flip(path(s)), stem, stem * 1.2, PAINT.gold, h > 0.35 ? 22 : 14);
        for (const [dx, a] of [[0.05, 0.9], [-0.02, -0.5]]) {
          const [px, py] = flip([(x + dx) * length, -y * h + r * h * 0.7 * Math.sign(a)]);
          leaflet(b, "paint", px, py, 0.001, back ? Math.PI - a : a, r * h * 0.85, r * h * 0.24, 0.003 + r * h * 0.09, PAINT.gold);
        }
      }
      vine(b, "paint", (s) => flip([0.02 + s * length * 0.9, -drop(s) * 0.76 + 0.02 * Math.sin(s * 19)]), 0.011, 0.013, PAINT.gold, 16);
    });
  }
}

/** 铺首衔环：兽面在极坐标上起伏，外圈一周鬃毛，鼻下衔铜环。 */
export function knocker(b: Builder, nu = 56, nv = 10) {
  const R = 0.128;
  sheet(b, "metal", nu, nv, (u, v) => {
    const a = u * TAU, d = 1 - v;
    const mane = Math.abs(Math.cos(a * 7));
    const [px, y] = [Math.cos(a) * d, Math.sin(a) * d];
    const x = Math.abs(px);
    const bump = (cx: number, cy: number, r: number, k: number) => k * Math.exp(-(((x - cx) ** 2 + (y - cy) ** 2) / (r * r)));
    const skull = 0.4 + 0.24 * Math.sqrt(Math.max(0, 1 - (d / 0.83) ** 2)) + bump(0.3, 0.2, 0.13, 0.34) - bump(0.3, 0.2, 0.05, 0.2)
      + bump(0, -0.12, 0.17, 0.42) + bump(0.34, 0.45, 0.14, 0.24) + bump(0.42, -0.2, 0.18, 0.2) - bump(0.16, -0.46, 0.12, 0.3) - bump(0, -0.5, 0.1, 0.24);
    const h = d > 0.8 ? 0.34 * Math.min(1, (1 - d) * 9) * (0.55 + 0.45 * mane) : skull;
    const reach = R * (1 + (d > 0.8 ? 0.09 * (mane - 0.5) : 0));
    return [px * reach, y * reach, h * 0.052];
  }, BRASS);
  b.within(pose(0, -0.125, 0.05, -0.16), () => b.geometry("metal", new THREE.TorusGeometry(0.085, 0.0095, 6, 22), BRASS));
}

const HALF = GATE.depth / 2;
const TOP = GATE.base + GATE.column;
/** 山墙里外皮、墀头前脸、台明边。 */
const INNER = GATE.bay / 2 - 0.03;
const OUTER = 2.6;
const FACE = HALF + 0.55;
const EDGE = HALF + 0.75;
const GATE_ROOF: RoofSpec = { x0: -2.7, x1: 2.7, front: 4.25, back: 4.25, half: HALF, plateY: TOP + 0.69, style: "tong", ridge: "qing" };
const purlinY = (z: number) => roofTop(GATE_ROOF, z) - 0.4;
const RED = PAINT.red;
/** 门扇、走马板深在廊内，漆色提亮后才与外檐的朱红一致。 */
const DOOR_RED: Rgb = [0.37, 0.05, 0.029];
const FRAME = shade(DOOR_RED, 0.82);
const warm = (k: number): Rgb => shade(BOUNCE, k);

/** 墀头：盘头逐层挑出，上承前倾的戗檐砖雕，下挂垫花。 */
function gableHead(b: Builder, s: 1 | -1) {
  const [x0, x1] = s > 0 ? [INNER, OUTER] : [-OUTER, -INNER];
  const x = (x0 + x1) / 2, w = x1 - x0, z = FACE;
  dressed(b, "stone", w + 0.012, 1.08, 0.14, x, GATE.base + 0.54, z - 0.062, shade(WHITE, 0.94), 0.012);
  dressed(b, "stone", w + 0.024, 0.13, 0.5, x, GATE.base + 1.145, z - 0.236, WHITE, 0.012);
  b.slab("cut", [
    [z, 3.6], [z + 0.04, 3.6], [z + 0.04, 3.655], [z + 0.012, 3.665], [z + 0.05, 3.7], [z + 0.095, 3.74], [z + 0.095, 3.765],
    [z + 0.07, 3.775], [z + 0.12, 3.805], [z + 0.165, 3.85], [z + 0.165, 3.895], [z + 0.2, 3.895], [z + 0.2, 3.955], [z + 0.235, 3.955], [z + 0.235, 4.01], [z, 4.01],
  ], x0 - 0.006, x1, shade(WHITE, 1.05));
  const top = (a: number) => roofTop(GATE_ROOF, a) - 0.11;
  b.slab("cut", [[z, 4.01], [z + 0.2, 4.01], [z + 0.45, 4.56], [z + 0.45, top(z + 0.45)], [z, top(z)]], x0, x1);
  b.box("paint", OUTER + 0.08 - INNER, 0.07, 0.07, (s * (INNER + OUTER + 0.08)) / 2, roofTop(GATE_ROOF, 4.25) - 0.064, 4.195, RED);
  const carved: Rgb = [1.25, 1.25, 1.24];
  b.within(pose(x, 4.285, z + 0.326, Math.atan2(0.25, 0.55)), () => {
    b.quad("cut", [-w / 2, -0.29, 0], [w / 2, -0.29, 0], [w / 2, 0.29, 0], [-w / 2, 0.29, 0], shade(WHITE, 0.55), [0.37, 0.61, 0.37, 0.61]);
    for (const f of [-1, 1]) {
      dressed(b, "cut", w, 0.034, 0.05, 0, f * 0.273, 0.025, WHITE, 0.008);
      dressed(b, "cut", 0.034, 0.512, 0.05, f * (w / 2 - 0.017), 0, 0.025, WHITE, 0.008);
    }
    // 折枝牡丹：主花居中，阔叶铺满四周，两枝花苞分居对角。
    for (const [px, py, k] of [[-0.152, -0.168, -1], [0.152, 0.176, 1]]) {
      vine(b, "cut", (t) => [px * t + k * 0.05 * Math.sin(t * Math.PI), py * t - k * 0.04 * Math.sin(t * Math.PI)], 0.009, 0.014, carved, 8);
      for (const [a, l] of [[2.3, 0.085], [-0.75, 0.085]]) leaflet(b, "cut", px, py, 0.001, a, l, 0.034, 0.02, carved, 0.2);
      flower(b, "cut", px, py, 0.004, 0.058, 0.044, carved, BUD);
      vine(b, "cut", curl(-px * 0.98, py * 1.04, 0.05, k > 0 ? -0.6 : 2.5, 1.25), 0.01, 0.016, carved, 14);
    }
    for (const [a, l, bend] of [[0.08, 0.15, -0.3], [1.7, 0.16, 0.3], [2.35, 0.15, -0.3], [3.05, 0.14, 0.35], [3.9, 0.1, 0.3], [4.75, 0.17, -0.3], [5.45, 0.16, 0.3], [0.8, 0.1, 0.25]]) {
      leaflet(b, "cut", Math.cos(a) * 0.085, 0.01 + Math.sin(a) * 0.085, 0.002, a, l, l * 0.4, 0.03, carved, bend);
    }
    flower(b, "cut", 0, 0.01, 0.006, 0.142, 0.07, carved);
  });
  // 垫花：缎带系住一束下垂的花叶，贴在荷叶墩下。
  b.within(pose(x, 3.33, z), () => {
    vine(b, "cut", (t) => [(t - 0.5) * 0.42, 0.235 - 0.09 * Math.sin(t * Math.PI)], 0.013, 0.018, carved, 14);
    for (const f of [-1, 1]) {
      vine(b, "cut", curl(f * 0.175, 0.2, 0.036, f > 0 ? 2.4 : 0.7, -f * 1.3), 0.009, 0.014, carved, 12);
      flower(b, "cut", f * 0.115, 0.07, 0.002, 0.042, 0.034, carved, BUD);
      leaflet(b, "cut", f * 0.045, 0.04, 0.001, f > 0 ? -0.5 : Math.PI + 0.5, 0.15, 0.052, 0.024, carved, -f * 0.3);
      leaflet(b, "cut", f * 0.03, 0.01, 0.001, f > 0 ? -1.12 : Math.PI + 1.12, 0.19, 0.058, 0.026, carved, f * 0.2);
    }
    leaflet(b, "cut", 0, 0.0, 0.002, -Math.PI / 2, 0.25, 0.062, 0.03, carved);
    flower(b, "cut", 0, 0.075, 0.004, 0.098, 0.05, carved);
  });
}

/** 山墙：墙身随屋面起坡，外皮加博缝与拔檐；露在街上的台明侧面一并封好。 */
function gables(b: Builder) {
  // 博缝两端斜收成博缝头，不让板角直愣愣地垂在檐下。
  const line = (reach: number, drop: number, end = drop) => Array.from({ length: 17 }, (_, i): [number, number] => [(i / 8 - 1) * reach, roofTop(GATE_ROOF, (i / 8 - 1) * reach) - (i % 16 ? drop : end)]);
  for (const s of [-1, 1] as const) {
    const [x0, x1] = s > 0 ? [INNER, OUTER] : [-OUTER, -INNER];
    b.slab("brick", [[FACE, 0.6], ...line(FACE, 0.11).reverse(), [-FACE, 0.6]], x0, x1);
    for (const [reach, from, to, end, out, tone] of [[4.13, 0.1, 0.44, 0.24, 0.045, 1.06], [FACE, 0.44, 0.49, 0.49, 0.06, 0.95], [FACE, 0.49, 0.54, 0.54, 0.03, 0.9]]) {
      b.slab("cut", [...line(reach, to, end), ...line(reach, from).reverse()], s > 0 ? OUTER : -OUTER - out, s > 0 ? OUTER + out : -OUTER, shade(WHITE, tone));
    }
    for (const f of [-1, 1]) b.box("stone", 0.3, GATE.base, 1.2, s * (OUTER - 0.15), GATE.base / 2, f * (EDGE - 1.05), shade(WHITE, 0.9), "tu");
  }
}

/** 垂脊：压住山面瓦垄，端头翘起卷草形的脊头。 */
function hipRidges(b: Builder) {
  const top = (a: number) => roofTop(GATE_ROOF, a);
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
    const x = sx * 2.42;
    const at = (a: number, lift: number): Vec3 => [x, top(a) + lift, sz * a];
    const stops = [0.12, 0.85, 1.6, 2.35, 3.1, 3.62];
    for (let i = 1; i < stops.length; i += 1) {
      const [p, q] = [stops[i - 1] - 0.02, stops[i] + 0.02];
      b.beam("cut", at(p, 0.085), at(q, 0.085), 0.18, 0.09);
      b.beam("cut", at(p, 0.155), at(q, 0.155), 0.11, 0.06, shade(WHITE, 0.92));
      b.beam("cut", at(p, 0.2), at(q, 0.2), 0.15, 0.04);
    }
    const nose = [
      [3.58, 0.04], [3.97, 0.03], [4.01, 0.07], [4.01, 0.13], [3.98, 0.18], [4.0, 0.23], [4.05, 0.28], [4.07, 0.34], [4.05, 0.4],
      [4.0, 0.432], [3.94, 0.425], [3.895, 0.385], [3.86, 0.33], [3.81, 0.28], [3.73, 0.24], [3.58, 0.222],
    ];
    b.slab("cut", nose.map(([a, lift]) => [sz * a, top(a) + lift] as const), x - 0.06, x + 0.06);
    for (const f of [-1, 1]) b.within(pose(x + f * 0.06, top(3.86) + 0.16, sz * 3.86, 0, (f * Math.PI) / 2), () => {
      vine(b, "cut", curl(-f * sz * 0.02, 0, 0.075, f * sz > 0 ? 2.6 : 0.5, f * sz * 1.3), 0.012, 0.014, WHITE, 18);
    });
  }
}

/** 廊心墙：干摆下碱、线枋子围出的方砖心，中心与四岔角起花；正面朝局部 +Z。 */
function porchPanel(b: Builder) {
  const w = 2.62;
  b.box("brick", w + 0.12, 1.12, 0.05, 0, GATE.base + 0.56, 0.025, warm(0.95), "bu");
  dressed(b, "cut", w + 0.14, 0.075, 0.075, 0, 1.755, 0.03, warm(1), 0.012);
  const [y0, y1] = [1.79, 3.9];
  const mid = (y0 + y1) / 2, h = y1 - y0;
  for (const [inset, size, out, tone] of [[0, 0.15, 0.05, 0.98], [0.165, 0.045, 0.062, 1.08]]) {
    const fw = w - inset * 2, fh = h - inset * 2;
    for (const s of [-1, 1]) {
      dressed(b, "cut", fw, size, out, 0, mid + (s * (fh - size)) / 2, out / 2, warm(tone), 0.008);
      dressed(b, "cut", size, fh - size * 2, out, (s * (fw - size)) / 2, mid, out / 2, warm(tone * 0.97), 0.008);
    }
  }
  b.box("cut", w - 0.3, h - 0.3, 0.004, 0, mid, 0.003, warm(0.35), "blrtu");
  const [hw, hh] = [w / 2 - 0.21, h / 2 - 0.21];
  const rand = seeded(61);
  const step = 0.235;
  for (let i = -7; i <= 7; i += 1) for (let j = -7; j <= 7; j += 1) {
    if ((i + j) % 2) continue;
    const loop = clipDiamond(i * step, j * step, step - 0.0025, hw, hh);
    if (loop.length < 3) continue;
    const tone = warm(0.92 + rand() * 0.16);
    const ids = loop.map(([x, y]) => b.vertex("cut", x, mid + y, 0.012, 0, 0, 1, 0.37, 0.61, tone));
    for (let k = 1; k < ids.length - 1; k += 1) b.triangle("cut", ids[0], ids[k], ids[k + 1]);
  }
  const tone = warm(1.14);
  b.within(pose(0, mid, 0.01), () => {
    b.geometry("cut", new THREE.TorusGeometry(0.355, 0.02, 5, 40), tone, 0);
    b.geometry("cut", new THREE.CircleGeometry(0.352, 40).translate(0, 0, 0.004), warm(0.66), 0);
    for (let i = 0; i < 6; i += 1) {
      const a = (i / 6) * TAU + 0.5, [c, d] = [Math.cos(a), Math.sin(a)];
      leaflet(b, "cut", c * 0.13, d * 0.13, 0.004, a + 0.15, 0.17, 0.066, 0.026, tone, 0.3);
      vine(b, "cut", curl(Math.cos(a + 0.52) * 0.262, Math.sin(a + 0.52) * 0.262, 0.066, a + 2.6, 1.2), 0.009, 0.016, tone, 12);
      flower(b, "cut", Math.cos(a + 0.52) * 0.262, Math.sin(a + 0.52) * 0.262, 0.004, 0.04, 0.028, tone, BUD);
    }
    flower(b, "cut", 0, 0, 0.006, 0.175, 0.055, tone);
  });
  for (const sx of [-1, 1]) for (const sy of [-1, 1]) {
    b.within(pose(sx * hw, mid + sy * hh, 0.012), () => {
      vine(b, "cut", (t) => [-sx * 0.36 * (1 - t), -sy * 0.36 * t], 0.011, 0.018, tone, 6);
      flower(b, "cut", -sx * 0.095, -sy * 0.095, 0, 0.066, 0.036, tone, BUD);
      for (const [a, l] of [[0.05, 0.19], [Math.PI / 2 - 0.05, 0.19]]) {
        const angle = Math.atan2(-sy * Math.sin(a), -sx * Math.cos(a));
        leaflet(b, "cut", -sx * (0.07 + Math.cos(a) * 0.06), -sy * (0.07 + Math.sin(a) * 0.06), 0, angle, l * 0.85, 0.046, 0.022, tone);
      }
    });
  }
}

/** 菱形方砖与矩形砖心求交。 */
function clipDiamond(cx: number, cy: number, r: number, hw: number, hh: number): [number, number][] {
  let loop: [number, number][] = [[cx + r, cy], [cx, cy + r], [cx - r, cy], [cx, cy - r]];
  for (const [axis, sign, limit] of [[0, 1, hw], [0, -1, hw], [1, 1, hh], [1, -1, hh]] as const) {
    loop = loop.flatMap((p, i) => {
      const q = loop[(i + 1) % loop.length];
      const [a, c] = [limit - sign * p[axis], limit - sign * q[axis]];
      const cut: [number, number][] = a * c < 0 ? [[p[0] + ((q[0] - p[0]) * a) / (a - c), p[1] + ((q[1] - p[1]) * a) / (a - c)]] : [];
      return a >= 0 ? [p, ...cut] : cut;
    });
  }
  return loop;
}

/** 一侧敞廊：台明、檐柱、梁架、屋檐与两壁。 */
function porch(b: Builder, seed: number) {
  const rand = seeded(seed);
  const z = HALF, mid = z / 2;
  for (const [from, to] of [[-OUTER, -1.95], [-1.95, -0.1], [-0.1, 1.95], [1.95, OUTER]]) {
    const tone = shade(WHITE, 0.88 + rand() * 0.16);
    dressed(b, "stone", to - from - 0.004, 0.15, 0.46, (from + to) / 2, GATE.base - 0.075, EDGE - 0.23, tone, 0.012);
    b.box("stone", to - from, GATE.base - 0.14, 0.3, (from + to) / 2, (GATE.base - 0.14) / 2, EDGE - 0.17, shade(tone, 0.86), "butlr");
  }
  const floor = GATE.base - 0.002;
  b.quad("square", [-INNER, floor, EDGE - 0.45], [INNER, floor, EDGE - 0.45], [INNER, floor, 0], [-INNER, floor, 0], warm(0.85));
  stairs(b, GATE.bay / 2, GATE.base, 4, EDGE, 0.35, seed + 5);

  decoBeam(b, GATE.bay - 0.3, 0.34, 0.17, TOP - 0.17, z, "fullBeam");
  decoBeam(b, GATE.bay - 0.2, 0.17, 0.07, TOP + 0.085, z, "board");
  b.roller("deco", 0.135, GATE.bay - 0.06, 0, purlinY(z), z, 14, WHITE, DECO_ROWS.fullPurlin);
  b.roller("paint", 0.125, GATE.bay, 0, purlinY(mid), mid, 12, RED);
  dressed(b, "paint", GATE.bay, 0.2, 0.1, 0, purlinY(mid) - 0.21, mid, FRAME, 0.008);
  for (const s of [-1, 1] as const) {
    const x = (s * GATE.bay) / 2;
    b.lathe("paint", [[0.18, GATE.base + 0.06], [0.177, 2.4], [0.166, TOP]], x, 0, z, 20, RED);
    b.lathe("stone", [[0.27, GATE.base], [0.265, GATE.base + 0.02], [0.215, GATE.base + 0.07], [0.17, GATE.base + 0.075]], x, 0, z, 20, BLUESTONE);
    // 双步梁贴彩画，下有穿插枋，上立瓜柱、单步梁。
    b.within(pose(x, 0, mid, 0, -Math.PI / 2), () => decoBeam(b, z, 0.36, 0.28, TOP + 0.19, 0, "fullBeam"));
    dressed(b, "paint", 0.29, 0.37, 0.16, x, TOP + 0.19, z + 0.075, PAINT.green, 0.03);
    dressed(b, "paint", 0.17, 0.22, z, x, 4.02, mid, PAINT.green, 0.008);
    dressed(b, "paint", 0.2, purlinY(mid) - TOP - 0.62, 0.24, x, (purlinY(mid) + TOP + 0.12) / 2, mid, RED, 0.01);
    dressed(b, "paint", 0.24, 0.28, mid + 0.2, x, purlinY(mid) - 0.22, mid / 2 + 0.1, PAINT.green, 0.01);
    b.place(s * 1.93, TOP - 0.34, z, s > 0 ? Math.PI : 0, () => sparrow(b, 0.86, 0.38, 0.11));
    b.place(s * INNER, 0, mid + 0.02, (-s * Math.PI) / 2, () => porchPanel(b));
    const line = Array.from({ length: 6 }, (_, i): [number, number] => [3 - i * 0.6, roofTop(GATE_ROOF, 3 - i * 0.6) - 0.16]);
    b.slab("plaster", [[0, 4.05], [3, 4.05], ...line], s > 0 ? INNER - 0.012 : -INNER, s > 0 ? INNER : 0.012 - INNER, warm(0.9));
    gableHead(b, s);
  }
  rafters(b, GATE_ROOF, 1, GATE_ROOF.front, 0, -INNER, INNER);
}

const LEAF = { width: 1.41, height: 2.7 } as const;

/** 朱漆实榻门扇，铰链在原点；dir 为门扇伸出的方向。 */
function doorLeaf(b: Builder, dir: 1 | -1) {
  const { width: w, height: h } = LEAF;
  dressed(b, "paint", w, h, 0.075, (dir * w) / 2, h / 2, 0, DOOR_RED, 0.006);
  const z = 0.0375;
  const [gx, gy] = [1.085, 1.42];
  for (let c = 0; c < 7; c += 1) for (let r = 0; r < 9; r += 1) {
    const [x, y] = [0.135 + c * 0.19, 0.34 + r * 0.27];
    if (Math.hypot(x - gx, y - gy) > 0.12) stud(b, "metal", dir * x, y, z, 0.037, BRASS, 9, 3);
  }
  b.within(pose(dir * gx, gy, z), () => knocker(b));
  // 上下包铜叶，压住门板的横茬。
  for (const y of [0.085, h - 0.085]) dressed(b, "metal", w - 0.02, 0.13, 0.082, (dir * w) / 2, y, 0, shade(BRASS, 0.62), 0.004);
  for (const y of [0.45, 1.05, 1.75, 2.3]) dressed(b, "paint", w - 0.06, 0.1, 0.05, (dir * w) / 2, y, -0.06, shade(DOOR_RED, 0.8), 0.008);
}

/** 中柱缝：槛框、余塞板、走马板与两扇大门。 */
function doorway(b: Builder) {
  const y0 = GATE.base, lintel = 3.47;
  const wood = (w: number, h: number, d: number, x: number, y: number, z = 0, color: Rgb = FRAME) => dressed(b, "paint", w, h, d, x, y, z, color, 0.008);
  b.box("stone", 3.9, 0.05, 0.62, 0, y0 + 0.005, 0, BLUESTONE);
  wood(3.86, 0.3, 0.13, 0, y0 + 0.18, 0, shade(FRAME, 0.9));
  wood(3.86, 0.22, 0.17, 0, lintel);
  wood(3.86, 0.18, 0.15, 0, 4.88);
  const attic = purlinY(0) - 0.135;
  b.roller("paint", 0.135, GATE.bay, 0, purlinY(0), 0, 12, RED);
  decoBeam(b, 3.86, 0.3, 0.15, attic - 0.28, 0, "fullBeam");
  b.box("paint", 3.86, 0.14, 0.06, 0, attic - 0.06, 0, RED);
  // 走马板用板条压缝分格。
  for (const [low, high] of [[lintel + 0.11, 4.79], [4.97, attic - 0.43]]) {
    b.box("paint", 3.84, high - low, 0.036, 0, (low + high) / 2, 0, DOOR_RED, "tu");
    for (const x of [-1.86, -0.66, 0.66, 1.86]) wood(0.09, high - low, 0.08, x, (low + high) / 2);
    for (const [x, w] of [[-1.26, 1.1], [0, 1.22], [1.26, 1.1]]) for (const f of [1, -1]) for (const s of [-1, 1]) {
      b.box("paint", w - 0.1, 0.014, 0.02, x, (low + high) / 2 + s * ((high - low) / 2 - 0.09), f * 0.022, PAINT.gold);
      b.box("paint", 0.014, high - low - 0.18, 0.02, x + s * (w / 2 - 0.057), (low + high) / 2, f * 0.022, PAINT.gold);
    }
  }
  for (const s of [-1, 1]) {
    b.lathe("paint", [[0.195, y0 + 0.06], [0.185, purlinY(0) - 0.1]], (s * GATE.bay) / 2, 0, 0, 20, DOOR_RED);
    b.lathe("stone", [[0.29, y0], [0.285, y0 + 0.025], [0.22, y0 + 0.075], [0.18, y0 + 0.08]], (s * GATE.bay) / 2, 0, 0, 20, BLUESTONE);
    wood(0.17, lintel - y0 - 0.2, 0.17, s * 1.49, (lintel + y0) / 2 + 0.1);
    wood(0.13, lintel - y0 - 0.2, 0.14, s * 1.86, (lintel + y0) / 2 + 0.1);
    b.box("paint", 0.24, lintel - y0, 0.036, s * 1.69, (lintel + y0) / 2, 0, DOOR_RED, "tulr");
    for (const y of [1.7, 1.9, 2.7, 2.9]) wood(0.24, 0.06, 0.08, s * 1.69, y);
    // 门枕石穿过门槛，外侧接抱鼓石。
    dressed(b, "stone", 0.27, 0.27, 0.5, s * 1.49, y0 + 0.16, -0.05, warm(0.62));
    b.place(s * DRUM.x, DRUM.y, DRUM.z, 0, () => drumStone(b, DRUM.k, warm(0.66)));
  }
  wood(3.1, 0.16, 0.1, 0, lintel - 0.02, -0.135);
  for (const x of [-1.05, -0.35, 0.35, 1.05]) hairpin(b, x, lintel, 0.085);
  const hinge = y0 + 0.07;
  b.place(-LEAF.width - 0.005, hinge, -0.12, 0, () => doorLeaf(b, 1));
  b.place(LEAF.width + 0.005, hinge, -0.12, -1.12, () => doorLeaf(b, -1));
}

/** 门簪：六角短柱穿过中槛，正面红地贴金花。 */
export function hairpin(b: Builder, x: number, y: number, z: number, r = 0.088) {
  b.within(pose(x, y, z), () => {
    const corner = (i: number, k: number, d: number): Vec3 => [Math.cos((i / 6) * TAU) * r * k, Math.sin((i / 6) * TAU) * r * k, d];
    for (let i = 0; i < 6; i += 1) {
      b.quad("paint", corner(i, 1, 0), corner(i + 1, 1, 0), corner(i + 1, 1, 0.13), corner(i, 1, 0.13), i % 2 ? shade(PAINT.blue, 1.4) : shade(PAINT.green, 1.4));
      b.quad("paint", corner(i, 1, 0.13), corner(i + 1, 1, 0.13), corner(i + 1, 0.86, 0.15), corner(i, 0.86, 0.15), PAINT.gold);
      const ids = ([[0, 0, 0.146], corner(i, 0.86, 0.15), corner(i + 1, 0.86, 0.15)] as Vec3[]).map((p) => b.vertex("paint", ...p, 0, 0, 1, p[0], p[1], DOOR_RED));
      b.triangle("paint", ids[0], ids[1], ids[2]);
    }
    flower(b, "paint", 0, 0, 0.148, r * 0.7, 0.03, PAINT.gold, BUD);
  });
}

const LANTERNS = { x: 1.42, y: 3.32, z: GATE.z + 3.78, radius: 0.275, half: 0.215 } as const;

/** 灯笼的铜盖、灯钩、吊链与流苏；绸面另用透光材质。 */
function lanternFittings(b: Builder) {
  const { y, radius, half } = LANTERNS;
  const z = LANTERNS.z - GATE.z;
  const iron: Rgb = [0.16, 0.18, 0.4];
  const neck = radius * 0.47;
  const cap: [number, number][] = [[neck + 0.012, half - 0.012], [neck + 0.016, half + 0.02], [neck * 0.72, half + 0.045], [neck * 0.7, half + 0.06], [0.02, half + 0.085], [0.012, half + 0.11]];
  for (const s of [-1, 1]) {
    const x = s * LANTERNS.x;
    b.lathe("metal", cap, x, y, z, 20, BRASS);
    b.lathe("metal", cap.slice(0, 5).reverse().map(([r, h]) => [r, -h] as const), x, y, z, 20, BRASS);
    b.lathe("paint", [[0.006, -half - 0.125], [0.034, -half - 0.115], [0.034, -half - 0.09], [0.012, -half - 0.07]], x, y, z, 10, PAINT.gold);
    // 流苏分股，下端散开。
    sheet(b, "paint", 18, 3, (u, v) => {
      const a = u * TAU, r = (0.022 + (1 - v) * 0.02) * (1 + 0.22 * Math.sin(u * TAU * 6));
      return [x + Math.sin(a) * r, y - half - 0.4 + v * 0.285, z + Math.cos(a) * r];
    }, (_, v) => shade([0.36, 0.022, 0.014], 0.7 + v * 0.5));
    const hook = roofTop(GATE_ROOF, z) - 0.25;
    const links = 15, pitch = (hook - y - half - 0.1) / links;
    for (let i = 0; i < links; i += 1) {
      b.within(pose(x, y + half + 0.1 + pitch * (i + 0.5), z, 0, i % 2 ? Math.PI / 2 : 0), () => {
        b.geometry("metal", new THREE.TorusGeometry(0.016, 0.0036, 3, 8).scale(1, (pitch / 2 + 0.006) / 0.0196, 1), iron);
      });
    }
    b.box("paint", 0.3, 0.05, 0.05, x, hook + 0.012, z, PAINT.darkRed);
  }
}

/** 灯笼绸面：竹骨撑起棱线，骨间的绸子微微内收。 */
export function buildLanternSilk(): Builder {
  const b = new Builder();
  const { y, z, radius, half } = LANTERNS;
  for (const s of [-1, 1]) {
    sheet(b, "paper", 48, 12, (u, v) => {
      const e = (v * 2 - 1) * 1.08, a = u * TAU;
      const r = radius * Math.cos(e) * (1 - 0.022 * Math.abs(Math.sin(a * 8)));
      return [s * LANTERNS.x + Math.sin(a) * r, y + (Math.sin(e) / Math.sin(1.08)) * half, z + Math.cos(a) * r];
    });
  }
  return b;
}

/** 匾额挂在前檐枋外，上端前倾，站在胡同里仰头正好看清。 */
export const PLAQUE_POSE = { position: [GATE.x, 4.2, GATE.z + HALF + 0.24] as const, tilt: 0.16 };

const DRUM = { x: 1.49, y: GATE.base + 0.03, z: 0.44, k: 0.9 } as const;
const POST = { x: 7.3, z: LIONS[0].z - 1.75 } as const;
export const GATE_CUBS: readonly Cub[] = [-1, 1].flatMap((s) => [
  { x: GATE.x + s * DRUM.x, y: DRUM.y + DRUM_SEAT * DRUM.k, z: GATE.z + DRUM.z, scale: 0.21 },
  { x: s * POST.x, y: 1.63, z: POST.z, scale: 0.27 },
]);

/** 门外石作：上马石与拴马桩成对摆在石狮外侧，不挡踏跺。 */
function streetStones(b: Builder) {
  const { z } = LIONS[0];
  for (const s of [-1, 1]) {
    b.place(s * 5.45, 0, z - 1.35, s > 0 ? 0 : Math.PI, () => {
      const c = shade(WHITE, 0.92);
      dressed(b, "stone", 0.5, 0.66, 0.46, -0.24, 0.28, 0, c, 0.02);
      dressed(b, "stone", 0.48, 0.38, 0.46, 0.25, 0.14, 0, shade(c, 0.95), 0.02);
      for (const f of [0, Math.PI]) b.within(pose(-0.24, 0.31, 0, 0, f), () => {
        for (const e of [-1, 1]) {
          b.box("stone", 0.4, 0.018, 0.012, 0, e * 0.225, 0.233, c);
          b.box("stone", 0.018, 0.45, 0.012, e * 0.191, 0, 0.233, c);
        }
        flower(b, "stone", 0, 0, 0.23, 0.1, 0.034, c);
        for (let i = 0; i < 6; i += 1) leaflet(b, "stone", Math.cos(i * 1.047) * 0.07, Math.sin(i * 1.047) * 0.07, 0.23, i * 1.047 + 0.2, 0.085, 0.042, 0.016, c, 0.25);
      });
    });
    b.place(s * POST.x, 0, POST.z, 0, () => {
      const c = shade(WHITE, 0.98);
      plinth(b, [[0.27, 0.27, -0.05], [0.25, 0.25, 0.12], [0.225, 0.225, 1.38], [0.25, 0.25, 1.4], [0.25, 0.25, 1.44], [0.19, 0.19, 1.47], [0.19, 0.19, 1.53], [0.25, 0.25, 1.57], [0.26, 0.26, 1.63]], c, true);
      const iron: Rgb = [0.1, 0.13, 0.28];
      b.within(pose(0, 1.2, 0.121, -0.06), () => {
        b.geometry("metal", new THREE.TorusGeometry(0.052, 0.007, 6, 18).translate(0, -0.05, 0.004), iron);
        stud(b, "metal", 0, 0, -0.008, 0.017, iron, 8, 3);
      });
    });
  }
}

export function buildGate(): Builder {
  const b = new Builder();
  b.place(GATE.x, 0, GATE.z, 0, () => {
    tileRoof(b, GATE_ROOF);
    hipRidges(b);
    gables(b);
    porch(b, 3);
    b.place(0, 0, 0, Math.PI, () => porch(b, 17));
    doorway(b);
    lanternFittings(b);
  });
  streetStones(b);
  return b;
}
