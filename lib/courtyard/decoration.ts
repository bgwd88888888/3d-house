/**
 * 梁枋彩画：画在一张画布上的苏式彩画图集，每行一种构件，横向 0..1 对应一整间。
 *
 * 颜料取石青、石绿、朱砂、铅白与贴金，退晕由深到浅逐层描边；
 * 粉化、掉色与贴金的反光由 materials.ts 的 deco 着色器处理，这里只画完好的样子。
 */
import * as THREE from "three";
import { seeded } from "@/lib/cottage/random";

/** full 用于过厅、正房、垂花门与大门，plain 用于厢房、耳房、倒座、后罩房与游廊。 */
export const DECO_ROWS = {
  fullBeam: [0.76, 1],
  fullPurlin: [0.56, 0.74],
  plainBeam: [0.34, 0.54],
  plainPurlin: [0.16, 0.32],
  board: [0, 0.14],
} as const satisfies Record<string, readonly [number, number]>;
export type DecoRow = keyof typeof DECO_ROWS;

const WIDTH = 4096;
const HEIGHT = 2048;
/** 行与行之间多画几个像素，避免 mipmap 把邻行的颜色混进来。 */
const BLEED = 16;
/** 箍头一组（副箍头、连珠、回纹、连珠）的总宽。 */
const HOOP = 400;

type Ink = CanvasRenderingContext2D;
type Random = () => number;
type Point = readonly [number, number];
/** 退晕三色：深、中、浅。 */
type Shades = readonly [string, string, string];

const BLUE: Shades = ["#1d3a66", "#4c729f", "#a5bfd0"];
const GREEN: Shades = ["#1c5041", "#4a846b", "#a8c6b0"];
const RED: Shades = ["#7e271d", "#a94a35", "#d3a084"];
const PLUM: Shades = ["#4c3148", "#836681", "#c1adb8"];
const GOLD = "#b98f3e";
const WHITE = "#ded7c3";
const SILK = "#cfc3a3";
const BLACK = "#1b1917";
const LEAF = ["#24483a", "#3b6a4c", "#5d7f4d"] as const;

function polyline(points: readonly Point[]): Path2D {
  const path = new Path2D();
  points.forEach(([x, y], i) => (i ? path.lineTo(x, y) : path.moveTo(x, y)));
  return path;
}

function stroke(ink: Ink, path: Path2D, color: string, width: number) {
  ink.strokeStyle = color;
  ink.lineWidth = width;
  ink.stroke(path);
}

/** 退晕色块：由外到内为金线、白、浅、中、深。 */
function gradedShape(ink: Ink, path: Path2D, shades: Shades, unit: number) {
  ink.save();
  ink.clip(path);
  ink.fillStyle = shades[0];
  ink.fill(path);
  stroke(ink, path, shades[1], unit * 6);
  stroke(ink, path, shades[2], unit * 4);
  stroke(ink, path, WHITE, unit * 2);
  ink.restore();
  stroke(ink, path, GOLD, unit * 0.8);
}

/** 退晕线条，用于卡子与卷草。 */
function gradedLine(ink: Ink, path: Path2D, shades: Shades, width: number) {
  stroke(ink, path, GOLD, width * 1.26);
  stroke(ink, path, WHITE, width);
  stroke(ink, path, shades[2], width * 0.76);
  stroke(ink, path, shades[1], width * 0.52);
  stroke(ink, path, shades[0], width * 0.24);
}

/** 连珠带。 */
function beads(ink: Ink, x: number, width: number, height: number) {
  ink.fillStyle = BLACK;
  ink.fillRect(x, -BLEED, width, height + BLEED * 2);
  const count = Math.round(height / (width * 0.92));
  for (let i = -1; i <= count; i += 1) {
    const y = ((i + 0.5) / count) * height;
    for (const [color, radius] of [[RED[1], 0.4], [RED[2], 0.29], [WHITE, 0.14]] as const) {
      ink.fillStyle = color;
      ink.beginPath();
      ink.arc(x + width / 2, y, width * radius, 0, Math.PI * 2);
      ink.fill();
    }
  }
}

/** 回纹一格，画在边长为 1 的方格里。 */
const FRET: readonly Point[] = [
  [0, 1], [0, 0.08], [0.84, 0.08], [0.84, 0.78], [0.26, 0.78], [0.26, 0.34], [0.6, 0.34], [0.6, 0.56], [0.44, 0.56],
];

/** 箍头：从构件端头起的一整组竖带。 */
function hoop(ink: Ink, height: number, band: Shades, end: Shades) {
  for (const [color, width] of [[end[0], 86], [BLACK, 26]] as const) {
    ink.fillStyle = color;
    ink.fillRect(-BLEED, -BLEED, width + BLEED, height + BLEED * 2);
  }
  beads(ink, 86, 36, height);
  beads(ink, HOOP - 50, 36, height);
  const x0 = 122, x1 = HOOP - 50;
  const stripes: readonly (readonly [number, string])[] = [[0, GOLD], [7, WHITE], [16, band[2]], [28, band[1]], [42, band[0]]];
  for (const [inset, color] of stripes) {
    ink.fillStyle = color;
    ink.fillRect(x0 + inset, -BLEED, x1 - x0 - inset * 2, height + BLEED * 2);
  }
  const room = x1 - x0 - 116;
  const count = Math.max(1, Math.round(height / (room * 1.04)));
  const step = height / count;
  for (let i = 0; i < count; i += 1) {
    const flip = i % 2 ? -1 : 1;
    const cx = (x0 + x1) / 2, cy = (i + 0.5) * step;
    const path = polyline(FRET.map(([x, y]): Point => [cx + flip * (x - 0.42) * room, cy + (y - 0.52) * step * 0.94]));
    stroke(ink, path, GOLD, 17);
    stroke(ink, path, WHITE, 11);
    stroke(ink, path, band[2], 5);
  }
}

/** 硬卡子：直角回折的夔纹，开口朝间心。 */
function hardBracket(ink: Ink, x: number, width: number, height: number, shades: Shades) {
  const at = (points: readonly Point[]) => polyline(points.map(([u, v]): Point => [x + u * width, v * height]));
  for (const flip of [false, true]) {
    const y = (v: number) => (flip ? 1 - v : v);
    gradedLine(ink, at([[0.06, 0.5], [0.06, y(0.13)], [0.94, y(0.13)], [0.94, y(0.36)], [0.62, y(0.36)], [0.62, y(0.26)]]), shades, height * 0.075);
    gradedLine(ink, at([[0.06, y(0.36)], [0.42, y(0.36)], [0.42, y(0.5)]]), shades, height * 0.06);
  }
}

/** 从外向内收的卷涡。 */
function curl(cx: number, cy: number, radius: number, from: number, turns: number): Point[] {
  const steps = 30;
  return Array.from({ length: steps + 1 }, (_, i): Point => {
    const t = i / steps;
    const a = from + turns * Math.PI * 2 * t;
    const r = radius * (1 - 0.82 * t);
    return [cx + Math.cos(a) * r, cy + Math.sin(a) * r];
  });
}

/** 软卡子：上下对称的卷草。 */
function softBracket(ink: Ink, x: number, width: number, height: number, shades: Shades) {
  for (const s of [-1, 1]) {
    const y = (v: number) => height / 2 + s * v * height;
    const main = new Path2D();
    main.moveTo(x + width * 0.05, height / 2);
    main.bezierCurveTo(x + width * 0.02, y(0.32), x + width * 0.16, y(0.38), x + width * 0.36, y(0.36));
    for (const p of curl(x + width * 0.42, y(0.2), height * 0.16, s * Math.PI * 0.62, -s * 0.92)) main.lineTo(p[0], p[1]);
    const tail = new Path2D();
    tail.moveTo(x + width * 0.3, y(0.37));
    tail.bezierCurveTo(x + width * 0.55, y(0.42), x + width * 0.66, y(0.38), x + width * 0.76, y(0.34));
    for (const p of curl(x + width * 0.82, y(0.24), height * 0.11, s * Math.PI * 0.7, -s * 0.85)) tail.lineTo(p[0], p[1]);
    gradedLine(ink, tail, shades, height * 0.055);
    gradedLine(ink, main, shades, height * 0.07);
  }
}

function leaf(ink: Ink, x: number, y: number, length: number, angle: number, color: string) {
  ink.save();
  ink.translate(x, y);
  ink.rotate(angle);
  ink.fillStyle = color;
  ink.beginPath();
  ink.moveTo(0, 0);
  ink.quadraticCurveTo(length * 0.45, -length * 0.3, length, 0);
  ink.quadraticCurveTo(length * 0.45, length * 0.26, 0, 0);
  ink.fill();
  stroke(ink, polyline([[0, 0], [length * 0.86, 0]]), "rgba(214,206,170,0.45)", Math.max(1, length * 0.035));
  ink.restore();
}

/** 瓣边浅、花心深的小花，层数越多越像牡丹。 */
function blossom(ink: Ink, x: number, y: number, radius: number, shades: Shades, petals: number, layers: number, random: Random) {
  const turn = random() * 6.28;
  for (let layer = 0; layer < layers; layer += 1) {
    const r = radius * (1 - layer * 0.3);
    for (let i = 0; i < petals; i += 1) {
      const a = turn + layer * 0.5 + (i / petals) * Math.PI * 2;
      const px = x + Math.cos(a) * r * 0.56, py = y + Math.sin(a) * r * 0.56;
      const wash = ink.createRadialGradient(x, y, r * 0.1, px, py, r * 0.62);
      wash.addColorStop(0, shades[layer % 2]);
      wash.addColorStop(1, layer % 2 ? WHITE : shades[2]);
      ink.fillStyle = wash;
      ink.beginPath();
      ink.ellipse(px, py, r * 0.5, r * 0.4, a, 0, Math.PI * 2);
      ink.fill();
    }
  }
  ink.fillStyle = GOLD;
  ink.beginPath();
  ink.arc(x, y, radius * 0.15, 0, Math.PI * 2);
  ink.fill();
}

/** 折枝花：一枝两三朵，带叶。 */
function sprig(ink: Ink, x: number, y: number, size: number, shades: Shades, random: Random) {
  const lean = (random() - 0.5) * 0.7;
  for (let i = 0; i < 9; i += 1) {
    const a = lean + (i / 9) * Math.PI * 2 + random() * 0.4;
    leaf(ink, x + Math.cos(a) * size * 0.22, y + Math.sin(a) * size * 0.16, size * (0.34 + random() * 0.24), a, LEAF[i % 3]);
  }
  blossom(ink, x - size * 0.16, y + size * 0.03, size * 0.27, shades, 7, 3, random);
  blossom(ink, x + size * 0.22, y - size * 0.1, size * 0.18, shades, 6, 2, random);
}

/** 梅枝：老干分杈，枝头缀花。 */
function plumBranch(ink: Ink, x: number, y: number, length: number, angle: number, width: number, random: Random) {
  let [px, py, a] = [x, y, angle];
  const segments = 6;
  for (let i = 0; i < segments; i += 1) {
    a += (random() - 0.5) * 0.6;
    const nx = px + Math.cos(a) * length / segments, ny = py + Math.sin(a) * length / segments;
    stroke(ink, polyline([[px, py], [nx, ny]]), "#3a2c22", width * (1 - (i / segments) * 0.7));
    if (width > 3 && i > 0) plumBranch(ink, nx, ny, length * 0.42, a + (i % 2 ? 0.8 : -0.8), width * 0.42, random);
    if (width < 8) blossom(ink, nx + (random() - 0.5) * 9, ny + (random() - 0.5) * 9, 7 + random() * 7, RED, 5, 1, random);
    [px, py] = [nx, ny];
  }
}

/** 墨色山峦：轮廓由几层正弦叠成，向下晕开，再顺坡加短皴与苔点。 */
function ridge(ink: Ink, w: number, h: number, base: number, rise: number, color: string, fade: string, random: Random) {
  const phase = random() * 9;
  const top = (x: number) => {
    const t = x / w;
    const peak = Math.max(0, Math.sin(t * 7 + phase)) * 0.6 + Math.max(0, Math.sin(t * 17 + phase * 2)) * 0.3
      + Math.sin(t * 61 + phase) * 0.05 + Math.sin(t * 143 + phase * 3) * 0.025;
    return h * base - peak * h * rise;
  };
  const path = new Path2D();
  path.moveTo(0, h);
  for (let x = 0; x <= w; x += 4) path.lineTo(x, top(x));
  path.lineTo(w, h);
  const wash = ink.createLinearGradient(0, h * (base - rise), 0, h * (base + 0.12));
  wash.addColorStop(0, color);
  wash.addColorStop(1, fade);
  ink.fillStyle = wash;
  ink.fill(path);
  ink.globalAlpha = 0.3;
  for (let i = 0; i < w * 0.4; i += 1) {
    const x = random() * w, y = top(x) + random() ** 2 * h * rise * 0.7 + 2;
    const run = 5 + random() * 12, fall = Math.sign(top(x + 9) - top(x - 9)) || 1;
    stroke(ink, polyline([[x, y], [x + run * 0.7 * fall, y + run]]), i % 4 ? "#22393a" : "#dcd6bc", 1.1);
  }
  ink.globalAlpha = 1;
}

/** 松与杂树：一团团小点攒成树冠，比整块色片更像笔触。 */
function tree(ink: Ink, x: number, foot: number, height: number, random: Random) {
  const lean = (random() - 0.5) * height * 0.16;
  stroke(ink, polyline([[x, foot], [x + lean * 0.7, foot - height * 0.5], [x + lean, foot - height * 0.92]]), "#33281f", height * 0.032);
  for (let k = 0; k < 6; k += 1) {
    const cy = foot - height * (0.46 + k * 0.1), cx = x + lean + (random() - 0.5) * height * 0.34;
    const spread = height * (0.24 - k * 0.022);
    stroke(ink, polyline([[x + lean * 0.8, cy + height * 0.04], [cx, cy]]), "#33281f", height * 0.012);
    for (let i = 0; i < 70; i += 1) {
      const a = random() * 6.28, r = Math.sqrt(random());
      ink.fillStyle = LEAF[Math.min(2, Math.floor(random() * 1.6 + (Math.sin(a) < -0.2 ? 0.9 : 0)))];
      ink.beginPath();
      ink.ellipse(cx + Math.cos(a) * r * spread, cy + Math.sin(a) * r * spread * 0.3, 4.6, 1.8, random() * 0.8 - 0.4, 0, Math.PI * 2);
      ink.fill();
    }
  }
}

function pavilion(ink: Ink, x: number, y: number, s: number) {
  ink.fillStyle = "#c9b68e";
  ink.fillRect(x - s * 0.4, y - s * 0.42, s * 0.8, s * 0.42);
  ink.fillStyle = RED[0];
  for (const c of [-0.4, -0.14, 0.12, 0.36]) ink.fillRect(x + c * s, y - s * 0.44, s * 0.06, s * 0.44);
  ink.fillStyle = "#33383a";
  ink.beginPath();
  ink.moveTo(x - s * 0.66, y - s * 0.38);
  ink.quadraticCurveTo(x - s * 0.24, y - s * 0.52, x - s * 0.1, y - s * 0.86);
  ink.lineTo(x + s * 0.1, y - s * 0.86);
  ink.quadraticCurveTo(x + s * 0.24, y - s * 0.52, x + s * 0.66, y - s * 0.38);
  ink.fill();
}

function landscape(ink: Ink, w: number, h: number, random: Random) {
  const sky = ink.createLinearGradient(0, 0, 0, h);
  sky.addColorStop(0, "#9fb3b6");
  sky.addColorStop(0.45, "#d8cfb4");
  sky.addColorStop(1, "#a9b6a6");
  ink.fillStyle = sky;
  ink.fillRect(0, 0, w, h);
  ridge(ink, w, h, 0.6, 0.42, "#7f97a3", "rgba(205,200,178,0)", random);
  ridge(ink, w, h, 0.68, 0.38, "#4d7280", "rgba(178,186,166,0.1)", random);
  ridge(ink, w, h, 0.76, 0.26, "#3c6353", "rgba(120,146,116,0.7)", random);
  // 近水以横笔带过。
  for (let i = 0; i < 46; i += 1) {
    const y = h * (0.78 + random() * 0.2), x = random() * w, run = 30 + random() * 130;
    stroke(ink, polyline([[x, y], [x + run, y + (random() - 0.5) * 2]]), i % 3 ? "rgba(236,230,208,0.5)" : "rgba(62,96,104,0.45)", 1.6);
  }
  for (const side of [0, 1]) {
    // 两侧坡岸、亭子与松。
    const x = side ? w * 0.86 : w * 0.13;
    const bank = ink.createLinearGradient(0, h * 0.76, 0, h);
    bank.addColorStop(0, "#7c8057");
    bank.addColorStop(1, "#3f4c37");
    ink.fillStyle = bank;
    ink.beginPath();
    ink.ellipse(x, h * 0.98, w * 0.19, h * 0.21, 0, 0, Math.PI * 2);
    ink.fill();
    for (let i = 0; i < 160; i += 1) {
      const a = Math.PI + random() * Math.PI, r = 0.5 + random() * 0.5;
      const gx = x + Math.cos(a) * w * 0.18 * r, gy = h * 0.98 + Math.sin(a) * h * 0.2 * r;
      stroke(ink, polyline([[gx, gy], [gx + random() * 5 - 2.5, gy - 5 - random() * 5]]), LEAF[i % 3], 1.3);
    }
    if (side) pavilion(ink, x - w * 0.055, h * 0.84, h * 0.36);
    for (let t = 0; t < 4; t += 1) tree(ink, x + (t - 1.3) * w * 0.04 + (side ? w * 0.045 : 0), h * (0.86 + random() * 0.06), h * (0.42 + random() * 0.26), random);
  }
  stroke(ink, polyline([[w * 0.44, h * 0.84], [w * 0.46, h * 0.88], [w * 0.51, h * 0.88], [w * 0.535, h * 0.835]]), "#3a2c22", 5);
  stroke(ink, polyline([[w * 0.485, h * 0.87], [w * 0.485, h * 0.62]]), "#3a2c22", 3);
}

/** 两端内收成海棠瓣的长池子，用作枋心。 */
function panelPath(x: number, y: number, w: number, h: number): Path2D {
  const path = new Path2D();
  const a = h * 0.62;
  path.moveTo(x + a, y);
  path.lineTo(x + w - a, y);
  path.quadraticCurveTo(x + w - a * 0.34, y, x + w - a * 0.42, y + h * 0.25);
  path.quadraticCurveTo(x + w, y + h * 0.26, x + w, y + h / 2);
  path.quadraticCurveTo(x + w, y + h * 0.74, x + w - a * 0.42, y + h * 0.75);
  path.quadraticCurveTo(x + w - a * 0.34, y + h, x + w - a, y + h);
  path.lineTo(x + a, y + h);
  path.quadraticCurveTo(x + a * 0.34, y + h, x + a * 0.42, y + h * 0.75);
  path.quadraticCurveTo(x, y + h * 0.74, x, y + h / 2);
  path.quadraticCurveTo(x, y + h * 0.26, x + a * 0.42, y + h * 0.25);
  path.quadraticCurveTo(x + a * 0.34, y, x + a, y);
  path.closePath();
  return path;
}

/** 池子：外圈烟云退晕，里面铺绢色底作画。 */
function panel(ink: Ink, x: number, y: number, w: number, h: number, shades: Shades, unit: number, paint: (w: number, h: number) => void) {
  gradedShape(ink, panelPath(x, y, w, h), shades, unit);
  const inset = unit * 4.6;
  const inner = panelPath(x + inset, y + inset, w - inset * 2, h - inset * 2);
  ink.save();
  ink.clip(inner);
  ink.translate(x + inset, y + inset);
  ink.fillStyle = SILK;
  ink.fillRect(0, 0, w, h);
  paint(w - inset * 2, h - inset * 2);
  ink.restore();
  stroke(ink, inner, GOLD, unit * 0.7);
}

/** 流云：几笔卷涡拖出云尾。 */
function cloud(ink: Ink, x: number, y: number, size: number, shades: Shades) {
  for (const s of [-1, 1]) {
    const path = new Path2D();
    path.moveTo(x + s * size * 1.15, y + size * 0.3);
    path.quadraticCurveTo(x + s * size * 0.7, y + size * 0.42, x + s * size * 0.5, y + size * 0.12);
    for (const p of curl(x + s * size * 0.26, y, size * 0.27, s > 0 ? 0.3 : Math.PI - 0.3, -s * 0.9)) path.lineTo(p[0], p[1]);
    gradedLine(ink, path, shades, size * 0.17);
  }
}

/** 左右两半各画一遍；右半镜像，箍头与卡子才会对称。 */
function mirrored(ink: Ink, draw: () => void) {
  draw();
  ink.save();
  ink.translate(WIDTH, 0);
  ink.scale(-1, 1);
  draw();
  ink.restore();
}

function ground(ink: Ink, height: number, color: string) {
  ink.fillStyle = color;
  ink.fillRect(0, -BLEED, WIDTH, height + BLEED * 2);
}

const PAINTERS: Record<DecoRow, (ink: Ink, h: number, random: Random) => void> = {
  fullBeam(ink, h, random) {
    ground(ink, h, GREEN[0]);
    mirrored(ink, () => {
      hoop(ink, h, BLUE, GREEN);
      softBracket(ink, HOOP + 22, 330, h, BLUE);
      for (const y of [0.2, 0.8]) cloud(ink, 1296, h * y, h * 0.09, PLUM);
      cloud(ink, 652, h * 0.5, h * 0.08, RED);
    });
    panel(ink, 830, h * 0.17, 430, h * 0.66, RED, 5, (w, ph) => plumBranch(ink, 0, ph * 0.95, w * 1.05, -0.5, 13, random));
    panel(ink, WIDTH - 1260, h * 0.17, 430, h * 0.66, PLUM, 5, (w, ph) => sprig(ink, w * 0.46, ph * 0.52, ph * 0.86, RED, random));
    panel(ink, 1330, h * 0.05, WIDTH - 2660, h * 0.9, BLUE, 9, (w, ph) => landscape(ink, w, ph, random));
  },
  fullPurlin(ink, h, random) {
    ground(ink, h, BLUE[0]);
    mirrored(ink, () => {
      hoop(ink, h, GREEN, BLUE);
      hardBracket(ink, HOOP + 24, 300, h, GREEN);
    });
    for (let i = 0; i < 4; i += 1) {
      const x = 860 + i * 250;
      for (const at of [x, WIDTH - x]) {
        if (i % 2) cloud(ink, at, h * 0.5, h * 0.24, RED);
        else sprig(ink, at, h * 0.5, h * 0.62, i ? PLUM : RED, random);
      }
    }
    panel(ink, 1790, h * 0.1, WIDTH - 3580, h * 0.8, GREEN, 6, (w, ph) => {
      const bunch = [[0.5, 0.95, RED], [0.2, 0.6, PLUM], [0.8, 0.6, BLUE]] as const;
      for (const [at, size, shades] of bunch) sprig(ink, w * at, ph * (0.6 - size * 0.1), ph * size, shades, random);
    });
  },
  plainBeam(ink, h) {
    ground(ink, h, "#1d4437");
    mirrored(ink, () => hoop(ink, h, BLUE, GREEN));
    const frame = new Path2D();
    frame.rect(HOOP + 34, h * 0.13, WIDTH - HOOP * 2 - 68, h * 0.74);
    stroke(ink, frame, BLACK, 15);
    stroke(ink, frame, GOLD, 5);
  },
  plainPurlin(ink, h) {
    ground(ink, h, "#5a2019");
    mirrored(ink, () => hoop(ink, h, GREEN, BLUE));
    for (const y of [0.2, 0.8]) stroke(ink, polyline([[HOOP, h * y], [WIDTH - HOOP, h * y]]), GOLD, 5);
  },
  board(ink, h, random) {
    ground(ink, h, "#84291d");
    const count = 14;
    for (let i = 0; i < count; i += 1) {
      const x = ((i + 0.5) / count) * WIDTH;
      if (i % 2) cloud(ink, x, h * 0.48, h * 0.3, i % 4 === 1 ? BLUE : GREEN);
      else sprig(ink, x, h * 0.5, h * 0.66, i % 4 ? PLUM : RED, random);
    }
    for (const y of [0.06, 0.94]) stroke(ink, polyline([[0, h * y], [WIDTH, h * y]]), GOLD, 6);
  },
};

export function createDecoTexture(): THREE.CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = WIDTH;
  canvas.height = HEIGHT;
  const ink = canvas.getContext("2d");
  if (ink) {
    ink.lineJoin = "round";
    ink.lineCap = "round";
    const random = seeded(1736);
    for (const [row, [v0, v1]] of Object.entries(DECO_ROWS) as [DecoRow, readonly [number, number]][]) {
      const top = (1 - v1) * HEIGHT, height = (v1 - v0) * HEIGHT;
      ink.save();
      ink.beginPath();
      ink.rect(0, top - BLEED, WIDTH, height + BLEED * 2);
      ink.clip();
      ink.translate(0, top);
      PAINTERS[row](ink, height, random);
      ink.restore();
    }
  }
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.wrapS = THREE.RepeatWrapping;
  texture.anisotropy = 8;
  return texture;
}
