import { CatmullRomCurve3, Vector3 } from "three";
import { branchPlans } from "./branchPlans";
import { shortcut, type Shortcut } from "./shortcut";
import type { Circuit } from "./circuits";
import { APPROACH, rampPlan, rampSurface, type Ramp } from "./stunts";

export const clamp = (n: number, min: number, max: number) => Math.max(min, Math.min(max, n));
export const wrap = (n: number, length: number) => ((n % length) + length) % length;
export const angle = (n: number) => Math.atan2(Math.sin(n), Math.cos(n));
export const lerp = (a: number, b: number, t: number) => a + (b - a) * t;

export interface RoadPose { distance: number; offset: number; height: number; shortcut: boolean }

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

function roadWidth(circuit: Circuit, at: number, length: number, bend: number) {
  let width = circuit.width;
  for (const [start, end, throat] of circuit.narrows) {
    if (at < start || at > end) continue;
    const t = Math.min(1, Math.min(at - start, end - at) * length / 51);
    width = lerp(width, throat, t * t * (3 - 2 * t));
    break;
  }
  return width + Math.min(2.3, 62 * Math.abs(bend));
}

export class Track {
  readonly length: number;
  readonly relief: number;
  readonly samples: TrackPoint[];
  readonly cut?: Shortcut;
  readonly cuts: Shortcut[];
  readonly features: Feature[];
  readonly stunts: Ramp[];
  readonly gaps: Ramp[];
  readonly outline: { points: string; cut?: string; cuts: string[]; x: number; z: number; scale: number };
  readonly circuit: Circuit;

  constructor(circuit: Circuit) {
    this.circuit = circuit;
    const path = new CatmullRomCurve3(circuit.knots.map(p => new Vector3(...p)), true);
    // Keep arc-length lookup accurate on long courses with closely spaced switchbacks.
    // Rounded routes already carry a knot every 8–14 metres.
    path.arcLengthDivisions = circuit.knots.length * (circuit.knots.length > 500 ? 32 : 192);
    this.length = path.getLength();
    const count = Math.ceil(this.length / 1.5);
    const positions = path.getSpacedPoints(count).slice(0, -1);
    const tangents = positions.map((_, i) =>
      positions[(i + 1) % count].clone().sub(positions[wrap(i - 1, count)]).normalize());
    const headings = tangents.map(v => Math.atan2(v.x, -v.z));
    this.samples = positions.map(({ x, y, z }, i) => {
      const bend = angle(headings[(i + 3) % count] - headings[wrap(i - 3, count)]) * count / (6 * this.length);
      const arc = angle(headings[(i + 12) % count] - headings[wrap(i - 12, count)]);
      const bank = -clamp(arc * 0.148, -0.185, 0.185);
      const width = roadWidth(circuit, i / count, this.length, arc * count / (24 * this.length));
      return { x, y, z, heading: headings[i], grade: tangents[i].y, bend, bank, width };
    });
    const spur = branchPlans[circuit.id];
    const plans = circuit.cut ? [circuit.cut, spur] : [spur];
    this.cuts = plans.map(plan => shortcut(this.samples, this.length, plan));
    this.cut = this.cuts[0];
    for (const cut of this.cuts) {
      for (const [i, p] of this.samples.entries()) p.width = cut.bounds(i * this.length / count, p.width);
    }
    this.stunts = rampPlan(circuit, this.length, this.samples);
    this.gaps = this.stunts.filter(ramp => ramp.gap);
    this.features = (["cell", "pad", "jump"] as const).flatMap(kind =>
      circuit[kind === "cell" ? "cells" : kind === "pad" ? "pads" : "jumps"].map(([at, lane]) => ({
        kind, distance: at * this.length, offset: lane * this.at(at * this.length).width,
        radius: kind === "cell" ? 1.65 : kind === "pad" ? 2.85 : 3.4,
      })));
    const heights = positions.map(p => p.y);
    this.relief = Math.round(Math.max(...heights) - Math.min(...heights));
    const xs = positions.map(p => p.x);
    const zs = positions.map(p => p.z);
    const w = Math.max(...xs) - Math.min(...xs);
    const h = Math.max(...zs) - Math.min(...zs);
    const scale = 168 / Math.max(w, h);
    const x = 100 - (Math.min(...xs) + w / 2) * scale;
    const z = 100 - (Math.min(...zs) + h / 2) * scale;
    const draw = (samples: { x: number; z: number }[]) => samples.filter((_, i) => i % 6 === 0)
      .map(p => `${(p.x * scale + x).toFixed(1)},${(p.z * scale + z).toFixed(1)}`).join(" ");
    const cuts = this.cuts.map(cut => draw(cut.samples));
    this.outline = { points: draw(positions), cut: cuts[0], cuts, x, z, scale };
  }

  // Branch intervals never overlap. Distance plus the existing route bit
  // identifies the deck for network snapshots and recorded time trials.
  branchAt(distance: number) {
    const d = wrap(distance, this.length);
    // Replay distances are rounded to decimetres at either end.
    return this.cuts.find(cut => d >= cut.start - 0.051 && d <= cut.end + 0.051);
  }

  nextCut(distance: number) {
    const d = Math.max(0, distance) % this.length;
    return this.cuts.find(cut => cut.start > d);
  }

  nearFork(distance: number, side: number, margin = 84) {
    return this.cuts.some(cut => cut.side === side &&
      (Math.abs(distance - cut.start) < margin || Math.abs(distance - cut.end) < margin));
  }

  nearBranch(x: number, z: number, radius: number) {
    for (const cut of this.cuts) {
      for (let i = 0; i < cut.samples.length; i += 4) {
        const p = cut.samples[i];
        if ((p.x - x) ** 2 + (p.z - z) ** 2 < (p.width + radius) ** 2) return true;
      }
    }
    return false;
  }

  at(distance: number, branch = false): TrackPoint {
    const d = wrap(distance, this.length);
    const route = branch ? this.branchAt(distance) : undefined;
    const samples = route?.samples ?? this.samples;
    const index = route ? clamp((d - route.start) / (route.end - route.start), 0, 1) * (samples.length - 1) :
      d / this.length * samples.length;
    const base = Math.floor(index);
    const a = samples[base];
    const b = samples[(base + 1) % samples.length];
    const t = index - base;
    return {
      x: lerp(a.x, b.x, t), y: lerp(a.y, b.y, t), z: lerp(a.z, b.z, t),
      heading: a.heading + angle(b.heading - a.heading) * t, grade: lerp(a.grade, b.grade, t),
      bank: lerp(a.bank, b.bank, t), bend: lerp(a.bend, b.bend, t), width: lerp(a.width, b.width, t),
    };
  }

  advance(distance: number, travel: number, branch: boolean) {
    const cut = branch && this.branchAt(distance);
    if (!cut) return distance + travel;
    const d = wrap(distance, this.length);
    return distance - d + cut.progress(d, travel);
  }

  look(car: { distance: number; shortcut: boolean }, ahead: number) {
    return this.at(this.advance(car.distance, ahead, car.shortcut), car.shortcut);
  }

  clearance(distance: number, width: number, side: number, branch = false) {
    if (branch) return width;
    const d = wrap(distance, this.length);
    for (const cut of this.cuts) {
      if (side !== cut.side) continue;
      const extra = cut.opening(d);
      if (extra) return width + extra;
    }
    return width;
  }

  onBridge(distance: number) {
    const [from, to] = this.circuit.bridge;
    const at = wrap(distance, this.length) / this.length;
    return at >= from && at <= to;
  }

  inTunnel(distance: number) {
    const at = wrap(distance, this.length) / this.length;
    return this.circuit.tunnels.some(([a, b]) => at >= a && at <= b);
  }

  // Drivers can steer across the full width after takeoff, including from a
  // one-sided ramp. Keep overhead scenery clear through the boosted landing.
  nearFlight(distance: number, margin = 6) {
    return this.stunts.some(r => distance > r.at - APPROACH - margin && distance < r.at + (r.gap ? 158 : 135) + margin) ||
      this.features.some(f => f.kind === "jump" && distance > f.distance - RAMP_LENGTH - margin && distance < f.distance + 88 + margin);
  }

  gapAt(distance: number) {
    const at = wrap(distance, this.length);
    return this.gaps.find(ramp => at >= ramp.at - 1e-6 && at < ramp.at + ramp.gap - 1e-6);
  }

  takeoff({ distance, offset, height, shortcut }: RoadPose) {
    if (height || shortcut) return;
    const d = wrap(distance, this.length);
    const ramp = this.stunts.find(r => d >= r.at - APPROACH && d <= r.at);
    if (ramp) return rampSurface(ramp, d, offset);
    const jump = this.features.find(f => f.kind === "jump" && d <= f.distance && d > f.distance - RAMP_LENGTH &&
      Math.abs(offset - f.offset) <= f.radius);
    if (jump) return { height: (RAMP_LENGTH + d - jump.distance) * RAMP_GRADE, pitch: RAMP_GRADE, bank: 0 };
  }
}
