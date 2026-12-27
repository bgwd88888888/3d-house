import { Vector3 } from "three";
import { Batch, sequence, v } from "./batch";
import { groundY } from "./earth";

const ash = 0x76695c;
const rust = 0x51372b;

function wire(batch: Batch, a: Vector3, b: Vector3, size: number) {
  const side = v(b.y - a.y, a.x - b.x, 0).normalize().multiplyScalar(size / 2);
  batch.quad(a.clone().sub(side), a.clone().add(side), b.clone().add(side), b.clone().sub(side), 0x33291f);
}

function telegraph(wood: Batch, steel: Batch, side: number) {
  const random = sequence(321 + side);
  let previous;
  for (let i = 0; i < 5; i++) {
    const z = -16 - i * 14 + side * 3;
    const x = side * (11.6 + i * 5 + side * 1.1);
    const y = groundY(x, z);
    const top = v(x + random(-1.85, 0.65), y + random(5.4, 7.2), z);
    const base = v(x, y - 0.42, z);
    wood.rod(base, top, 0.17, 0.082, ash, 8);
    const cross = top.clone().lerp(base, 0.095);
    const slope = (x - top.x) / (top.y - y);
    wood.beam(cross.clone().add(v(-1.35, -1.35 * slope, 0)), cross.clone().add(v(1.35, 1.35 * slope, 0)), 0.14, 0.14, ash);
    for (const offset of [-1.1, -0.57, 0.57, 1.1]) {
      const pin = cross.clone().add(v(offset, offset * slope, 0));
      wood.beam(top.clone().lerp(base, 0.2), pin, 0.05, 0.06, ash);
      steel.rod(pin, pin.clone().add(v(0, 0.28, 0)), 0.06, 0.076, 0x45473a);
      if (!previous || offset > 0.7) continue;
      const start = previous.cross.clone().add(v(offset, previous.slope * offset + 0.22, 0));
      const end = pin.add(v(0, 0.22, 0));
      const slack = random(1.2, 2.3);
      const snapped = offset > 0;
      let last = start;
      for (let j = 1; j <= 14; j++) {
        const t = j / 14;
        const p = start.clone().lerp(end, snapped ? t * 0.11 : t);
        p.y -= snapped ? 4 * t : 4 * slack * t * (1 - t);
        p.x += snapped ? 0.35 * Math.sin(5 * t) : 0;
        wire(steel, last, p, 0.025);
        last = p;
      }
    }
    previous = { cross, slope };
  }
}

function hedge(steel: Batch, x: number, z: number) {
  const center = v(x, groundY(x, z) + 0.48, z);
  const directions = [v(-0.68, 0.77, 0.26), v(0.67, 0.68, -0.29), v(0.32, 0.03, 0.87)];
  for (const direction of directions) {
    const a = center.clone().sub(direction);
    const b = center.clone().add(direction);
    steel.beam(a, b, 0.048, 0.16, rust);
    steel.beam(a, b, 0.16, 0.048, 0x584337);
  }
  steel.beam(center.clone().add(v(-0.16, 0, 0)), center.clone().add(v(0.16, 0, 0)), 0.27, 0.24, 0x312c28);
}

function concertina(wood: Batch, steel: Batch, side: number, d: number) {
  const random = sequence(301 + side + d);
  const start = d * 0.46 + (d <= 10 ? 0.6 : 1);
  let before;
  const nodes = 210;
  for (let i = 0; i <= nodes; i++) {
    const t = i / nodes;
    const angle = t * Math.PI * 26;
    const x = side * (start + 6 * t);
    const z = -d + 1.4 * t + 0.38 * Math.sin(angle);
    const r = Math.min(0.4, 0.12 + t * 1.4);
    const point = v(x, groundY(x, z) + r * (1 + Math.cos(angle)), z);
    if (before) wire(steel, before, point, d > 10 ? 0.019 : 0.013);
    if (i % 4 === 0) {
      const offset = v(0.053, random(-0.085, 0.085), random(-0.03, 0.03));
      wire(steel, point.clone().add(offset), point.clone().sub(offset), 0.012);
    }
    before = point;
  }
  let prev;
  for (let i = 0; i <= 4; i++) {
    const x = side * (start + 1.5 * i);
    const z = -d + i * 0.35;
    const base = v(x, groundY(x, z) - 0.13, z);
    const top = base.clone().add(v(random(-0.23, 0.44), i ? random(0.78, 1.6) : 0.31, 0.18));
    wood.beam(base, top, 0.08, 0.09, 0xac9582);
    if (prev) {
      for (const t of [0.16, 0.45]) {
        wire(steel, prev.top.clone().lerp(prev.base, t), top.clone().lerp(base, t), 0.014);
      }
    }
    prev = { top, base };
  }
}

function wreck(wood: Batch, steel: Batch) {
  const center = v(8.7, groundY(8.7, -10.4) + 0.39, -10.4);
  const point = (x: number, y: number, z: number) => center.clone().add(v(x, y, z));
  for (let i = 0; i < 7; i++) {
    wood.beam(point(-1.1, -0.22 + i * 0.072, -0.55 + i * 0.177),
      point(0.68 + Math.sin(i * 7) * 0.38, 0.21 + i * 0.072, -0.75 + i * 0.177), 0.075, 0.172, ash);
  }
  for (const sign of [-1, 1]) {
    wood.beam(point(-2.6, -0.41, sign * 0.4), point(0.88, 0.44, sign * 0.45), 0.112, 0.1, ash);
    const hub = point(0.13, 0.12 + 0.28 * sign, sign * 0.8);
    for (let i = 0; i < 16; i++) {
      const spoke = (n: number) => {
        const angle = Math.PI * n / 8;
        const y = Math.sin(angle) * 0.61;
        return hub.clone().add(v(Math.cos(angle) * 0.61, y, y * -0.32));
      };
      wood.rod(hub, spoke(i), 0.033, 0.019, ash);
      if (i < 12 || sign < 0) steel.beam(spoke(i), spoke(i + 1), 0.066, 0.085, rust);
    }
  }
}

export function barriers(wood: Batch, steel: Batch) {
  wreck(wood, steel);
  for (const side of [-1, 1]) {
    telegraph(wood, steel, side);
    for (const d of [8, 17]) concertina(wood, steel, side, d);
    for (const d of [6.2, 13.6, 16.8, 25.3, 29.1]) {
      hedge(steel, (2.48 + d * 0.48) * side, -d + 0.68 * side);
    }
  }
}
