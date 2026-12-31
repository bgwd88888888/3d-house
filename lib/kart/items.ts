import { challengesFor } from "./challenges";
import { cancelDrift, cancelTurbo } from "./drive";
import type { Driver } from "./grid";
import type { Track } from "./track";

export const ITEMS = {
  shield: { name: "护盾", color: "#59eeff", tip: "抵挡 3 秒攻击" },
  seeker: { name: "追踪弹", color: "#ff754c", tip: "锁定前方对手" },
  pulse: { name: "脉冲", color: "#f787ff", tip: "震退周围对手" },
  overdrive: { name: "超频", color: "#e2ff32", tip: "强力加速 2 秒" },
};

export type Item = keyof typeof ITEMS;
export type ItemCue = "collect" | "shield" | "seeker" | "pulse" | "overdrive" | "blocked" | "strike" | "damaged" | "incoming" | "noTarget";
export const LANES = [-5.6, 0, 5.6];

interface Missile {
  origin: number;
  shortcut: boolean;
  side: number;
  target: number;
  launched: number;
  duration: number;
}
interface Inventory {
  item?: Item;
  acquired: number;
  shield: number;
  immune: number;
  pulse: number;
  hit: number;
  strikes: number;
  taken: number[];
  missile?: Missile;
}

function targetAhead(car: Driver, field: Driver[]) {
  let nearest: Driver | undefined;
  for (const other of field) {
    if (other.shortcut !== car.shortcut || other.finish || other.distance <= car.distance || other.distance - car.distance > 160) continue;
    if (!nearest || other.distance < nearest.distance) nearest = other;
  }
  return nearest;
}

function reward(place: number, seed: number): Item {
  const pick = seed % 6;
  if (place === 1) return pick % 2 ? "shield" : "pulse";
  if (pick === 0 || place > 5 && pick === 1) return "overdrive";
  if (pick === 2) return "shield";
  if (pick === 3) return "pulse";
  return "seeker";
}

function clearStation(track: Track, center: number) {
  const { props, flights } = challengesFor(track);
  const occupied = (d: number) => props.some(p => Math.abs(p.at - d) < 16) ||
    flights.some(g => d > g.launch - 12 && d < g.landingEnd + 8);
  if (!occupied(center)) return center;
  for (let step = 6; step <= 108; step += 6) {
    for (const d of [center + step, center - step]) {
      if (!occupied(d) && !track.features.some(f => Math.abs(d - f.distance) < 14) &&
          !track.stunts.some(r => d > r.at - 30 && d < r.at + 85)) return d;
    }
  }
  return center;
}

export class ItemBattle {
  readonly stations: number[];
  readonly slots: Inventory[];
  private readonly field: Driver[];
  private readonly track: Track;
  private pressed = false;
  events: ItemCue[] = [];

  constructor(track: Track, field: Driver[]) {
    this.track = track;
    this.field = field;
    const count = Math.round(track.length / 185);
    this.stations = Array.from({ length: count }, (_, i) => {
      const d = (i + 0.53) / count * track.length;
      // Leave enough room to land and to see the next bank of capsules.
      const close = track.features.find(f => Math.abs(f.distance - d) < (f.kind === "jump" ? 53 : 15));
      const center = close ? close.distance - 25 : d;
      const ramp = track.stunts.find(r => center > r.at - 30 && center < r.at + 84);
      return clearStation(track, ramp ? ramp.at - 41 : center);
    });
    this.slots = field.map(() => ({ acquired: 0, shield: -1, immune: -1, pulse: -1, hit: -1, strikes: 0, taken: [] }));
  }

  incoming(id: number) {
    return this.slots.some(slot => slot.missile?.target === id);
  }

  private hit(source: Driver, target: Driver, time: number) {
    const victim = this.slots[target.id];
    if (target.finish || target.invulnerable || victim.immune > time) return;
    if (victim.shield > time) {
      if (!target.id) this.events.push("blocked");
      return;
    }
    victim.hit = time + 0.54;
    victim.immune = time + 2;
    this.slots[source.id].strikes++;
    target.speed *= 0.47;
    target.push = Math.sign(target.offset - source.offset || 1) * 6.7;
    target.bump = 0.23;
    cancelTurbo(target);
    cancelDrift(target);
    if (!target.id) this.events.push("damaged");
    if (!source.id) this.events.push("strike");
  }

  private fire(car: Driver, slot: Inventory, time: number) {
    const item = slot.item;
    if (!item) return;
    if (item === "seeker") {
      const target = targetAhead(car, this.field);
      if (!target || slot.missile) {
        if (!car.id) this.events.push("noTarget");
        return;
      }
      slot.missile = { origin: car.distance, shortcut: car.shortcut, side: car.offset, target: target.id, launched: time, duration: 1.04 };
      if (!target.id) this.events.push("incoming");
    } else if (item === "pulse") {
      slot.pulse = time + 0.57;
      for (const target of this.field) {
        if (target.shortcut === car.shortcut && target !== car && Math.abs(car.distance - target.distance) <= 23) this.hit(car, target, time);
      }
    } else if (item === "shield") slot.shield = time + 3;
    else {
      car.queuedBoost = false;
      car.boostTime = Math.max(2, car.boostTime);
    }
    if (!car.id) this.events.push(item);
    slot.item = undefined;
  }

  private pickup(car: Driver, slot: Inventory, time: number) {
    if (car.shortcut || slot.item || car.height > 1.6 || car.speed < 1) return;
    const lap = Math.floor(car.distance / this.track.length);
    const d = car.distance - lap * this.track.length;
    if (lap < 0) return;
    for (const [i, station] of this.stations.entries()) {
      if (Math.abs(station - d) > 1.4 || slot.taken[i] === lap) continue;
      const lane = LANES.findIndex(x => Math.abs(x - car.offset) < 2.34);
      if (lane < 0) continue;
      const place = 1 + this.field.filter(other => other.distance > car.distance).length;
      slot.item = reward(place, (i * 7 + lap * 5 + car.id * 13 + lane * 2) % 13);
      slot.taken[i] = lap;
      slot.acquired = time;
      if (!car.id) this.events.push("collect");
    }
  }

  step(time: number, use: boolean) {
    for (const car of this.field) {
      const slot = this.slots[car.id];
      const shot = slot.missile;
      if (shot && shot.shortcut !== this.field[shot.target].shortcut) slot.missile = undefined;
      else if (shot && time - shot.launched >= shot.duration) {
        this.hit(car, this.field[shot.target], time);
        slot.missile = undefined;
      }
      if (car.finish) continue;
      this.pickup(car, slot, time);
      if (!slot.item) continue;
      const wait = time - slot.acquired;
      if (slot.item === "seeker" && wait > 2.8 && !targetAhead(car, this.field)) slot.item = "overdrive";
      if (!car.id) {
        if (use && !this.pressed) this.fire(car, slot, time);
      } else {
        if (wait < 0.39 + car.id * 0.093) continue;
        if (slot.item === "shield" && !this.incoming(car.id) && wait < 2.51) continue;
        if (slot.item === "pulse" && !this.field.some(o => o.shortcut === car.shortcut && o !== car && Math.abs(o.distance - car.distance) <= 21)) continue;
        this.fire(car, slot, time);
      }
    }
    this.pressed = use;
  }
}
