import { cancelDrift, cancelTurbo, drive, DT, type Cue } from "./drive";
import { createDriver, DRIVERS, LAPS, POINTS, type Controls, type Driver, type Mode } from "./grid";
import { draft, raceLine, resolveContacts } from "./rivals";
import { ItemBattle } from "./items";
import { colorsFor } from "./paint";
import { lerp, type Track } from "./track";

export interface RaceOptions {
  track: Track;
  mode: Mode;
  level: number;
  kart: number;
  scheme?: number;
}

export type Trace = number[];
const TRACE_STRIDE = 5;
const TRACE_INTERVAL = 12;
export function sampleGhost(trace: Trace, elapsed: number) {
  const p = elapsed / (TRACE_INTERVAL * DT);
  const at = Math.floor(p) * TRACE_STRIDE;
  if (at + TRACE_STRIDE >= trace.length || at < 0) return null;
  const read = (i: number) => lerp(trace[at + i], trace[at + i + TRACE_STRIDE], p % 1);
  return { distance: read(0) / 10, offset: read(1) / 100, yaw: read(2) / 100, height: read(3) / 100, drift: read(4) };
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
  readonly battle?: ItemBattle;
  readonly scheme: number;
  readonly trace: Trace = [];
  readonly events: Cue[] = [];
  private readonly silent: Cue[] = [];
  private ticks = -360;
  time = -3;
  sector = 0;
  split = 0;
  splitAt = -100;

  constructor({ track, mode, kart, level, scheme = 0 }: RaceOptions) {
    this.track = track;
    this.mode = mode;
    this.level = level;
    this.cars = DRIVERS.slice(0, mode === "trial" ? 1 : DRIVERS.length).map((_, id) => createDriver(id, kart, mode === "trial"));
    this.player = this.cars[0];
    this.scheme = scheme;
    this.player.paint = colorsFor(kart, scheme).paint;
    if (mode === "items") this.battle = new ItemBattle(track, this.cars);
  }

  resetCar() {
    const car = this.player;
    if (this.time < 0 || car.finish || car.invulnerable) return;
    car.offset = car.speed = car.yaw = car.push = car.height = car.vertical = car.airTime = car.wheel = 0;
    car.slipstream = 0;
    cancelTurbo(car);
    car.invulnerable = 1.25;
    car.trick = false;
    cancelDrift(car);
    this.events.push("reset");
  }

  step(input: Controls) {
    if (this.player.finish) return;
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
      if (car === this.player) drive(this.track, car, input, 1, this.events);
      else if (this.time > 0.09 + car.id * 0.038) {
        const ai = raceLine(this.track, car, this.cars, this.level);
        this.silent.length = 0;
        drive(this.track, car, ai.input, ai.pace, this.silent);
      }
      this.crossings(car, before);
    }
    resolveContacts(this.cars, this.events);
    this.battle?.step(this.time, !!input.item);
    if (this.mode === "trial" && this.ticks % TRACE_INTERVAL === 0) this.record();
  }

  private startGrid(input: Controls) {
    const car = this.player;
    if (input.gas && (!car.heldGas || (input.boost && !car.heldBoost))) car.launch = this.time;
    car.heldGas = input.gas;
    car.heldBoost = input.boost;
    if (this.ticks === 0) {
      this.events.push("go");
      if (input.gas && car.launch >= -0.45) {
        car.miniTime = 1.05;
        this.events.push("launch");
      }
      for (const rival of this.cars) {
        if (rival.id > 0 && rival.id <= this.level * 2) rival.miniTime = this.level === 2 ? 1.05 : 0.77;
      }
      if (this.mode === "trial") this.record();
    } else if (this.ticks % 120 === 0) this.events.push("tick");
  }

  private record() {
    const { distance, offset, yaw, height, drift } = this.player;
    if (this.time <= 600) this.trace.push(Math.round(distance * 10), Math.round(offset * 100), Math.round(yaw * 100), Math.round(height * 100), drift);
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
    if (car === this.player) this.events.push(car.finish ? "finish" : "lap");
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
