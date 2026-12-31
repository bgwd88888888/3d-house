import { cancelDrift, cancelTurbo, drive, DT, type Cue } from "./drive";
import { createDriver, DRIVERS, LAPS, POINTS, TRACE_LIMIT, type Controls, type Driver, type Mode } from "./grid";
import { draft, raceLine, resolveContacts } from "./rivals";
import { ItemBattle } from "./items";
import { forkChoice } from "./rivalStyle";
import { APPROACH, endTrick } from "./stunts";
import { colorsFor } from "./paint";
import { angle, lerp, wrap, type Track } from "./track";

export interface Entrant {
  name: string;
  kart: number;
  racer: number;
  scheme: number;
  pet?: number;
}

export interface RaceOptions {
  track: Track;
  mode: Mode;
  level: number;
  kart: number;
  scheme?: number;
  entrants?: Entrant[];
  slot?: number;
}

export type Trace = number[];
type RaceInput = Controls | (Controls | undefined)[];

function controlsFor(input: RaceInput, car: Driver, player: Driver) {
  return Array.isArray(input) ? input[car.id] : car === player ? input : undefined;
}

const TRACE_STRIDE = 5;
const TRACE_INTERVAL = 12;
// Keep the five-value local replay format. The shortcut tag sits outside
// the valid lateral range and is removed before interpolating the two poses.
const BRANCH_TAG = 10000;
export function sampleGhost(trace: Trace, elapsed: number, track?: Track) {
  const p = elapsed / (TRACE_INTERVAL * DT);
  const at = Math.floor(p) * TRACE_STRIDE;
  if (at + TRACE_STRIDE >= trace.length || at < 0) return null;
  const read = (i: number) => lerp(trace[at + i], trace[at + i + TRACE_STRIDE], p % 1);
  const yaw = trace[at + 2] / 100;
  const rotation = angle(trace[at + TRACE_STRIDE + 2] / 100 - yaw);
  const distance = read(0) / 10;
  const before = trace[at + 1] > BRANCH_TAG / 2;
  const after = trace[at + TRACE_STRIDE + 1] > BRANCH_TAG / 2;
  const cut = before === after ? undefined : track?.branchAt(trace[at + (before ? 0 : TRACE_STRIDE)] / 10);
  const d = track && wrap(distance, track.length);
  const shortcut = before === after ? before : !!(cut && d !== undefined && d >= cut.start && d < cut.end);
  const offsetAt = (i: number, branch: boolean) => (trace[at + i + 1] - (branch ? BRANCH_TAG : 0)) / 100 +
    (Number(branch) - Number(shortcut)) * (cut?.shift ?? 0);
  const offset = lerp(offsetAt(0, before), offsetAt(TRACE_STRIDE, after), p % 1);
  return { distance, offset, shortcut, yaw: yaw + rotation * (p % 1), height: read(3) / 100, drift: read(4) };
}

export function ghostDelta(trace: Trace, distance: number, time: number) {
  const target = distance * 10;
  if (time < 0 || !trace.length || target < trace[0]) return;
  if (target === trace[0]) return time;
  // First crossing also works when the recorded driver stopped or reversed.
  for (let i = TRACE_STRIDE; i < trace.length; i += TRACE_STRIDE) {
    if (trace[i] < target) continue;
    const before = trace[i - TRACE_STRIDE];
    const fraction = (target - before) / (trace[i] - before);
    return time - (i / TRACE_STRIDE - 1 + fraction) * TRACE_INTERVAL * DT;
  }
}

export function rank(field: Driver[]) {
  return field.slice().sort((a, b) => {
    if (a.finish && b.finish) return a.finish - b.finish;
    if (a.finish || b.finish) return a.finish ? -1 : 1;
    return b.distance - a.distance;
  });
}

export function awardPoints(order: Driver[], totals: number[]) {
  const scores = totals.slice();
  order.forEach((car, place) => { scores[car.id] = (scores[car.id] || 0) + POINTS[place]; });
  return scores;
}

export function cupOrder(order: Driver[], points: number[]) {
  return order.slice().sort((a, b) => points[b.id] - points[a.id]);
}

export class Race {
  readonly track: Track;
  readonly mode: Mode;
  readonly level: number;
  readonly cars: Driver[];
  readonly player: Driver;
  readonly entrants?: (Entrant & { ai?: boolean })[];
  readonly cues: Cue[][];
  readonly battle?: ItemBattle;
  readonly scheme: number;
  readonly trace: Trace = [];
  readonly events: Cue[] = [];
  private readonly silent: Cue[] = [];
  private readonly paths: { entry: number; cut: boolean }[] = [];
  private ticks = -360;
  time = -3;
  sector = 0;
  split = 0;
  splitAt = -100;

  constructor({ track, mode, kart, level, scheme = 0, entrants, slot = 0 }: RaceOptions) {
    this.track = track;
    this.mode = mode;
    this.level = level;
    this.entrants = entrants?.slice();
    this.cars = DRIVERS.slice(0, mode === "trial" ? 1 : DRIVERS.length).map((_, id) => {
      const car = createDriver(id, entrants?.[0].kart ?? kart, mode === "trial", entrants ? id : undefined);
      const entry = entrants?.[id];
      if (entry) {
        car.model = entry.kart;
        car.paint = colorsFor(entry.kart, entry.scheme).paint;
      }
      return car;
    });
    this.player = this.cars[slot];
    this.cues = this.cars.map(car => car === this.player ? this.events : []);
    this.scheme = entrants?.[slot].scheme ?? scheme;
    if (!entrants) this.player.paint = colorsFor(kart, scheme).paint;
    if (mode === "items") this.battle = new ItemBattle(track, this.cars);
  }

  resetCar(car = this.player) {
    if (this.time < 0 || car.finish || car.invulnerable) return;
    car.offset = car.speed = car.yaw = car.push = car.height = car.vertical = car.airTime = car.wheel = 0;
    car.slide = car.slipstream = 0;
    cancelTurbo(car);
    car.invulnerable = 1.25;
    endTrick(car);
    car.airBoost = false;
    const gap = !car.shortcut && this.track.gapAt(car.distance);
    if (gap) car.distance += gap.at - wrap(car.distance, this.track.length) - APPROACH - 4;
    cancelDrift(car);
    this.cues[car.id].push("reset");
  }

  step(input: RaceInput) {
    if (!Array.isArray(input) && this.player.finish) return;
    this.ticks++;
    this.time = this.ticks * DT;
    if (this.ticks <= 0) {
      this.startGrid(input);
      return;
    }
    for (const car of this.cars) {
      if (car.finish) continue;
      const before = car.distance;
      draft(car, this.cars);
      const controls = controlsFor(input, car, this.player);
      if (controls) drive(this.track, car, controls, 1, this.cues[car.id], this.time);
      else if (this.time > 0.09 + car.id * 0.038) {
        const branch = this.track.nextCut(before);
        // Choose once before the apron, while there is still room to change lanes.
        if (branch) {
          const entry = car.laps.length * this.track.length + branch.start;
          if (this.paths[car.id]?.entry !== entry && before >= entry - 142) {
            this.paths[car.id] = { entry, cut: forkChoice(this.track, car, this.cars, this.level) };
          }
        }
        const ai = raceLine(this.track, car, this.cars, this.level, this.paths[car.id]?.cut);
        this.silent.length = 0;
        drive(this.track, car, ai.input, ai.pace, this.silent, this.time);
      }
      this.crossings(car, before);
    }
    resolveContacts(this.cars, this.events, this.entrants ? this.cues : undefined);
    if (!Array.isArray(input)) this.battle?.step(this.time, !!input.item);
    if (this.mode === "trial" && this.ticks % TRACE_INTERVAL === 0) this.record();
  }

  private startGrid(input: RaceInput) {
    for (const car of this.cars) {
      const controls = controlsFor(input, car, this.player);
      if (!controls) {
        if (!this.ticks && car.id <= this.level * 2) car.miniTime = this.level === 2 ? 1.05 : 0.77;
        continue;
      }
      if (controls.gas && (!car.heldGas || (controls.boost && !car.heldBoost))) car.launch = this.time;
      car.heldGas = controls.gas;
      car.heldBoost = controls.boost;
      const cues = this.cues[car.id];
      if (this.ticks === 0) {
        cues.push("go");
        if (controls.gas && car.launch >= -0.45) {
          car.miniTime = 1.05;
          cues.push("launch");
        }
      } else if (this.ticks % 120 === 0) cues.push("tick");
    }
    if (!this.ticks && this.mode === "trial") this.record();
  }

  private record() {
    const { distance, offset, yaw, height, slide } = this.player;
    if (this.time <= TRACE_LIMIT) this.trace.push(Math.round(distance * 10), Math.round(offset * 100) + (this.player.shortcut ? BRANCH_TAG : 0), Math.round(yaw * 100), Math.round(height * 100), Math.round(slide * 100) / 100);
  }

  private crossings(car: Driver, before: number) {
    const line = (car.laps.length + 1) * this.track.length;
    if (car === this.player) {
      const sector = Math.floor(3 * car.distance / this.track.length);
      if (sector > this.sector && sector % 3) {
        this.sector = sector;
        this.split = this.time - car.lapStart;
        this.splitAt = this.time;
      }
    }
    if (car.distance < line) return;
    const stamp = this.time - DT * (car.distance - line) / (car.distance - before);
    car.laps.push(stamp - car.lapStart);
    car.lapStart = stamp;
    if (car.laps.length === LAPS) car.finish = stamp;
    this.cues[car.id].push(car.finish ? "finish" : "lap");
  }
}

export function raceResult(race: Race) {
  // Classify unfinished drivers by their last on-track positions at the chequered flag.
  const order = rank(race.cars);
  const { player } = race;
  return {
    order, place: order.indexOf(player) + 1, bestLap: Math.min(...player.laps), time: player.finish,
    peak: Math.round(player.peak * 3.6), drifts: player.drifts, boosts: player.boosts, hits: player.hits,
    laps: player.laps,
    strikes: race.battle?.slots[0].strikes,
  };
}

export type Result = ReturnType<typeof raceResult>;
