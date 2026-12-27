/** 院中陈设：荷花缸、石桌凳、盆栽、水井与日用杂物，全部按实物尺寸。 */
import * as THREE from "three";
import { Builder, type Part, type Point3, type Rgb } from "@/lib/courtyard/builder";
import { PROPS } from "@/lib/courtyard/layout";
import { lotusFlower, lotusLeaf } from "@/lib/courtyard/pond";
import { seeded } from "@/lib/cottage/random";

/** 盆沿外半径、盆高、几座高；土面略低于盆沿。 */
export const POTS = {
  bigPot: { rim: 0.37, height: 0.5, stand: 0.2, soil: 0.31 },
  pot: { rim: 0.235, height: 0.31, stand: 0.3, soil: 0.19 },
} as const;
const SOIL_DROP = 0.045;

export type PotSoil = { x: number; y: number; z: number; radius: number };

/** 盆栽土面的位置与半径，顺序同 PROPS 中的 bigPot / pot；植物由此处长出。 */
export function potSoil(): PotSoil[] {
  return PROPS.flatMap(({ kind, x, z }) => {
    if (kind !== "pot" && kind !== "bigPot") return [];
    const { height, stand, soil } = POTS[kind];
    return [{ x, y: stand + height - SOIL_DROP, z, radius: soil }];
  });
}

/**
 * 陶瓷与杂物共用一张图集（宽 1024、高 2048）：各行为 [底 v, 顶 v]。
 * plain 行为纯白，颜色取顶点色，uv.x 的小数部分直接当作粗糙度。
 */
export const WARE_ROWS = { vat: [0.572, 0.998], pot: [0.32, 0.556], board: [0.0605, 0.3095], plain: [0, 0.04] } as const;
type Skin = { row: "vat" | "pot"; repeat: number } | { rough: number; color: Rgb };

/** 图集材质借用 "deco" 通道，荷叶用 "paint"、缸水用 "glass"，都由 CourtyardGarden 换成自己的材质。 */
const WARE: Part = "deco";

/** 交给共用石料材质，只借它的明暗。 */
const MASONRY: Skin = { rough: 0.85, color: [1, 1, 1] };
const CLAY: Skin = { rough: 0.92, color: [0.165, 0.078, 0.047] };
const SOIL: Skin = { rough: 0.98, color: [0.042, 0.029, 0.019] };
const ROSEWOOD: Skin = { rough: 0.42, color: [0.058, 0.024, 0.014] };
const PLANK: Skin = { rough: 0.8, color: [0.16, 0.1, 0.055] };
const BAMBOO: Skin = { rough: 0.55, color: [0.22, 0.15, 0.066] };
const TWIG: Skin = { rough: 0.9, color: [0.13, 0.092, 0.052] };
const IRON: Skin = { rough: 0.6, color: [0.03, 0.027, 0.025] };
const ROPE: Skin = { rough: 0.95, color: [0.19, 0.15, 0.092] };
const WHITEWARE: Skin = { rough: 0.16, color: [0.52, 0.57, 0.58] };
const ZISHA: Skin = { rough: 0.5, color: [0.12, 0.04, 0.022] };

const skinUv = (skin: Skin, a: number, v: number): [number, number] => {
  if ("rough" in skin) return [skin.rough, 0.02];
  const [low, high] = WARE_ROWS[skin.row];
  return [a * skin.repeat, low + (high - low) * v];
};
const skinColor = (skin: Skin): Rgb => ("rough" in skin ? skin.color : [1, 1, 1]);

const STONE_TILE = 1.6;

/** 车制件：轮廓 [半径, 高度] 自下而上，转折平缓处法线相接，锐角处分棱。part 为 stone 时按米铺贴图：侧面绕整圈接缝，台面平铺。 */
function turned(b: Builder, part: Part, profile: readonly (readonly [number, number])[], sides: number, skin: Skin, shade: (t: number) => number = () => 1) {
  const runs = profile.slice(1).map(([r, y], i) => Math.hypot(r - profile[i][0], y - profile[i][1]));
  const total = runs.reduce((sum, run) => sum + run, 0);
  const normals = runs.map((run, i) => [(profile[i + 1][1] - profile[i][1]) / run, (profile[i][0] - profile[i + 1][0]) / run] as const);
  const blend = (i: number, j: number) => {
    const [p, q] = [normals[i], normals[j]];
    if (!q || p[0] * q[0] + p[1] * q[1] < 0.72) return p;
    const l = Math.hypot(p[0] + q[0], p[1] + q[1]);
    return [(p[0] + q[0]) / l, (p[1] + q[1]) / l] as const;
  };
  const base = skinColor(skin);
  const wraps = Math.max(1, Math.round((Math.PI * 2 * profile.reduce((sum, [r]) => sum + r, 0)) / profile.length / STONE_TILE));
  let travelled = 0;
  runs.forEach((run, i) => {
    const ends = [[profile[i], blend(i, i - 1), travelled], [profile[i + 1], blend(i, i + 1), travelled + run]] as const;
    const rows = ends.map(([[r, y], [nr, ny], along]) => Array.from({ length: sides + 1 }, (_, s) => {
      const a = (s / sides) * Math.PI * 2;
      const flat = Math.abs(normals[i][1]) > 0.85;
      const masonry = flat ? [Math.sin(a) * r / STONE_TILE, Math.cos(a) * r / STONE_TILE] : [(s / sides) * wraps, along / STONE_TILE];
      const [u, v] = part === "stone" ? masonry : skinUv(skin, s / sides, along / total);
      const k = shade(along / total);
      return b.vertex(part, Math.sin(a) * r, y, Math.cos(a) * r, Math.sin(a) * nr, ny, Math.cos(a) * nr, u, v, [base[0] * k, base[1] * k, base[2] * k]);
    }));
    for (let s = 0; s < sides; s += 1) {
      if (profile[i][0] > 1e-4) b.triangle(part, rows[0][s], rows[0][s + 1], rows[1][s + 1]);
      if (profile[i + 1][0] > 1e-4) b.triangle(part, rows[0][s], rows[1][s + 1], rows[1][s]);
    }
    travelled += run;
  });
}

/** 沿折线扫出的圆杆：竹竿、提梁、绳子。 */
function rod(b: Builder, points: readonly Point3[], radius: number | readonly number[], sides: number, skin: Skin, tone = 1) {
  const [cr, cg, cb] = skinColor(skin);
  const at = points.map((p) => new THREE.Vector3(...p));
  const [u, v] = skinUv(skin, 0, 0);
  const side = new THREE.Vector3(), up = new THREE.Vector3();
  const courses = at.map((_, i) => new THREE.Vector3().subVectors(at[Math.min(i + 1, at.length - 1)], at[Math.max(i - 1, 0)]).normalize());
  // 整根杆用同一条参考轴，弯处截面不会拧转。
  const lean = (axis: THREE.Vector3) => Math.max(...courses.map((along) => Math.abs(along.dot(axis))));
  const reference = AXES.reduce((best, axis) => (lean(axis) < lean(best) ? axis : best));
  const rings = at.map((p, i) => {
    const { [i]: along } = courses;
    side.crossVectors(reference, along).normalize();
    up.crossVectors(along, side);
    const r = typeof radius === "number" ? radius : radius[i];
    return Array.from({ length: sides }, (_, s) => {
      const a = (s / sides) * Math.PI * 2, c = Math.cos(a), q = Math.sin(a);
      const nx = side.x * c + up.x * q, ny = side.y * c + up.y * q, nz = side.z * c + up.z * q;
      return b.vertex(WARE, p.x + nx * r, p.y + ny * r, p.z + nz * r, nx, ny, nz, u, v, [cr * tone, cg * tone, cb * tone]);
    });
  });
  for (let i = 1; i < rings.length; i += 1) for (let s = 0; s < sides; s += 1) {
    const n = (s + 1) % sides;
    b.triangle(WARE, rings[i - 1][s], rings[i - 1][n], rings[i][n]);
    b.triangle(WARE, rings[i - 1][s], rings[i][n], rings[i][s]);
  }
}
const AXES = [new THREE.Vector3(1, 0, 0), new THREE.Vector3(0, 1, 0), new THREE.Vector3(0, 0, 1)];

/** 图集材质的方料；uv 统一落在纯色行。 */
function block(b: Builder, w: number, h: number, d: number, x: number, y: number, z: number, skin: Skin, tone = 1) {
  const [r, g, k] = skinColor(skin);
  const [u, v] = skinUv(skin, 0, 0);
  const box = new THREE.BoxGeometry(w, h, d).translate(x, y, z);
  const uv = box.getAttribute("uv");
  for (let i = 0; i < uv.count; i += 1) uv.setXY(i, u, v);
  b.geometry(WARE, box, [r * tone, g * tone, k * tone]);
}

const arc = (count: number, at: (t: number) => Point3) => Array.from({ length: count + 1 }, (_, i) => at(i / count));

/** 荷花缸：鼓腹卷沿，坐在矮石圈上；水面写入 "glass"。 */
function lotusVat(b: Builder, rand: () => number, serial: number) {
  turned(b, "stone", [[0.5, 0], [0.51, 0.02], [0.51, 0.08], [0.49, 0.1], [0.3, 0.1]], 36, MASONRY);
  const water = 0.71;
  b.place(0, 0.1, 0, rand() * 6, () => {
    turned(b, WARE, [
      [0.35, 0], [0.365, 0.02], [0.405, 0.1], [0.455, 0.2], [0.495, 0.3], [0.52, 0.4], [0.53, 0.49], [0.522, 0.57], [0.505, 0.625], [0.5, 0.65],
    ], 64, { row: "vat", repeat: 4 });
    turned(b, WARE, [
      [0.5, 0.65], [0.515, 0.662], [0.548, 0.674], [0.562, 0.695], [0.558, 0.722], [0.54, 0.742], [0.51, 0.75], [0.482, 0.742], [0.47, 0.715], [0.466, 0.6], [0.45, 0.45],
    ], 64, { rough: 0.2, color: [0.04, 0.021, 0.01] }, (t) => (t < 0.55 ? 1 : 1 - (t - 0.55) * 1.6));
    // 缸底的塘泥，水清时看得见。
    turned(b, WARE, [[0.452, 0.46], [0.3, 0.44], [0, 0.45]], 24, SOIL, () => 0.7);
  });
  const [rings, sides] = [2, 28];
  const ids = [b.vertex("glass", 0, water, 0, 0, 1, 0, 0.85, 0)];
  for (let r = 1; r <= rings; r += 1) for (let s = 0; s < sides; s += 1) {
    const a = (s / sides) * Math.PI * 2, radius = (0.468 * r) / rings;
    ids.push(b.vertex("glass", Math.cos(a) * radius, water, Math.sin(a) * radius, 0, 1, 0, 0.85, 0));
    const next = 1 + (r - 1) * sides + ((s + 1) % sides), at = 1 + (r - 1) * sides + s;
    if (r === 1) b.triangle("glass", ids[0], ids[0] + next, ids[0] + at);
    else {
      b.triangle("glass", ids[0] + at - sides, ids[0] + next, ids[0] + at);
      b.triangle("glass", ids[0] + at - sides, ids[0] + next - sides, ids[0] + next);
    }
  }
  const ROOTED = 0.18;
  const spot = (reach: number): Point3 => {
    const a = rand() * Math.PI * 2, r = Math.sqrt(rand()) * reach;
    return [Math.cos(a) * r, water - ROOTED, Math.sin(a) * r];
  };
  for (let i = 0; i < 9; i += 1) lotusLeaf(b, rand, spot(0.26), ROOTED + 0.14 + rand() * 0.52, 0.12 + rand() * 0.09);
  for (let i = 0; i < 3; i += 1) {
    const a = i * 2.1 + rand();
    lotusLeaf(b, rand, [Math.cos(a) * 0.33, water + 0.003 + i * 0.0004, Math.sin(a) * 0.33], 0, 0.06 + rand() * 0.035, true);
  }
  lotusFlower(b, rand, spot(0.14), ROOTED + 0.6 + rand() * 0.14, 0.115, 1 - serial * 0.12);
  lotusFlower(b, rand, spot(0.2), ROOTED + 0.48 + rand() * 0.2, 0.095, serial % 2 ? 0 : 0.7);
}

/** 石桌面径一米、高 0.75，配四只鼓凳；凳子摆得略有参差。 */
function stoneTable(b: Builder, rand: () => number) {
  turned(b, "stone", [[0.3, 0], [0.31, 0.03], [0.31, 0.07], [0.27, 0.09], [0.2, 0.15], [0.17, 0.26], [0.19, 0.38], [0.25, 0.47], [0.3, 0.52], [0.31, 0.56], [0.31, 0.63]], 32, MASONRY);
  turned(b, "stone", [[0.31, 0.63], [0.45, 0.64], [0.485, 0.655], [0.5, 0.685], [0.497, 0.72], [0.48, 0.742], [0.45, 0.75], [0, 0.75]], 48, MASONRY);
  for (let i = 0; i < 4; i += 1) {
    const a = (i / 4) * Math.PI * 2 + 0.5 + (rand() - 0.5) * 0.22, r = 0.92 + rand() * 0.08;
    b.place(Math.cos(a) * r, 0, Math.sin(a) * r, rand() * 6, () => {
      turned(b, "stone", [[0.145, 0], [0.155, 0.015], [0.158, 0.04], [0.182, 0.1], [0.198, 0.18], [0.202, 0.23], [0.197, 0.29], [0.18, 0.37], [0.158, 0.42], [0.155, 0.44], [0.14, 0.455], [0, 0.46]], 28, MASONRY);
      for (const [y, radius] of [[0.07, 0.17], [0.392, 0.17]] as const) for (let k = 0; k < 22; k += 1) {
        const t = (k / 22) * Math.PI * 2;
        b.within(new THREE.Matrix4().makeRotationY(t).multiply(new THREE.Matrix4().makeRotationX(Math.PI / 2)).setPosition(Math.sin(t) * radius, y, Math.cos(t) * radius), () => {
          turned(b, "stone", [[0.011, 0], [0.008, 0.006], [0, 0.009]], 6, MASONRY);
        });
      }
    });
  }
}

/** 桌上的紫砂壶与茶盏。 */
function teaSet(b: Builder, rand: () => number) {
  block(b, 0.4, 0.018, 0.26, 0.02, 0.76, 0.02, ROSEWOOD);
  b.place(-0.07, 0.769, 0.01, 0.7, () => {
    turned(b, WARE, [[0.035, 0], [0.052, 0.012], [0.062, 0.036], [0.056, 0.06], [0.036, 0.074], [0.034, 0.078], [0.022, 0.088], [0.007, 0.092], [0.009, 0.1], [0.006, 0.108], [0, 0.11]], 20, ZISHA);
    rod(b, [[0.052, 0.03, 0], [0.08, 0.044, 0], [0.104, 0.076, 0]], [0.012, 0.008, 0.005], 7, ZISHA);
    rod(b, arc(8, (t) => [-0.05 - Math.sin(t * Math.PI) * 0.045, 0.066 - t * 0.046, 0]), 0.0045, 6, ZISHA);
  });
  for (let i = 0; i < 3; i += 1) b.place(0.06 + (i % 2) * 0.085, 0.769, -0.04 + i * 0.06, rand() * 6, () => {
    turned(b, WARE, [[0.014, 0], [0.016, 0.006], [0.03, 0.022], [0.034, 0.036], [0.032, 0.036], [0.026, 0.02], [0, 0.012]], 16, WHITEWARE);
  });
}

/** 桌上摆到中盘的围棋。 */
function goBoard(b: Builder, rand: () => number) {
  const half = 0.215, top = 0.8;
  block(b, half * 2, 0.044, half * 2, 0, 0.775, 0, { rough: 0.5, color: [0.32, 0.2, 0.085] });
  const [low, high] = WARE_ROWS.board;
  b.quad(WARE, [-half, top, half], [half, top, half], [half, top, -half], [-half, top, -half], [1, 1, 1], [0.002, low, 0.498, high]);
  const taken = new Set<string>();
  const cell = (half * 2 * 0.92) / 18;
  for (let i = 0; i < 64; i += 1) {
    // 落子聚在四角与边上，像真下过的一局。
    const corner = [rand() < 0.5 ? -5 : 5, rand() < 0.5 ? -5 : 5];
    const [gx, gz] = corner.map((c) => Math.max(-8, Math.min(8, Math.round(c + (rand() + rand() - 1) * 6))));
    if (taken.has(`${gx},${gz}`)) continue;
    taken.add(`${gx},${gz}`);
    b.place(gx * cell, top, gz * cell, 0, () => {
      turned(b, WARE, [[0.0085, 0], [0.0105, 0.003], [0.007, 0.0062], [0, 0.007]], 8, { rough: 0.25, color: i % 2 ? [0.62, 0.62, 0.58] : [0.012, 0.012, 0.014] });
    });
  }
  for (const [s, dark] of [[-1, true], [1, false]] as const) b.place(s * 0.31, 0.75, s * -0.14, 0, () => {
    turned(b, WARE, [[0.035, 0], [0.058, 0.02], [0.064, 0.045], [0.052, 0.072], [0.046, 0.072], [0.05, 0.05], [0, 0.048]], 20, ROSEWOOD);
    turned(b, WARE, [[0.05, 0.05], [0.03, 0.058], [0, 0.06]], 12, { rough: 0.4, color: dark ? [0.014, 0.014, 0.016] : [0.55, 0.55, 0.52] });
  });
}

/** 盆与几座；大盆青花、石座，小盆青花、酱釉、素陶三种。 */
function flowerPot(b: Builder, kind: "pot" | "bigPot", serial: number) {
  const { rim, height, stand, soil } = POTS[kind];
  const skin: Skin = kind === "bigPot" || serial % 3 === 0 ? { row: "pot", repeat: kind === "bigPot" ? 3 : 2 } : serial % 3 === 1 ? { row: "vat", repeat: 2 } : CLAY;
  const lip: Skin = skin === CLAY ? CLAY : "row" in skin && skin.row === "vat" ? { rough: 0.2, color: [0.04, 0.021, 0.01] } : WHITEWARE;
  if (kind === "bigPot") {
    for (const [w, h, y] of [[0.56, 0.06, 0.03], [0.46, 0.08, 0.1], [0.54, 0.06, 0.17]] as const) b.box("stone", w, h, w, 0, y, 0);
  } else if (serial % 3 === 0) {
    block(b, 0.38, 0.026, 0.38, 0, stand - 0.013, 0, ROSEWOOD);
    block(b, 0.33, 0.04, 0.33, 0, stand - 0.046, 0, ROSEWOOD, 0.8);
    for (const [sx, sz] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) {
      block(b, 0.036, stand - 0.03, 0.036, sx * 0.148, (stand - 0.03) / 2, sz * 0.148, ROSEWOOD);
    }
    for (const s of [1, -1]) {
      block(b, 0.27, 0.02, 0.02, 0, 0.07, s * 0.148, ROSEWOOD);
      block(b, 0.02, 0.02, 0.27, s * 0.148, 0.07, 0, ROSEWOOD);
    }
  } else {
    for (const [w, h, y] of [[0.4, 0.07, 0.035], [0.31, 0.15, 0.145], [0.38, 0.08, 0.26]] as const) b.box("stone", w, h, w, 0, y, 0);
  }
  b.place(0, stand, 0, serial * 1.3, () => {
    const foot = rim * 0.62, belly = rim * 0.97;
    turned(b, WARE, [[foot, 0], [foot * 1.03, height * 0.04], [rim * 0.78, height * 0.2], [rim * 0.9, height * 0.42], [belly * 0.965, height * 0.62], [belly * 0.95, height * 0.8], [rim * 0.9, height * 0.88]], 40, skin);
    turned(b, WARE, [[rim * 0.9, height * 0.88], [rim * 0.97, height * 0.91], [rim, height * 0.95], [rim * 0.985, height * 0.985], [rim * 0.94, height], [rim * 0.88, height * 0.985], [soil + 0.004, height * 0.93], [soil, height * 0.8]], 40, lip, (t) => (t > 0.75 ? 0.6 : 1));
    // 土面中心略高，边上留一道浇水的浅沟。
    turned(b, WARE, [[soil + 0.012, height - SOIL_DROP - 0.012], [soil * 0.8, height - SOIL_DROP], [soil * 0.4, height - SOIL_DROP + 0.006], [0, height - SOIL_DROP + 0.008]], 24, SOIL);
  });
}

const bucket = (b: Builder) => {
  turned(b, WARE, [[0, 0.02], [0.115, 0.02], [0.118, 0], [0.13, 0], [0.152, 0.27], [0.14, 0.27], [0.122, 0.05], [0, 0.045]], 22, PLANK, (t) => (t > 0.72 ? 0.45 : 0.9));
  for (const y of [0.05, 0.2]) turned(b, WARE, [[0.131 + y * 0.081, y], [0.135 + y * 0.081, y + 0.003], [0.137 + y * 0.081, y + 0.02], [0.132 + y * 0.081, y + 0.023]], 22, IRON);
  rod(b, arc(10, (t) => [Math.cos(t * Math.PI) * 0.147, 0.24 + Math.sin(t * Math.PI) * 0.17, 0]), 0.007, 6, IRON);
};

const gray = (v: number): Rgb => [v, v, v];

/** 井台：砖砌井盘、整石井圈，圈口向里能看见暗处的水光。 */
function well(b: Builder, rand: () => number) {
  for (let i = 0; i < 6; i += 1) for (let j = 0; j < 6; j += 1) {
    if (i > 1 && i < 4 && j > 1 && j < 4) continue;
    b.box("cut", 0.262, 0.09, 0.262, (i - 2.5) * 0.27, 0.025 + rand() * 0.006, (j - 2.5) * 0.27, gray(0.8 + rand() * 0.3), "u");
  }
  turned(b, "stone", [[0.44, 0.03], [0.44, 0.09], [0.4, 0.12], [0.405, 0.3], [0.385, 0.46], [0.36, 0.5], [0.3, 0.51], [0.262, 0.49], [0.25, 0.42], [0.25, 0.05]], 36, MASONRY, (t) => (t > 0.72 ? 0.35 : 1));
  turned(b, WARE, [[0.25, 0.06], [0, 0.06]], 20, { rough: 0.05, color: [0.004, 0.005, 0.005] });
  b.place(0.62, 0.07, 0.5, 0.6, () => bucket(b));
  // 井绳盘在地上，绳头搭进桶里。
  rod(b, arc(64, (t) => {
    const a = t * Math.PI * 6.6, r = 0.1 + 0.05 * Math.sin(t * 9) * t + t * 0.05;
    return [-0.62 + Math.cos(a) * r, 0.085 + t * 0.045, 0.42 + Math.sin(a) * r];
  }), 0.011, 5, ROPE);
}

/** 大竹扫帚：靠墙斜立，梢朝下。原点在帚梢着地处，墙在 -Z 侧。 */
function broom(b: Builder, rand: () => number) {
  const lean = (t: number): Point3 => [0, 0.06 + t * 1.86, 0.42 - t * 0.38];
  rod(b, [lean(0.36), lean(0.6), lean(1)], [0.017, 0.015, 0.013], 7, BAMBOO);
  for (const t of [0.38, 0.44, 0.5]) rod(b, [lean(t), lean(t + 0.012)], 0.03, 8, ROPE);
  for (let i = 0; i < 84; i += 1) {
    const a = rand() * Math.PI * 2, r = Math.sqrt(rand());
    const [hx, hy, hz] = lean(0.5 - rand() * 0.06), [mx, my, mz] = lean(0.24), [tx, ty, tz] = lean(rand() * 0.07);
    rod(b, [[hx + Math.cos(a) * 0.02, hy, hz + Math.sin(a) * 0.02], [mx + Math.cos(a) * r * 0.09, my, mz + Math.sin(a) * r * 0.045], [tx + Math.cos(a) * r * 0.21 + (rand() - 0.5) * 0.05, ty, tz + Math.sin(a) * r * 0.06]], [0.004, 0.0032, 0.0012], 3, TWIG, 0.7 + rand() * 0.6);
  }
}

/** 矮竹椅：座高 0.3，靠背略后仰，面朝 +Z。 */
function bambooChair(b: Builder) {
  const pole = (points: readonly Point3[], r = 0.016, tone = 1) => rod(b, points, r, 7, BAMBOO, tone);
  for (const s of [-1, 1]) {
    pole([[s * 0.2, 0, 0.19], [s * 0.2, 0.31, 0.18]]);
    pole([[s * 0.2, 0, -0.17], [s * 0.2, 0.3, -0.17], [s * 0.19, 0.76, -0.27]], 0.017);
    pole([[s * 0.2, 0.285, 0.2], [s * 0.2, 0.285, -0.18]]);
    pole([[s * 0.2, 0.1, 0.19], [s * 0.2, 0.1, -0.17]], 0.011);
  }
  for (const [y, z] of [[0.285, 0.185], [0.285, -0.17], [0.12, 0.19], [0.12, -0.17], [0.42, -0.196], [0.7, -0.257], [0.75, -0.268]]) pole([[-0.21, y, z], [0.21, y, z]], 0.013);
  for (let i = 0; i < 9; i += 1) block(b, 0.4, 0.007, 0.031, 0, 0.3, 0.165 - i * 0.04, BAMBOO, 0.8 + (i % 3) * 0.14);
  for (let i = 0; i < 6; i += 1) {
    const x = -0.13 + i * 0.052;
    pole([[x, 0.42, -0.196], [x, 0.7, -0.257]], 0.009, 0.8 + (i % 2) * 0.2);
  }
}

/** 廊下的圆竹鸟笼，笼里一只画眉；原点在挂钩处。 */
function birdCage(b: Builder) {
  rod(b, [[0, 0, 0], [0, -0.16, 0]], 0.0035, 4, IRON);
  turned(b, WARE, [[0, -0.52], [0.15, -0.52], [0.155, -0.51], [0.155, -0.49], [0.148, -0.485], [0, -0.485]], 24, ROSEWOOD);
  for (const y of [-0.4, -0.3]) turned(b, WARE, [[0.1465, y], [0.151, y + 0.003], [0.1465, y + 0.006]], 24, BAMBOO);
  for (let i = 0; i < 30; i += 1) {
    const a = (i / 30) * Math.PI * 2, [c, s] = [Math.cos(a), Math.sin(a)];
    rod(b, [[c * 0.148, -0.485, s * 0.148], [c * 0.148, -0.27, s * 0.148], [c * 0.11, -0.2, s * 0.11], [c * 0.02, -0.165, s * 0.02]], 0.0018, 3, BAMBOO);
  }
  rod(b, [[-0.146, -0.42, 0], [0.146, -0.42, 0]], 0.005, 5, TWIG);
  b.within(new THREE.Matrix4().makeRotationZ(-0.9).setPosition(0.02, -0.4, 0), () => {
    turned(b, WARE, [[0, -0.055], [0.014, -0.02], [0.022, 0.012], [0.019, 0.035], [0.015, 0.045], [0.0155, 0.055], [0.009, 0.068], [0, 0.074]], 10, { rough: 0.85, color: [0.13, 0.075, 0.032] });
    rod(b, [[0, -0.045, 0], [0, -0.12, 0]], [0.009, 0.006], 4, { rough: 0.85, color: [0.09, 0.05, 0.024] });
    rod(b, [[0.004, 0.07, 0], [0.008, 0.085, 0]], [0.004, 0.0008], 4, IRON);
  });
}

/** 日用杂物都贴着墙根或台基，不占走道。 */
function household(b: Builder, rand: () => number) {
  b.place(-17.3, 0, -25.2, 0.06, () => well(b, rand));
  b.place(-19.5, 0, -27.3, Math.PI / 2 + 0.06, () => broom(b, rand));
  b.place(13.4, 0, 27.76, 0.05, () => broom(b, rand));
  b.place(-3.3, 0, -35.42, 0.12, () => bambooChair(b));
  b.place(-4.3, 0, -35.4, -0.2, () => bambooChair(b));
  b.place(-12.35, 2.86, -13.72, 0.4, () => birdCage(b));
  const spare = (x: number, z: number, count: number) => {
    for (let i = 0; i < count; i += 1) b.place(x + rand() * 0.015, i * 0.055, z + rand() * 0.015, rand() * 6, () => {
      turned(b, WARE, [[0, 0.012], [0.075, 0.012], [0.08, 0], [0.09, 0], [0.13, 0.19], [0.145, 0.195], [0.147, 0.225], [0.133, 0.228], [0.12, 0.19], [0.08, 0.03], [0, 0.028]], 24, CLAY, (t) => 0.8 + i * 0.1 - (t > 0.6 ? 0.25 : 0));
    });
  };
  spare(-19.2, -24.3, 4);
  spare(-18.85, -24.05, 2);
}

/** 石料、砖料写入共用材质；陶瓷与杂物写入 "deco"，缸水写入 "glass"，荷叶写入 "paint"。 */
export function buildProps(): Builder {
  const b = new Builder();
  const rand = seeded(71);
  const count = { vat: 0, table: 0, pot: 0, bigPot: 0 };
  for (const { kind, x, z } of PROPS) {
    b.place(x, 0, z, kind === "vat" ? 0 : rand() * 0.2 - 0.1, () => {
      if (kind === "vat") lotusVat(b, rand, count.vat);
      else if (kind === "table") {
        stoneTable(b, rand);
        if (count.table === 0) teaSet(b, rand);
        else goBoard(b, rand);
      } else flowerPot(b, kind, Math.floor(count[kind] / 2));
    });
    count[kind] += 1;
  }
  household(b, rand);
  return b;
}

const ATLAS_W = 1024;
const ATLAS_H = 2048;

/** 缠枝莲、莲瓣、回纹：同一套笔画，fill 与 line 的灰度决定是浮雕还是青花。 */
function paintOrnament(ctx: CanvasRenderingContext2D, top: number, height: number, fill: number, line: number) {
  const ink = (v: number) => `rgb(${v},${v},${v})`;
  const W = ATLAS_W;
  const pen = height * 0.011;
  const each = (count: number, draw: (x: number, step: number) => void) => { for (let i = -1; i <= count; i += 1) draw((i * W) / count, W / count); };
  const shape = (trace: () => void, width = pen) => {
    ctx.beginPath(); trace(); ctx.closePath();
    ctx.fillStyle = ink(fill); ctx.fill();
    ctx.strokeStyle = ink(line); ctx.lineWidth = width; ctx.stroke();
  };
  const stroke = (width: number, trace: () => void) => {
    ctx.beginPath(); trace();
    ctx.strokeStyle = ink(Math.max(fill, line)); ctx.lineWidth = width; ctx.stroke();
  };
  ctx.save();
  ctx.lineCap = "round"; ctx.lineJoin = "round";
  ctx.beginPath(); ctx.rect(0, top, W, height); ctx.clip();
  for (const y of [0.045, 0.15, 0.17, 0.79, 0.81, 0.965]) stroke(height * 0.008, () => { ctx.moveTo(-9, top + y * height); ctx.lineTo(W + 9, top + y * height); });
  // 上沿回纹。
  each(14, (x, step) => stroke(pen * 1.5, () => {
    const [y0, h] = [top + height * 0.066, height * 0.068];
    ([[0.08, 1], [0.08, 0], [0.9, 0], [0.9, 0.78], [0.32, 0.78], [0.32, 0.34], [0.64, 0.34], [0.64, 0.52]] as const)
      .forEach(([u, v], i) => (i ? ctx.lineTo(x + u * step, y0 + v * h) : ctx.moveTo(x + u * step, y0 + v * h)));
  }));
  // 下沿仰莲瓣。
  each(9, (x, step) => {
    for (const inset of [0.05, 0.2]) shape(() => {
      const [l, r, b, t] = [x + step * inset, x + step * (1 - inset), top + height * 0.955, top + height * (0.825 + inset * 0.16)];
      ctx.moveTo(l, b); ctx.bezierCurveTo(l, (b + t) / 2, l + step * 0.1, t + 6, (l + r) / 2, t); ctx.bezierCurveTo(r - step * 0.1, t + 6, r, (b + t) / 2, r, b);
    });
  });
  // 主体缠枝：主茎起伏，枝蔓反卷，花开在波峰波谷。
  const mid = top + height * 0.48, amp = height * 0.125;
  const vine = (x: number) => mid + amp * Math.sin((x / W) * Math.PI * 4);
  stroke(pen * 2.1, () => { for (let x = -20; x <= W + 20; x += 8) { if (x === -20) ctx.moveTo(x, vine(x)); else ctx.lineTo(x, vine(x)); } });
  each(8, (x0, step) => {
    const x = x0 + step * 0.5, flip = Math.sin((x / W) * Math.PI * 4) > 0 ? -1 : 1, hand = Math.cos((x / W) * Math.PI * 4) > 0 ? 1 : -1;
    const y = vine(x);
    stroke(pen * 1.5, () => {
      for (let i = 0; i <= 34; i += 1) {
        const a = (i / 34) * Math.PI * 2.9, r = height * 0.14 * (1 - i / 42);
        const [px, py] = [x + hand * (Math.sin(a) * r), y + flip * (height * 0.14 - Math.cos(a) * r)];
        if (i) ctx.lineTo(px, py); else ctx.moveTo(px, py);
      }
    });
    for (let k = 0; k < 5; k += 1) {
      const lx = x + (k - 2) * step * 0.2, ly = vine(lx), a = -Math.PI / 2 + (k % 2 ? 1 : -1) * 0.7 + (k % 2 ? Math.PI : 0), size = height * 0.105;
      shape(() => {
        ctx.moveTo(lx, ly);
        ctx.quadraticCurveTo(lx + Math.cos(a - 0.6) * size * 0.7, ly + Math.sin(a - 0.6) * size * 0.7, lx + Math.cos(a) * size, ly + Math.sin(a) * size);
        ctx.quadraticCurveTo(lx + Math.cos(a + 0.7) * size * 0.45, ly + Math.sin(a + 0.7) * size * 0.45, lx, ly);
      }, pen * 0.7);
    }
  });
  each(4, (x0, step) => {
    const x = x0 + step * 0.5, y = vine(x), R = height * 0.2;
    for (const [count, reach, wide, turn] of [[9, 1, 0.3, 0], [7, 0.72, 0.27, 0.4], [5, 0.42, 0.24, 0.1]] as const) for (let i = 0; i < count; i += 1) {
      const a = turn + (i / count) * Math.PI * 2, [c, s] = [Math.cos(a), Math.sin(a)];
      const at = (u: number, v: number) => [x + (c * u - s * v) * R, y + (s * u + c * v) * R] as const;
      shape(() => {
        ctx.moveTo(...at(0.08, 0));
        ctx.bezierCurveTo(...at(reach * 0.35, wide), ...at(reach * 0.85, wide * 0.8), ...at(reach, 0));
        ctx.bezierCurveTo(...at(reach * 0.85, -wide * 0.8), ...at(reach * 0.35, -wide), ...at(0.08, 0));
      });
    }
    shape(() => ctx.arc(x, y, R * 0.13, 0, 7));
  });
  ctx.restore();
}

function paintBoard(ctx: CanvasRenderingContext2D, top: number, size: number) {
  const rand = seeded(8);
  for (let i = 0; i < 90; i += 1) {
    ctx.fillStyle = `rgba(255,255,255,${0.02 + rand() * 0.05})`;
    ctx.fillRect(rand() * size, top, 1 + rand() * 5, size);
  }
  ctx.strokeStyle = "#ddd"; ctx.fillStyle = "#ddd"; ctx.lineWidth = 1.6;
  const [edge, gap] = [size * 0.04, (size * 0.92) / 18];
  ctx.beginPath();
  for (let i = 0; i < 19; i += 1) {
    ctx.moveTo(edge + i * gap, top + edge); ctx.lineTo(edge + i * gap, top + size - edge);
    ctx.moveTo(edge, top + edge + i * gap); ctx.lineTo(size - edge, top + edge + i * gap);
  }
  ctx.stroke();
  for (const i of [3, 9, 15]) for (const j of [3, 9, 15]) { ctx.beginPath(); ctx.arc(edge + i * gap, top + edge + j * gap, 3.4, 0, 7); ctx.fill(); }
}

/** 盒式模糊；横向首尾相接，花纹绕缸一周没有接缝。 */
function blur(source: Float32Array, rows: number, radius: number): Float32Array {
  const out = new Float32Array(source.length), again = new Float32Array(source.length);
  const width = 1 / (radius * 2 + 1);
  for (let y = 0; y < rows; y += 1) for (let x = 0; x < ATLAS_W; x += 1) {
    let sum = 0;
    for (let k = -radius; k <= radius; k += 1) sum += source[y * ATLAS_W + ((x + k + ATLAS_W) % ATLAS_W)];
    out[y * ATLAS_W + x] = sum * width;
  }
  for (let y = 0; y < rows; y += 1) for (let x = 0; x < ATLAS_W; x += 1) {
    let sum = 0;
    for (let k = -radius; k <= radius; k += 1) sum += out[Math.min(rows - 1, Math.max(0, y + k)) * ATLAS_W + x];
    again[y * ATLAS_W + x] = sum * width;
  }
  return again;
}

/** 荷花缸取浮雕：凸处釉薄发黄褐，凹处积釉近黑；青花只上色、不起伏。 */
export function createWareTextures(): { map: THREE.DataTexture; normal: THREE.DataTexture } {
  const canvas = document.createElement("canvas");
  canvas.width = ATLAS_W;
  canvas.height = ATLAS_H;
  const ctx = canvas.getContext("2d", { willReadFrequently: true });
  const color = new Uint8Array(ATLAS_W * ATLAS_H * 4).fill(255);
  const normal = new Uint8Array(ATLAS_W * ATLAS_H * 4);
  for (let i = 0; i < normal.length; i += 4) normal.set([128, 128, 255, 255], i);
  const span = (row: keyof typeof WARE_ROWS) => [Math.round((1 - WARE_ROWS[row][1]) * ATLAS_H), Math.round((1 - WARE_ROWS[row][0]) * ATLAS_H)] as const;
  if (ctx) {
    ctx.fillStyle = "#000";
    ctx.fillRect(0, 0, ATLAS_W, ATLAS_H);
    const [vat, pot, board] = [span("vat"), span("pot"), span("board")];
    paintOrnament(ctx, vat[0], vat[1] - vat[0], 215, 70);
    paintOrnament(ctx, pot[0], pot[1] - pot[0], 95, 235);
    paintBoard(ctx, board[0], board[1] - board[0]);
    const pixels = ctx.getImageData(0, 0, ATLAS_W, ATLAS_H).data;
    const shades = new THREE.Color();
    const rows: [number, number, Rgb, Rgb][] = [
      [0, 890, [0.015, 0.0105, 0.006], [0.074, 0.038, 0.015]],
      [890, 1404, [0.52, 0.57, 0.58], [0.014, 0.03, 0.15]],
      [1404, 1945, [0.32, 0.2, 0.085], [0.02, 0.014, 0.01]],
    ];
    const relief = blur(blur(Float32Array.from({ length: 890 * ATLAS_W }, (_, i) => pixels[i * 4] / 255), 890, 2), 890, 2);
    for (const [from, to, low, high] of rows) {
      const ramp = Array.from({ length: 256 }, (_, i) => {
        shades.setRGB(low[0] + (high[0] - low[0]) * (i / 255), low[1] + (high[1] - low[1]) * (i / 255), low[2] + (high[2] - low[2]) * (i / 255), THREE.LinearSRGBColorSpace);
        return shades.getHex(THREE.SRGBColorSpace);
      });
      for (let i = from * ATLAS_W; i < to * ATLAS_W; i += 1) {
        // 数据贴图自下而上存放，与画布上下相反。
        const target = ((ATLAS_H - 1 - Math.floor(i / ATLAS_W)) * ATLAS_W + (i % ATLAS_W)) * 4;
        const hex = ramp[from === 0 ? Math.round(relief[i] * 255) : pixels[i * 4]];
        color[target] = hex >> 16; color[target + 1] = (hex >> 8) & 255; color[target + 2] = hex & 255;
        if (from !== 0 || i < ATLAS_W || i >= (to - 1) * ATLAS_W) continue;
        const x = i % ATLAS_W, line = i - x;
        const dx = relief[line + ((x + 1) % ATLAS_W)] - relief[line + ((x + ATLAS_W - 1) % ATLAS_W)], dy = relief[i - ATLAS_W] - relief[i + ATLAS_W];
        const l = 127 / Math.hypot(dx * 3.4, dy * 3.4, 1);
        normal[target] = 128 - dx * 3.4 * l; normal[target + 1] = 128 - dy * 3.4 * l; normal[target + 2] = 128 + l;
      }
    }
  }
  const texture = (data: Uint8Array<ArrayBuffer>, space: THREE.ColorSpace) => {
    const made = new THREE.DataTexture(data, ATLAS_W, ATLAS_H);
    made.colorSpace = space;
    made.wrapS = THREE.RepeatWrapping;
    made.minFilter = THREE.LinearMipmapLinearFilter;
    made.magFilter = THREE.LinearFilter;
    made.generateMipmaps = true;
    made.anisotropy = 8;
    made.needsUpdate = true;
    return made;
  };
  return { map: texture(color, THREE.SRGBColorSpace), normal: texture(normal, THREE.NoColorSpace) };
}
