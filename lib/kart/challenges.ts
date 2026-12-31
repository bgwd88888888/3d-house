import { courseThemes, type SurfaceKind } from "./courseThemes";
import { inHelix } from "./helix";
import type { Track } from "./track";

type Lap = 0 | 1;
interface Target { id: number; lap: Lap }
export interface SurfaceZone extends Target {
  kind: SurfaceKind;
  start: number;
  end: number;
  offset: number;
  width: number;
}
export interface FlightGate extends Target {
  launch: number;
  launchOffset: number;
  source: number;
  at: number;
  offset: number;
  height: number;
  radius: number;
  landingStart: number;
  landingEnd: number;
  landingOffset: number;
  landingWidth: number;
}
export interface RoadProp extends Target {
  at: number;
  side: number;
  moving: boolean;
}
interface Challenges {
  zones: SurfaceZone[];
  flights: FlightGate[];
  props: RoadProp[];
}
const cache = new WeakMap<Track, Challenges>();

// Place the hoop near the apex of the ballistic arc. A platform jump
// includes the powered takeoff, so its target is higher and further out.
function flightsFor(track: Track, first: number): FlightGate[] {
  const gates: FlightGate[] = [];
  const launches = track.features.flatMap((f, source) =>
    f.kind === "jump" ? [{ launch: f.distance, offset: f.offset, gap: false, source }] : []);
  track.stunts.forEach((r, index) => {
    if (r.gap) launches.push({ launch: r.at, offset: 0, gap: true, source: track.features.length + index });
  });
  for (const { launch, offset, gap, source } of launches.sort((a, b) => a.launch - b.launch)) {
    const end = launch + (gap ? 121 : 68);
    const at = launch + (gap ? 39 : 22);
    if (end > track.length - 30 || track.inTunnel(at) || inHelix(track, at) ||
        track.cuts.some(c => launch < c.end + 15 && end > c.start - 25) ||
        track.stunts.some(r => r.at > launch && r.at - 22 < end)) continue;
    const side = Math.sign(offset) || (source % 2 ? 1 : -1);
    // A pair of lap variants shares the same two slots in the driver's
    // pickup history. The stored lap number distinguishes the runs.
    const id = first + gates.length;
    for (const lap of [0, 1] as const) {
      gates.push({
        id, source, launch, launchOffset: offset, lap, at,
        offset: offset * 0.78 + side * (lap ? -1.35 : 0.65),
        height: gap ? 8.2 : 3.3, radius: gap ? 3.05 : 2.35,
        landingStart: launch + (gap ? 75 : 40), landingEnd: end,
        landingOffset: side * (lap ? -2.35 : 2.35), landingWidth: lap ? 5 : 6,
      });
    }
  }
  return gates;
}

// Pick a clear section close to each authored landmark. Keep approach
// aprons, stunt runouts and the line through existing pickups readable.
function section(track: Track, plan: Challenges, target: number, span: number, turn: boolean) {
  let best = -1, score = -Infinity;
  for (let shift = -210; shift <= 210; shift += 6) {
    const at = target * track.length + shift;
    const a = at - span, b = at + span;
    if (a < 155 || b > track.length - 95 || inHelix(track, a) || inHelix(track, b) ||
        track.cuts.some(c => a < c.end + 92 && b > c.start - 112) ||
        track.stunts.some(r => a < r.at + 140 && b > r.at - 40) ||
        track.features.some(f => f.kind === "jump" && a < f.distance + 88 && b > f.distance - 22) ||
        plan.zones.some(z => a < z.end + 28 && b > z.start - 28) ||
        plan.props.some(p => Math.abs(p.at - at) < 95)) continue;
    const bend = track.at(at).bend;
    const benefit = turn ? 4600 * Math.abs(bend) : -1850 * Math.abs(bend);
    const conflict = track.features.some(f => f.distance > a - 10 && f.distance < b + 16);
    const weight = benefit - Math.abs(shift) - (conflict ? 145 : 0);
    if (weight > score) {
      score = weight;
      best = at;
    }
  }
  return best;
}

function planCourse(track: Track): Challenges {
  const theme = courseThemes[track.circuit.id];
  const first = track.features.length + track.stunts.length;
  const flights = flightsFor(track, first);
  const plan: Challenges = { zones: [], props: [], flights };
  let next = first + flights.length;
  const { kind } = theme;
  const turn = kind === "gutter" || kind === "lantern";
  theme.lines.forEach((target, i) => {
    const span = turn ? 30 : 44;
    const at = section(track, plan, target, span, turn);
    if (at < 0) return;
    const p = track.at(at);
    const side = Math.sign(p.bend) || (i % 2 ? -1 : 1);
    const id = next++;
    for (const lap of [0, 1] as const) {
      const sign = lap && !turn ? -side : side;
      const width = kind === "gutter" ? 3.1 : lap ? 5.8 : 5;
      const offset = sign * (kind === "gutter" ? 4.65 : 2.95);
      const center = at + (lap ? 6 : -6);
      plan.zones.push({ id, lap, kind, start: center - span + 6, end: center + span - 6, offset, width });
    }
  });
  theme.props.forEach((target, i) => {
    const at = section(track, plan, target, 19, false);
    if (at < 0) return;
    const id = next++;
    for (const lap of [0, 1] as const) {
      plan.props.push({ id, lap, at, side: (i + lap) % 2 ? -1 : 1, moving: !!lap && i % 2 === 0 });
    }
  });
  return plan;
}

export function challengesFor(track: Track): Challenges {
  let plan = cache.get(track);
  if (!plan) {
    plan = planCourse(track);
    cache.set(track, plan);
  }
  return plan;
}
