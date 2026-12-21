import { CatmullRomCurve3, Vector3 } from "three";
import type { Circuit } from "./circuits";

export const clamp = (n: number, min: number, max: number) => Math.max(min, Math.min(max, n));
export const wrap = (n: number, length: number) => ((n % length) + length) % length;
export const angle = (n: number) => Math.atan2(Math.sin(n), Math.cos(n));
export const lerp = (a: number, b: number, t: number) => a + (b - a) * t;

export interface TrackPoint {
  x: number;
  y: number;
  z: number;
  heading: number;
  grade: number;
  bank: number;
  bend: number;
  width: number;
}

export type FeatureKind = "cell" | "pad" | "jump";
export const RAMP_LENGTH = 8;
export const RAMP_GRADE = 0.061;
export interface Feature {
  kind: FeatureKind;
  distance: number;
  offset: number;
  radius: number;
}

export function roadPosition(point: TrackPoint, side = 0, height = 0) {
  return new Vector3(
    point.x + side * Math.cos(point.heading),
    point.y + side * point.bank + height,
    point.z + side * Math.sin(point.heading),
  );
}

export class Track {
  readonly length: number;
  readonly samples: TrackPoint[];
  readonly features: Feature[];
  readonly outline: { points: string; x: number; z: number; scale: number };
  readonly circuit: Circuit;

  constructor(circuit: Circuit) {
    this.circuit = circuit;
    const path = new CatmullRomCurve3(circuit.knots.map(p => new Vector3(...p)), true);
    path.arcLengthDivisions = 4096;
    this.length = path.getLength();
    const count = Math.ceil(this.length / 1.5);
    const positions = path.getSpacedPoints(count).slice(0, -1);
    const tangents = positions.map((_, i) =>
      positions[(i + 1) % count].clone().sub(positions[wrap(i - 1, count)]).normalize());
    const headings = tangents.map(v => Math.atan2(v.x, -v.z));
    this.samples = positions.map(({ x, y, z }, i) => {
      const bend = angle(headings[(i + 3) % count] - headings[wrap(i - 3, count)]) * count / (6 * this.length);
      const bank = -clamp(angle(headings[(i + 12) % count] - headings[wrap(i - 12, count)]) * 0.148, -0.185, 0.185);
      return { x, y, z, heading: headings[i], grade: tangents[i].y, bend, bank, width: circuit.width + Math.min(2.3, 62 * Math.abs(bend)) };
    });
    this.features = (["cell", "pad", "jump"] as const).flatMap(kind =>
      circuit[kind === "cell" ? "cells" : kind === "pad" ? "pads" : "jumps"].map(([at, lane]) => ({
        kind, distance: at * this.length, offset: lane * this.at(at * this.length).width,
        radius: kind === "cell" ? 1.65 : kind === "pad" ? 2.85 : 3.4,
      })));
    const xs = positions.map(p => p.x);
    const zs = positions.map(p => p.z);
    const w = Math.max(...xs) - Math.min(...xs);
    const h = Math.max(...zs) - Math.min(...zs);
    const scale = 168 / Math.max(w, h);
    const x = 100 - (Math.min(...xs) + w / 2) * scale;
    const z = 100 - (Math.min(...zs) + h / 2) * scale;
    const points = positions.filter((_, i) => i % 6 === 0)
      .map(p => `${(p.x * scale + x).toFixed(1)},${(p.z * scale + z).toFixed(1)}`).join(" ");
    this.outline = { points, x, z, scale };
  }

  at(distance: number): TrackPoint {
    const index = wrap(distance, this.length) / this.length * this.samples.length;
    const base = Math.floor(index);
    const a = this.samples[base];
    const b = this.samples[(base + 1) % this.samples.length];
    const t = index - base;
    return {
      x: lerp(a.x, b.x, t), y: lerp(a.y, b.y, t), z: lerp(a.z, b.z, t),
      heading: a.heading + angle(b.heading - a.heading) * t, grade: lerp(a.grade, b.grade, t),
      bank: lerp(a.bank, b.bank, t), bend: lerp(a.bend, b.bend, t), width: lerp(a.width, b.width, t),
    };
  }

  inTunnel(distance: number) {
    const at = wrap(distance, this.length) / this.length;
    return this.circuit.tunnels.some(([a, b]) => at >= a && at <= b);
  }

  rampHeight(distance: number, offset: number) {
    const d = wrap(distance, this.length);
    const ramp = this.features.find(f => f.kind === "jump" && d <= f.distance && d > f.distance - RAMP_LENGTH &&
      Math.abs(offset - f.offset) <= f.radius);
    return ramp ? (RAMP_LENGTH + d - ramp.distance) * RAMP_GRADE : 0;
  }
}
