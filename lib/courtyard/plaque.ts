/**
 * 雕作的通用做法（花叶、卷草、曲面），以及匾额「张府」、灯笼绸面、屏门斗方的画布贴图。
 * 匾字按笔画坐标运笔写成，不依赖系统字体，各平台看到的都是同一块匾。
 */
import * as THREE from "three";
import { seeded } from "@/lib/cottage/random";
import { Builder, type Part, type Rgb } from "@/lib/courtyard/builder";

type Vec3 = [number, number, number];
type Tint = Rgb | ((u: number, v: number) => Rgb);
const WHITE: Rgb = [1, 1, 1];
const TAU = Math.PI * 2;
const unit = (t: number) => Math.min(1, Math.max(0, t));

export const shade = (c: Rgb, k: number): Rgb => [c[0] * k, c[1] * k, c[2] * k];
export const pose = (x: number, y: number, z: number, rx = 0, ry = 0, rz = 0) =>
  new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(rx, ry, rz, "YXZ")).setPosition(x, y, z);

/** 参数曲面：dP/du × dP/dv 为正面，法线用差分求得。 */
export function sheet(b: Builder, part: Part, nu: number, nv: number, point: (u: number, v: number) => Vec3, tint: Tint = WHITE) {
  const eu = 0.3 / nu, ev = 0.3 / nv;
  const normal = (u: number, v: number, retry = true): Vec3 => {
    const [a, c, d, e] = [point(u + eu, v), point(u - eu, v), point(u, v + ev), point(u, v - ev)];
    const [ux, uy, uz, vx, vy, vz] = [a[0] - c[0], a[1] - c[1], a[2] - c[2], d[0] - e[0], d[1] - e[1], d[2] - e[2]];
    const n: Vec3 = [uy * vz - uz * vy, uz * vx - ux * vz, ux * vy - uy * vx];
    const l = Math.hypot(...n);
    // 收尖处边长为零，向内挪一点再取。
    if (l < 1e-13 && retry) return normal(u + (0.5 - u) * 0.2, v + (0.5 - v) * 0.2, false);
    return l < 1e-13 ? [0, 0, 1] : [n[0] / l, n[1] / l, n[2] / l];
  };
  const spots: Vec3[] = [];
  let first = 0;
  for (let j = 0; j <= nv; j += 1) {
    for (let i = 0; i <= nu; i += 1) {
      const u = i / nu, v = j / nv;
      const p = point(u, v);
      // 雕件不铺贴图：剁斧纹与砖缝不该从花瓣上穿过；绸面按约定取面内 0..1 坐标。
      const uv = part === "paper" ? [u, v] : part === "paint" ? [p[0] + p[2], p[1]] : [0.37, 0.61];
      const id = b.vertex(part, ...p, ...normal(u, v), uv[0], uv[1], typeof tint === "function" ? tint(u, v) : tint);
      if (!spots.length) first = id;
      spots.push(p);
    }
  }
  const face = (i: number, j: number, k: number) => {
    const [p, q, r] = [spots[i], spots[j], spots[k]];
    const area = Math.hypot(
      (q[1] - p[1]) * (r[2] - p[2]) - (q[2] - p[2]) * (r[1] - p[1]),
      (q[2] - p[2]) * (r[0] - p[0]) - (q[0] - p[0]) * (r[2] - p[2]),
      (q[0] - p[0]) * (r[1] - p[1]) - (q[1] - p[1]) * (r[0] - p[0]),
    );
    if (area > 2e-9) b.triangle(part, first + i, first + j, first + k);
  };
  const row = nu + 1;
  for (let j = 0; j < nv; j += 1) for (let i = 0; i < nu; i += 1) {
    const a = j * row + i;
    face(a, a + 1, a + row + 1);
    face(a, a + row + 1, a + row);
  }
}

/** 花叶：自 (x, y) 沿 angle 伸出，叶缘有浅裂、中脉下凹；bend 为叶尖偏转。 */
export function leaflet(b: Builder, part: Part, x: number, y: number, z: number, angle: number, length: number, width: number, lift: number, color: Rgb, bend = 0) {
  const c = Math.cos(angle), s = Math.sin(angle);
  sheet(b, part, length > 0.13 ? 6 : 4, 4, (u, v) => {
    const t = unit(u), q = v * 2 - 1, rib = Math.abs(q);
    const half = width * Math.sin(Math.PI * t ** 0.66) ** 0.62 * (0.88 + 0.12 * Math.cos(t * Math.PI * 7));
    const a = u * length, d = q * half + bend * length * t * t;
    const h = lift * Math.sin(Math.PI * t) ** 0.45 * (1 - Math.min(1, rib) ** 2.6 - 0.42 * Math.max(0, 1 - rib * 2.4));
    return [x + a * c - d * s, y + a * s + d * c, z + h];
  }, (_, v) => shade(color, [0.55, 1, 0.66][Math.round(2 - Math.abs(v * 4 - 2))]));
}

/** 每层花瓣：[瓣数, 根部半径, 外缘半径, 底高, 鼓起]，半径与高度均为相对值。 */
type Whorl = readonly [number, number, number, number, number];
export const PEONY: readonly Whorl[] = [[7, 0.28, 1, 0, 0.46], [6, 0.16, 0.74, 0.24, 0.44], [4, 0.04, 0.46, 0.5, 0.42]];
export const BUD: readonly Whorl[] = [[6, 0.2, 1, 0, 0.62], [5, 0.04, 0.58, 0.4, 0.5]];

/** 层叠的花朵，朝 +Z；瓣根压暗，花心一粒圆珠。拳头以下的小花减一档网格。 */
export function flower(b: Builder, part: Part, x: number, y: number, z: number, r: number, lift: number, color: Rgb, whorls = PEONY, heart: Rgb = color) {
  const [nu, nv] = r > 0.06 ? [4, 3] : [3, 2];
  whorls.forEach(([n, from, to, base, rise], layer) => {
    const half = (Math.PI / n) * 1.14;
    for (let i = 0; i < n; i += 1) {
      const turn = ((i + layer * 0.5) / n) * TAU + layer * 0.2;
      sheet(b, part, nu, nv, (u, v) => {
        const q = 1 - 2 * u, t = unit(v);
        const a = turn + q * half * (0.62 + 0.38 * Math.sin(Math.PI * Math.min(0.5, 0.2 + t * 0.5)));
        // 瓣尖当中有个浅缺口，才像牡丹而不是松塔。
        const d = r * (from + (to - from) * v * (1 - 0.28 * q ** 4 - 0.13 * Math.exp(-9 * q * q)));
        const h = lift * (base + rise * Math.sin(Math.PI * (0.16 + t * 0.84)) ** 0.7 * (1 - 0.6 * q ** 4));
        return [x + Math.cos(a) * d, y + Math.sin(a) * d, z + h];
      }, (u, v) => shade(color, (v < 0.2 ? 0.34 : v < 0.6 ? 0.8 : 1) * (Math.abs(u - 0.5) > 0.4 ? 0.62 : 1)));
    }
  });
  stud(b, part, x, y, z + lift * 0.55, r * 0.16, heart, nu * 2, nv);
}

/** 沿平面曲线扫出的卷草茎，两端收尖；round 为真时是两面可看的圆雕。 */
export function vine(b: Builder, part: Part, path: (t: number) => readonly [number, number], width: number, lift: number, color: Rgb, segments = 20, round = false) {
  const e = 0.01;
  sheet(b, part, round ? 6 : 4, segments, (u, v) => {
    const [x, y] = path(v), [x0, y0] = path(v - e), [x1, y1] = path(v + e);
    const l = Math.hypot(x1 - x0, y1 - y0) || 1;
    const taper = unit(Math.min(v * 7, (1 - v) * 9)) ** 0.6;
    const a = round ? Math.PI * (1 - 2 * u) : Math.PI * (1 - u);
    const across = Math.cos(a) * width * taper;
    return [x + ((y1 - y0) / l) * across, y - ((x1 - x0) / l) * across, Math.sin(a) * lift * taper];
  }, color);
}
/** 由外向内收卷的旋线。 */
export const curl = (cx: number, cy: number, r: number, start: number, turns: number) => (t: number) => {
  const a = start + turns * TAU * t, d = r * (1 - 0.86 * t);
  return [cx + Math.cos(a) * d, cy + Math.sin(a) * d] as const;
};

/** 门钉、鼓钉、花心：底有一圈裙边的半球，朝 +Z。 */
export function stud(b: Builder, part: Part, x: number, y: number, z: number, r: number, color: Rgb, sides = 9, rings = 4) {
  sheet(b, part, sides, rings, (u, v) => {
    const a = u * TAU;
    const f = Math.max(0, (v - 0.22) / 0.78) * Math.PI * 0.5;
    const d = v < 0.22 ? 1.22 - v : Math.cos(f);
    return [x + Math.cos(a) * r * d, y + Math.sin(a) * r * d, z + (v < 0.22 ? v * 0.5 : 0.11 + Math.sin(f) * 0.86) * r];
  }, color);
}

const PLAQUE = { width: 1.9, height: 0.75, frame: 0.1 } as const;

const W = 1536, H = 768;
/** 匾心占贴图上方，余下一条是边框用的金箔。 */
const FACE_ROWS = Math.round((W * PLAQUE.height) / PLAQUE.width);
const FACE_V = 1 - FACE_ROWS / H;

/** 笔画节点 [x, y, 笔锋半宽]，字格为 100 × 100，y 向下。 */
type Stroke = readonly (readonly [number, number, number])[];
const GLYPHS: Record<"张" | "府", readonly Stroke[]> = {
  张: [
    [[5, 18, 3.6], [10, 17.6, 4.2], [20, 14.6, 3.2], [29, 12.6, 4.4], [33, 15, 4.9], [30.5, 23, 3.9], [27.6, 32.4, 3.2]],
    [[9, 36.4, 3.2], [18, 35.2, 3], [28, 33, 3.4]],
    [[9.4, 35, 4], [7.6, 44, 3.6], [5.6, 54, 4.2], [8, 57.4, 3.4], [16, 55, 3.1], [24.6, 52.6, 4.4], [28, 55.6, 5], [27.4, 66, 4.6], [24.6, 79, 4.6], [20, 89, 4.6], [15.4, 91.6, 3.4], [10, 86.6, 1.8], [4.6, 83.4, 0.6]],
    [[42.6, 5, 2.2], [46.6, 8.4, 4.8], [48, 16, 4.9], [47.4, 40, 4.6], [46.6, 64, 4.6], [45.6, 80, 5], [43.6, 88, 5.2], [46, 92.6, 4.4], [54, 86, 3], [64.5, 76.6, 0.7]],
    [[71.5, 9.4, 2.6], [75, 13.4, 4.6], [71, 21, 4.3], [62.5, 29.6, 3], [53, 36.4, 0.9]],
    [[29.5, 51.6, 3.4], [35, 51, 4.2], [52, 46.8, 3.3], [70, 42, 3.6], [80, 41.4, 4.7], [84, 43.6, 3.2]],
    [[53, 48.6, 1.8], [58, 57, 3.4], [66, 69, 4.8], [75, 79.4, 6.4], [82, 83.6, 6.2], [90, 83, 3.6], [99, 80.6, 0.8]],
  ],
  府: [
    [[47, 2.6, 2.2], [53, 5.6, 4.4], [59, 11, 5.4], [60.6, 14, 4]],
    [[22, 22, 3.6], [28, 21.6, 4], [48, 19, 3.4], [68, 15.6, 3.7], [80, 14.8, 4.9], [85, 17.2, 3.2]],
    [[22.8, 22, 3.7], [24.4, 30, 4.5], [23, 46, 4.5], [18.4, 64, 4.1], [12, 79, 3], [3, 92, 0.8]],
    [[44, 29.6, 2.6], [47.4, 34, 4.5], [43.6, 43, 4.4], [35.6, 55, 3.2], [25, 66.4, 0.9]],
    [[40.6, 51, 3.4], [42.6, 59, 4.6], [41.6, 72, 4.5], [40, 84, 4.9], [40.4, 90.6, 3.8]],
    [[49, 51.4, 3.4], [55, 50.6, 4.1], [69, 47, 3.3], [84, 43.4, 3.9], [93, 44, 4.9], [97.4, 46.6, 3]],
    [[68.6, 28.4, 2.8], [73, 32, 4.9], [74.4, 42, 4.7], [74.6, 60, 4.6], [75.4, 76, 4.9], [73.6, 88, 5.4], [70, 94, 4.4], [65.6, 89, 2.2], [59, 82.6, 0.6]],
    [[52.6, 57.4, 2], [57.6, 61.6, 4.4], [61.6, 68, 5.2], [61.6, 71, 3.8]],
  ],
};

/** 斜执的笔锋沿样条拖过节点，得到横细竖粗、起收有顿的笔画。 */
function writeGlyph(context: CanvasRenderingContext2D, strokes: readonly Stroke[], x: number, y: number, size: number) {
  const k = size / 100;
  for (const stroke of strokes) {
    for (let i = 0; i < stroke.length - 1; i += 1) {
      const nodes = [stroke[Math.max(0, i - 1)], stroke[i], stroke[i + 1], stroke[Math.min(stroke.length - 1, i + 2)]];
      for (let s = 0; s <= 48; s += 1) {
        const t = s / 48;
        const [px, py, half] = ([0, 1, 2] as const).map((axis) => {
          const [a, b, c, d] = nodes.map((node) => node[axis]);
          return 0.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t * t * t);
        });
        context.beginPath();
        context.ellipse(x + px * k, y + py * k, Math.max(0.4, half) * k * 1.12, Math.max(0.4, half) * k * 0.84, -0.7, 0, Math.PI * 2);
        context.fill();
      }
    }
  }
}

function canvasOf(width: number, height: number) {
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const context = canvas.getContext("2d", { willReadFrequently: true });
  if (!context) throw new Error("无法创建匾额画布");
  return { canvas, context };
}

/** 三遍方框模糊，近似高斯。 */
function blur(source: Float32Array, width: number, height: number, radius: number): Float32Array {
  let from: Float32Array = source, to: Float32Array = new Float32Array(source.length);
  const pass = (count: number, length: number, step: number, line: number) => {
    for (let l = 0; l < count; l += 1) {
      const start = l * line;
      const at = (i: number) => from[start + Math.min(length - 1, Math.max(0, i)) * step];
      let sum = 0;
      for (let i = -radius; i <= radius; i += 1) sum += at(i);
      for (let i = 0; i < length; i += 1) {
        to[start + i * step] = sum / (radius * 2 + 1);
        sum += at(i + radius + 1) - at(i - radius);
      }
    }
    [from, to] = [to, from === source ? new Float32Array(source.length) : from];
  };
  for (let i = 0; i < 3; i += 1) {
    pass(height, width, 1, width);
    pass(width, height, width, 1);
  }
  return from;
}

/** 256 见方的可平铺噪声，双线性取样；逐像素分形噪声太慢。 */
function grain(seed: number) {
  const rand = seeded(seed);
  const cells = Float32Array.from({ length: 65536 }, rand);
  return (x: number, y: number) => {
    const ix = Math.floor(x), iy = Math.floor(y), fx = x - ix, fy = y - iy;
    const at = (i: number, j: number) => cells[((iy + j) & 255) * 256 + ((ix + i) & 255)];
    return (at(0, 0) * (1 - fx) + at(1, 0) * fx) * (1 - fy) + (at(0, 1) * (1 - fx) + at(1, 1) * fx) * fy;
  };
}

const step = (a: number, b: number, x: number) => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};

type PlaqueMaps = { map: THREE.Texture; normalMap: THREE.Texture; surfaceMap: THREE.Texture };

/** 黑漆金字匾：字面鼓起、贴金微皱，磨薄处露出朱砂底；漆面有细裂与浮灰。 */
export function createPlaqueMaps(): PlaqueMaps {
  const { context: pen } = canvasOf(W, H);
  pen.fillStyle = "#000";
  pen.fillRect(0, 0, W, H);
  pen.fillStyle = "#fff";
  const size = FACE_ROWS * 0.76;
  const top = FACE_ROWS * 0.125;
  writeGlyph(pen, GLYPHS.张, W * 0.27 - size / 2, top, size);
  writeGlyph(pen, GLYPHS.府, W * 0.73 - size / 2, top, size);
  pen.strokeStyle = "#fff";
  pen.lineWidth = 7;
  pen.strokeRect(30, 30, W - 60, FACE_ROWS - 60);
  pen.fillRect(0, FACE_ROWS, W, H - FACE_ROWS);
  const mask = Float32Array.from({ length: W * H }, () => 0);
  const ink = pen.getImageData(0, 0, W, H).data;
  for (let i = 0; i < mask.length; i += 1) mask[i] = ink[i * 4] / 255;
  const soft = blur(mask, W, H, 8);
  const noise = grain(41);

  const height = new Float32Array(W * H);
  for (let y = 0; y < H; y += 1) for (let x = 0; x < W; x += 1) {
    const i = y * W + x;
    const dome = Math.sqrt(Math.max(0, soft[i] * 2 - 1));
    height[i] = mask[i] * (y < FACE_ROWS ? 9 * (0.35 + 0.65 * dome) : 1)
      + mask[i] * (noise(x * 0.11, y * 0.11) * 1.1 + noise(x * 0.5, y * 0.5) * 0.45) + noise(x * 0.009, y * 0.009) * 1.2;
  }

  const layers = [0, 1, 2].map(() => new ImageData(W, H));
  const [color, normal, surface] = layers.map((layer) => layer.data);
  for (let y = 0; y < H; y += 1) for (let x = 0; x < W; x += 1) {
    const i = y * W + x, o = i * 4;
    const gold = mask[i];
    const dome = Math.max(0, soft[i] * 2 - 1);
    const blot = noise(x * 0.018 + 9, y * 0.018), fleck = noise(x * 0.23, y * 0.23) * 0.6 + noise(x * 0.61 + 5, y * 0.61) * 0.4;
    // 金箔先从棱上磨掉。
    const worn = gold * step(0.6, 0.86, fleck * 0.62 + (1 - dome) * 0.24 + blot * 0.16);
    const dust = step(0.35, 1, (y < FACE_ROWS ? y / FACE_ROWS : 0.4) * 0.75 + blot * 0.5) * 0.5 + fleck * 0.12;
    const leafTone = 0.86 + 0.2 * noise(x * 0.045, y * 0.045) - 0.12 * dust;
    const lacquer = [21 + 20 * dust, 17 + 18 * dust, 15 + 15 * dust];
    const leafed = [222 * leafTone, 181 * leafTone, 108 * leafTone];
    const bole = [118, 42, 22];
    for (let c = 0; c < 3; c += 1) color[o + c] = lacquer[c] * (1 - gold) + (leafed[c] * (1 - worn) + bole[c] * worn) * gold;
    const xl = height[i - (x > 0 ? 1 : 0)], xr = height[i + (x < W - 1 ? 1 : 0)];
    const yt = height[i - (y > 0 ? W : 0)], yb = height[i + (y < H - 1 ? W : 0)];
    const nx = (xl - xr) * 0.42, ny = (yb - yt) * 0.42, n = Math.hypot(nx, ny, 1);
    normal[o] = 127.5 + (127.5 * nx) / n; normal[o + 1] = 127.5 + (127.5 * ny) / n; normal[o + 2] = 127.5 + 127.5 / n;
    surface[o + 1] = 255 * ((0.24 + 0.34 * dust + 0.08 * fleck) * (1 - gold) + (0.34 + 0.16 * fleck + 0.3 * worn) * gold);
    surface[o + 2] = 255 * gold * (1 - worn);
    color[o + 3] = normal[o + 3] = surface[o + 3] = 255;
  }
  const [map, normalMap, surfaceMap] = layers.map((layer, i) => {
    const { canvas, context } = canvasOf(W, H);
    context.putImageData(layer, 0, 0);
    const texture = new THREE.CanvasTexture(canvas);
    texture.colorSpace = i === 0 ? THREE.SRGBColorSpace : THREE.NoColorSpace;
    texture.anisotropy = 8;
    return texture;
  });
  return { map, normalMap, surfaceMap };
}

/** 匾额几何：匾心一块板，四边是起缠枝花的贴金边框；原点在匾心，朝 +Z。 */
export function buildPlaque(): Builder {
  const b = new Builder();
  const { width: w, height: h, frame: f } = PLAQUE;
  b.quad("paint", [-w / 2, -h / 2, 0], [w / 2, -h / 2, 0], [w / 2, h / 2, 0], [-w / 2, h / 2, 0], WHITE, [0, FACE_V, 1, 1]);
  // 边框截面，自内向外：细棱、凹槽、外棱、外侧面。
  const section = [[0, 0], [0.006, 0.022], [0.016, 0.022], [0.022, 0.008], [f - 0.022, 0.008], [f - 0.015, 0.042], [f - 0.004, 0.046], [f, 0.04], [f, -0.04]] as const;
  for (let side = 0; side < 4; side += 1) {
    const [length, off] = side % 2 ? [h, w / 2] : [w, h / 2];
    b.within(pose(0, 0, 0, 0, 0, (side * Math.PI) / 2), () => {
      for (let i = 1; i < section.length; i += 1) {
        const [o0, z0] = section[i - 1], [o1, z1] = section[i];
        const [r0, r1] = [length / 2 + o0, length / 2 + o1];
        b.quad("cut", [-r0, off + o0, z0], [r0, off + o0, z0], [r1, off + o1, z1], [-r1, off + o1, z1], shade(WHITE, i === 4 ? 0.36 : 1));
      }
      const mid = off + f * 0.51, count = Math.round((length + f) / 0.155), pitch = (length + f) / count;
      const wave = (s: number) => mid + Math.sin((s / pitch) * Math.PI) * 0.014;
      b.within(pose(0, 0, 0.008), () => vine(b, "cut", (t) => { const s = (t - 0.5) * (length + f * 0.6); return [s, wave(s)]; }, 0.0045, 0.012, shade(WHITE, 0.9), count * 6));
      for (let i = 0; i < count; i += 1) {
        const s = (i + 0.5 - count / 2) * pitch;
        flower(b, "cut", s, mid, 0.008, 0.026, 0.026, WHITE, BUD);
        for (const d of [-1, 1]) leaflet(b, "cut", s + d * 0.026, mid, 0.008, d > 0 ? 0.35 : Math.PI + 0.35, 0.05, 0.013, 0.014, WHITE, 0.12);
      }
    });
  }
  b.quad("cut", [w / 2 + f, -h / 2 - f, -0.04], [-w / 2 - f, -h / 2 - f, -0.04], [-w / 2 - f, h / 2 + f, -0.04], [w / 2 + f, h / 2 + f, -0.04], shade(WHITE, 0.12));
  return b;
}

/** 边框的 uv 按位置取贴图下方的金箔条，匾心与边框就能共用一份材质。 */
export function toGiltUv(geometry: THREE.BufferGeometry): THREE.BufferGeometry {
  const uv = geometry.getAttribute("uv"), position = geometry.getAttribute("position");
  for (let i = 0; i < uv.count; i += 1) {
    const [x, y] = [position.getX(i), position.getY(i)];
    uv.setXY(i, x * 0.4 + y * 0.3 + position.getZ(i) * 1.7, (0.1 + 0.8 * Math.abs((((y * 1.3 + x * 0.17) % 1) + 1) % 1 * 2 - 1)) * FACE_V);
  }
  return geometry;
}

const RIBS = 16;

/** 灯笼绸面：map 为反射色，glow 为烛火透出的颜色；横向一周 16 根竹骨。 */
export function createSilkMaps(): { map: THREE.Texture; glow: THREE.Texture } {
  const width = 1024, height = 256;
  const weave = grain(7);
  const paint = (pixel: (rib: number, v: number, n: number) => Rgb) => {
    const { canvas, context } = canvasOf(width, height);
    const image = context.createImageData(width, height);
    for (let y = 0; y < height; y += 1) for (let x = 0; x < width; x += 1) {
      const at = ((x / width) * RIBS) % 1;
      const rib = Math.min(at, 1 - at) * 2;
      const n = weave(x * 0.9, y * 0.9) * 0.5 + weave(x * 0.05, y * 0.12) * 0.5;
      const [r, g, b] = pixel(rib, 1 - y / height, n);
      image.data.set([r, g, b, 255], (y * width + x) * 4);
    }
    context.putImageData(image, 0, 0);
    const texture = new THREE.CanvasTexture(canvas);
    texture.colorSpace = THREE.SRGBColorSpace;
    texture.wrapS = THREE.RepeatWrapping;
    texture.anisotropy = 4;
    return texture;
  };
  const band = (v: number) => step(0.075, 0.085, Math.min(v, 1 - v)) * (1 - step(0.115, 0.125, Math.min(v, 1 - v)));
  const map = paint((rib, v, n) => {
    const k = (0.66 + 0.34 * step(0, 0.1, rib)) * (0.86 + 0.24 * n);
    const gold = band(v);
    return [(150 + 50 * gold) * k, (19 + 120 * gold) * k, (15 + 55 * gold) * k];
  });
  const glow = paint((rib, v, n) => {
    // 烛火偏下，正对火苗处最亮，靠近铜盖处被挡暗。
    const heat = Math.exp(-(((v - 0.44) / 0.25) ** 2));
    const k = (0.5 + 0.5 * step(0, 0.12, rib)) * (0.88 + 0.16 * n) * (1 - 0.7 * band(v));
    return [(104 + 151 * heat) * k, (9 + 112 * heat * heat) * k, (4 + 22 * heat * heat) * k];
  });
  return { map, glow };
}

/** 屏门斗方：红地金字，四字各占一格。 */
export function createBlessingMap(): THREE.CanvasTexture {
  const cell = 256;
  const { canvas, context } = canvasOf(cell * 4, cell);
  const noise = grain(23);
  context.fillStyle = "#7d1f16";
  context.fillRect(0, 0, canvas.width, cell);
  context.textAlign = "center";
  context.textBaseline = "middle";
  [..."吉祥如意"].forEach((character, i) => {
    context.save();
    context.translate((i + 0.5) * cell, cell / 2);
    context.strokeStyle = "#b98c36";
    context.lineWidth = 7;
    context.strokeRect(-cell * 0.455, -cell * 0.455, cell * 0.91, cell * 0.91);
    context.lineWidth = 2;
    context.strokeRect(-cell * 0.415, -cell * 0.415, cell * 0.83, cell * 0.83);
    // 斗方以一角朝上贴在门上，字要先反转回正。
    context.rotate(Math.PI / 4);
    context.fillStyle = "#c79a3e";
    context.font = `900 ${cell * 0.56}px "Kaiti SC", "STKaiti", KaiTi, "Songti SC", serif`;
    context.fillText(character, 0, cell * 0.02);
    context.restore();
  });
  const image = context.getImageData(0, 0, canvas.width, cell);
  for (let i = 0; i < image.data.length; i += 4) {
    const x = (i / 4) % canvas.width, y = Math.floor(i / 4 / canvas.width);
    const k = 0.72 + 0.3 * noise(x * 0.04, y * 0.04) + 0.16 * noise(x * 0.4, y * 0.4);
    for (let c = 0; c < 3; c += 1) image.data[i + c] *= k;
  }
  context.putImageData(image, 0, 0);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 8;
  return texture;
}
