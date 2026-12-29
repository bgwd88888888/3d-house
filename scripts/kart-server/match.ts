import { CIRCUITS } from "../../lib/kart/circuits";
import { DRIVERS, LAPS, NEUTRAL, type Controls, type Driver } from "../../lib/kart/grid";
import type { Command, Course, Frame, Score } from "../../lib/kart/online/protocol";
import { Race, rank, type Entrant } from "../../lib/kart/race";
import { Track } from "../../lib/kart/track";

type Input = Extract<Command, { type: "input" }>;

function pose(car: Driver): Frame["cars"][number] {
  const { distance, offset, speed, yaw, wheel, height, slide, drift, shortcut, braking,
    boostTime, miniTime, doubleTime, trick, airTime, roll, trickPhase, vertical, finish } = car;
  return { distance, offset, speed, yaw, wheel, height, slide, drift, shortcut, braking,
    boostTime, miniTime, doubleTime, trick, airTime, roll, trickPhase, vertical, finish };
}

export class Match {
  readonly race: Race;
  private readonly controls: (Controls | undefined)[];
  private readonly pending: Input[][];
  private readonly ack: number[];
  private readonly lastInput: number[];
  private deadline: number;

  constructor(course: Course, entries: Entrant[]) {
    this.race = new Race({
      track: new Track(CIRCUITS[course.track]), mode: "race", level: course.level, kart: entries[0].kart, entrants: entries,
    });
    this.deadline = Math.max(360, Math.ceil(this.race.track.length * LAPS / 22));
    this.controls = entries.map(() => NEUTRAL);
    this.pending = entries.map(() => []);
    this.ack = entries.map(() => 0);
    this.lastInput = entries.map(() => -3);
  }

  input(slot: number, command: Input) {
    const queue = this.pending[slot];
    if (command.seq <= (queue.at(-1)?.seq ?? this.ack[slot])) return;
    if (queue.length >= 8) queue.shift();
    queue.push(command);
  }

  takeOver(slot: number) {
    this.controls[slot] = undefined;
    this.pending[slot].length = 0;
  }

  step() {
    const { race } = this;
    for (let slot = 0; slot < this.controls.length; slot++) {
      if (!this.controls[slot]) continue;
      const next = this.pending[slot].shift();
      if (next) {
        this.controls[slot] = next.controls;
        this.ack[slot] = next.seq;
        this.lastInput[slot] = race.time;
      } else if (race.time - this.lastInput[slot] > 0.75) this.controls[slot] = NEUTRAL;
    }
    race.step(this.controls);
    if (this.controls.some((input, slot) => input && race.cars[slot].finish)) {
      this.deadline = Math.min(this.deadline, race.time + 45);
    }
    return race.time >= this.deadline || this.controls.every((input, slot) => !input || race.cars[slot].finish);
  }

  frames() {
    const cars = this.race.cars.map(pose);
    const { time } = this.race;
    return this.controls.map((_, slot): Frame => ({
      type: "frame", time, cars, player: this.race.cars[slot], ack: this.ack[slot], inputAt: this.lastInput[slot],
      cues: this.race.cues[slot].splice(0), remaining: Math.ceil(this.deadline - time),
    }));
  }

  scores(): Score[] {
    return rank(this.race.cars).map(car => ({
      name: this.race.entrants?.[car.id]?.name ?? DRIVERS[car.id].name,
      ai: !this.controls[car.id], paint: car.paint, finish: car.finish,
      remaining: Math.max(0, Math.ceil(this.race.track.length * LAPS - car.distance)),
    }));
  }
}
