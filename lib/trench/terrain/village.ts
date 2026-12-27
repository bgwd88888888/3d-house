import { Batch, sequence, v } from "./batch";
import { groundY } from "./earth";

const timber = 0x61544a;
const soot = 0x393a38;
const plaster = 0xfff4da;
const tiles = [0x747675, 0x606466, 0x565350, 0x7b796f];

function dwelling(stone: Batch, wood: Batch, x: number, z: number, yaw: number, ruined: boolean) {
  const random = sequence(Math.abs(x * 141 + z * 39));
  const y = groundY(x, z) - 0.4;
  const p = (a: number, h: number, b: number) =>
    v(x + Math.cos(yaw) * a + Math.sin(yaw) * b, y + h, z + Math.cos(yaw) * b - Math.sin(yaw) * a);
  const eave = random(3.3, 4.8) + (z < -75 && !ruined ? 2.32 : 0);
  const ridge = eave + random(1.4, 1.96);
  const r = random(3.6, 4.8);
  const span = 3.05;
  const shade = ruined ? 0xa29787 : plaster;
  const front = (a: number, b: number, low: number, high: number, color: number, depth = 0.33) =>
    stone.beam(p(a, (low + high) / 2, span), p(b, (low + high) / 2, span), high - low, depth, color);

  // Recess the dark room behind actual gaps in the walls.
  stone.beam(p(-r, eave / 2, -span), p(r, eave / 2, -span), eave + 1, 0.21, 0x524c42);
  for (const sign of [-1, 1]) {
    const side = sign * r;
    const broken = ruined && sign === 1;
    const peak = broken ? 1.45 : ridge + 0.22;
    for (let j = 0; j < 8; j++) {
      const b = span * (j / 4 - 1);
      const top = broken ? random(0.51, 2.66) : peak - Math.floor(Math.abs(j - 3.5)) * 0.46;
      stone.beam(p(side, top * 0.5 - 0.5, b), p(side, top * 0.5 - 0.5, b + span / 4), top + 1, 0.36, shade);
      stone.beam(p(side, top, b - 0.08), p(side, top, b + span / 4 + 0.08), 0.17, 0.49, soot);
    }
    if (broken) {
      for (let i = 0; i < 7; i++) {
        front(0.8 + i * 0.44, 1.24 + i * 0.44, -1, random(0.22, 1.65), 0x97887a);
      }
      continue;
    }
    const center = r * 0.57;
    front(sign * 0.78, sign * (center - 0.65), -1, eave, shade);
    front(sign * (center + 0.65), side, -1, eave, shade);
    front(sign * (center - 0.65), sign * (center + 0.65), -1, 1.3, shade);
    front(sign * (center - 0.65), sign * (center + 0.65), 2.69, eave, shade);
    front(sign * 0.78, side, 0.36, 0.62, 0x5d5348, 0.4);
    for (const a of [0.77, r - 0.22]) {
      wood.beam(p(sign * a, 0.1, span + 0.19), p(sign * a, eave, span + 0.19), 0.19, 0.18, timber);
    }
    for (let j = -3; j <= 3; j++) {
      const a = sign * (center + j * 0.21);
      wood.beam(p(a, 1.3, span), p(a, 2.7, span), 0.056, 0.07, timber);
    }
    wood.beam(p(sign * center - 0.72, 1.96, span), p(sign * center + 0.72, 1.96, span), 0.078, 0.08, timber);
  }
  if (!ruined) front(-0.78, 0.78, 2.76, eave, shade);

  const cutoff = ruined ? random(-0.32, 0.43) * r : r;
  const curve = (a: number, t: number, sign: number) => {
    const lift = 0.39 * t * t * (1 + (a / r) ** 6);
    return p(a, ridge - (ridge - eave + 0.4) * t + lift, sign * t * (span + 0.85));
  };
  for (const sign of [-1, 1]) {
    wood.beam(curve(-r, 0.93, sign), curve(ruined ? r * 0.72 : r, 0.93, sign), 0.18, 0.17, timber);
    for (let a = -r; a < r; a += 0.24) {
      const broken = ruined && a > cutoff + random(-0.36, 0.18);
      if (broken && random() < 0.72) continue;
      const max = broken ? random(0.1, 0.96) : 1;
      const tint = tiles[Math.floor(random(0, tiles.length))];
      for (let i = 0; i < 3; i++) {
        const t = i * max / 3;
        const next = (i + 1) * max / 3;
        const b = Math.min(r, a + 0.24);
        stone.quad(curve(a, t, sign), curve(b, t, sign), curve(b, next, sign), curve(a, next, sign), tint);
      }
      if (z > -48) {
        const lip = curve(a, max, sign);
        stone.rod(curve(a, max * 0.91, sign), lip, 0.085, 0.081, soot, 5);
      }
    }
  }
  wood.beam(p(-r, ridge, 0), p(ruined ? r * 0.74 : r, ridge, 0), 0.2, 0.19, timber);
  stone.beam(p(-r - 0.27, ridge + 0.1, 0), p(cutoff, ridge + 0.1, 0), 0.22, 0.32, soot);
  if (ruined) {
    for (let j = 0; j < 6; j++) {
      wood.beam(p(random(0, r), 0.1, random(0, 3)), p(random(0, r), random(1, eave), random(-2, 3)), 0.15, 0.15, timber);
    }
  }
}

function tower(stone: Batch, x: number, z: number) {
  const y = groundY(x, z);
  for (let level = 0; level < 5; level++) {
    const base = y + level * 2.86;
    const radius = 3.68 - 0.42 * level;
    const body = radius * 0.68;
    const point = (n: number, r: number, h: number) => v(
      x + Math.cos(n * Math.PI / 4) * r, base + h, z + Math.sin(n * Math.PI / 4) * r,
    );
    for (let i = 0; i < 8; i++) {
      stone.quad(point(i, body, -0.7), point(i, body, 2.5), point(i + 1, body, 2.5), point(i + 1, body, -0.7), 0xb8ada0);
      const top = level === 4 ? 4.66 : 3.3;
      const neck = level === 4 ? 0.07 : body * 0.73;
      for (const delta of [0, 0.5]) {
        const n = i + delta;
        const a = point(n, delta ? radius * 0.92 : radius, delta ? 2 : 2.46);
        const b = point(n + 0.5, delta ? radius : radius * 0.92, delta ? 2.46 : 2);
        stone.quad(a, b, point(n + 0.5, neck, top), point(n, neck, top), 0x4d5151);
        stone.beam(a, b, 0.12, 0.1, soot);
      }
    }
  }
  stone.rod(v(x, y + 15.2, z), v(x, y + 17.9, z), 0.18, 0.03, soot);
}

export function village(stone: Batch, wood: Batch) {
  for (const [x, z, yaw] of [[-18, -24, 0.57], [25, -35, -0.78], [-27, -40, 0.76], [38, -55, -0.36]]) {
    dwelling(stone, wood, x, z, yaw, true);
  }
  for (const [x, z, yaw] of [[-39, -68, 0.45], [-27, -77, 0.72], [-10, -71, 0.57], [3, -91, -0.32],
    [12, -68, -0.53], [21, -77, 0.45], [35, -70, -0.77], [42, -83, -0.65]]) {
    dwelling(stone, wood, x, z, yaw, z > -74);
  }
  const random = sequence(711);
  for (const [x, z] of [[-12, -19], [16, -25], [-15, -63], [6, -64], [28, -67]]) {
    const side = Math.sign(x);
    for (let i = 0; i < 20; i++) {
      const a = x + side * i * 0.51;
      const top = groundY(a, z) + 0.95 + 0.56 * Math.sin(i * 0.68) + random(-0.39, 0.47);
      const b = a + side * 0.51;
      stone.beam(v(a, top - 1.24, z), v(b, top - 1.24, z), 2.48, 0.5, i % 3 ? 0xc1ac93 : 0xb4a590);
      stone.beam(v(a, top, z), v(b, top, z), 0.14, 0.58, 0x827a70, random(-0.24, 0.24));
    }
  }
  tower(stone, -23, -91);
}
