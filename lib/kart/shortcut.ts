import { CubicBezierCurve3, Vector3 } from "three";
import type { BranchPlan } from "./branchPlans";
import type { Circuit } from "./circuits";
import type { Driver } from "./grid";
import type { TrackPoint } from "./track";

const throat = 6.05;
const apron = 84;
const smooth = (x: number) => x * x * (3 - 2 * x);
const radians = (a: number) => Math.atan2(Math.sin(a), Math.cos(a));

function closestIndex(points: TrackPoint[], [x, z]: [number, number]) {
  let nearest = Infinity, index = 0;
  for (let i = 0; i < points.length; i++) {
    const d = (points[i].x - x) ** 2 + (points[i].z - z) ** 2;
    if (d < nearest) {
      nearest = d;
      index = i;
    }
  }
  return index;
}

// Short spurs leave and rejoin on differently banked bends.
function spur(a: TrackPoint, b: TrackPoint, cut: BranchPlan) {
  const shift = (throat + cut.width) * cut.side;
  const edge = (p: TrackPoint) => new Vector3(p.x + shift * Math.cos(p.heading), p.y + shift * p.bank, p.z + shift * Math.sin(p.heading));
  const start = edge(a), end = edge(b);
  const span = Math.hypot(end.x - start.x, end.z - start.z);
  const tangent = (p: TrackPoint) => new Vector3(Math.sin(p.heading), p.grade / Math.sqrt(1 - p.grade ** 2), -Math.cos(p.heading));
  const first = start.clone().addScaledVector(tangent(a), span * cut.handles[0]);
  const last = end.clone().addScaledVector(tangent(b), -span * cut.handles[1]);
  return new CubicBezierCurve3(start, first, last, end).getPoints(Math.ceil(span * 2));
}

function bypass(a: TrackPoint, b: TrackPoint, cut: NonNullable<Circuit["cut"]>) {
  const { side, width, bow } = cut;
  const span = Math.hypot(b.x - a.x, b.z - a.z);
  const path: Vector3[] = [];
  const count = Math.ceil(span);
  for (let i = 0; i <= count; i++) {
    const t = i / count, u = 1 - t;
    const sweep = Math.sin(Math.PI * t) ** 2;
    const shift = side * (throat + width + 2.4 * smooth(Math.min(1, i / 34, (count - i) / 34)) + bow * sweep * (1 + 0.48 * Math.sin(2 * Math.PI * t)));
    const y = a.y + (b.y - a.y) * smooth(t) + span * (a.grade * u - b.grade * t) * u * t;
    const point = new Vector3(a.x * u + b.x * t + shift * Math.cos(a.heading), y, a.z * u + b.z * t + shift * Math.sin(a.heading));
    path.push(point);
  }
  return path;
}

// Sample both branch shapes by arc length, preserving actual driving speed.
function sampleBranch(a: TrackPoint, b: TrackPoint, cut: NonNullable<Circuit["cut"]> | BranchPlan) {
  const { width } = cut;
  const path = "handles" in cut ? spur(a, b, cut) : bypass(a, b, cut);
  const count = path.length - 1;
  const lengths = [0];
  for (let i = 1; i <= count; i++) lengths.push(lengths[i - 1] + path[i - 1].distanceTo(path[i]));
  const length = lengths[count], steps = Math.ceil(length / 1.5);
  let last = 0;
  const positions = Array.from({ length: steps + 1 }, (_, i) => {
    const d = length * i / steps;
    while (last < count - 1 && lengths[last + 1] < d) last++;
    return path[last].clone().lerp(path[last + 1], (d - lengths[last]) / (lengths[last + 1] - lengths[last]));
  });
  const tangents = positions.map((_, i) => positions[Math.min(i + 1, steps)].clone().sub(positions[Math.max(0, i - 1)]).normalize());
  const headings = tangents.map(v => Math.atan2(v.x, -v.z));
  headings[0] = a.heading;
  headings[steps] = b.heading;
  const samples = positions.map(({ x, y, z }, i) => {
    const bend = radians(headings[Math.min(i + 3, steps)] - headings[Math.max(i - 3, 0)]) * steps / (length * 6);
    const blend = Math.min(1, i / 16, (steps - i) / 16);
    const bank = -blend * Math.max(-0.14, Math.min(0.14, bend * 5)) + (1 - blend) * (i < steps / 2 ? a.bank : b.bank);
    return { x, y, z, heading: headings[i], grade: tangents[i].y, bank, bend, width };
  });
  return { length, samples };
}

export function shortcut(points: TrackPoint[], lap: number, cut: NonNullable<Circuit["cut"]> | BranchPlan) {
  const index = (at: number | [number, number]) => typeof at === "number" ? Math.round(at * points.length) : closestIndex(points, at);
  const entry = index(cut.entry), exit = index(cut.exit);
  const start = entry * lap / points.length, end = exit * lap / points.length;
  const { samples, length } = sampleBranch(points[entry], points[exit], cut);
  const name = "name" in cut ? cut.name : "近道";
  const speed = "speed" in cut ? cut.speed ?? 0 : 0;
  const secondLap = "secondLap" in cut && !!cut.secondLap;
  const gate = start - apron;
  const { width, side } = cut;
  const shift = (throat + width) * side;
  const ratio = length / (end - start);
  // Main-line progress is shared by the timing, checkpoints and leader board.
  function progress(d: number, travel: number) {
    const next = d + travel / ratio;
    if (next < start) return start + (next - start) * ratio;
    if (next > end) return end + (next - end) * ratio;
    return next;
  }
  function opening(d: number) {
    const gap = d <= start + 1e-6 ? start - d : d >= end - 1e-6 ? d - end : apron;
    return gap < apron ? width * 2 * smooth(1 - gap / apron) : 0;
  }
  function bounds(d: number, normal: number) {
    const gap = Math.min(Math.abs(start - d), Math.abs(end - d));
    return gap < 58 ? throat + (normal - throat) * smooth(gap / 58) : normal;
  }
  return { name, speed, secondLap, gate, start, end, side, width, shift, throat, samples, length, ratio, progress, opening, bounds };
}

export type Shortcut = ReturnType<typeof shortcut>;

// Use whole metres for a stable key across server and client curve sampling.
export function forkId(cut: Shortcut, car: Driver, lapLength: number) {
  return Math.round(cut.start + Math.floor(car.distance / lapLength) * lapLength);
}

export function canEnter(cut: Shortcut, car: Driver, lapLength: number) {
  if (cut.secondLap) return car.distance >= lapLength;
  if (!cut.speed) return true;
  return car.openFork === forkId(cut, car, lapLength) || car.speed * 3.6 >= cut.speed;
}

export function gateRequirement(cut: Shortcut) {
  if (cut.secondLap) return "第 2 圈";
  return cut.speed ? "≥ " + cut.speed + " km/h" : "";
}
