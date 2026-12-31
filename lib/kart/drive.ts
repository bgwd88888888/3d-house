import { courseCrossings, roadFeel, type CourseCue } from "./courseDriving";
import { DT, cancelDrift, cancelTurbo, traceApex, updateTurbo } from "./turbo";
import { KARTS, type Controls, type Driver } from "./grid";
import type { ItemCue } from "./items";
import { steering } from "./steering";
import { crossingSpeed, rampSurface, startTrick } from "./stunts";
import { canEnter, forkId } from "./shortcut";
import { angle, clamp, wrap, RAMP_GRADE, RAMP_LENGTH, type Track } from "./track";

export type Cue = CourseCue | ItemCue | "go" | "tick" | "launch" | "drift" | "clean" | "apex" | "mini" | "superMini" | "double" | "nitroDouble" | "nitro" | "empty" | "shortcut" | "airMini" | "landingMini" | "scrape" | "wall" | "bump" | "cell" | "pad" | "jump" | "barrel" | "leap" | "trick" | "land" | "lap" | "finish" | "reset";
export { DT, CHAIN_WINDOW, MINI_CHARGE, SUPER_CHARGE, DOUBLE_WINDOW, cancelDrift, cancelTurbo } from "./turbo";

function applyFeatures(track: Track, car: Driver, last: number, events: Cue[]) {
  for (let i = 0; i < track.features.length; i++) {
    const item = track.features[i];
    const lap = Math.floor((car.distance - item.distance) / track.length);
    if (lap < 0 || last >= item.distance + lap * track.length || car.pickupLap[i] === lap ||
        car.height > 0.5 || Math.abs(car.offset - item.offset) > item.radius) continue;
    car.pickupLap[i] = lap;
    events.push(item.kind);
    if (item.kind === "cell") car.nitro += 0.5;
    if (item.kind === "pad") car.miniTime = 1.15;
    if (item.kind === "jump" && car.speed > 12) {
      car.doubleWindow = 0;
      car.height = RAMP_GRADE * RAMP_LENGTH;
      car.vertical = 9;
      car.miniTime = 0.95;
      cancelDrift(car);
    }
  }
}

function takeoff(track: Track, car: Driver, last: number, events: Cue[]) {
  if (car.distance < last) {
    const gap = track.gapAt(car.distance);
    if (gap) {
      car.distance += gap.at + gap.gap - wrap(car.distance, track.length) + 0.01;
      car.speed = 0;
    }
    return;
  }
  const lap = Math.floor(car.distance / track.length);
  if (lap < 0) return;
  for (let i = 0; i < track.stunts.length; i++) {
    const pad = track.stunts[i];
    const lip = pad.at + lap * track.length;
    if (last >= lip || car.distance < lip) continue;
    const key = track.features.length + i;
    const surface = rampSurface(pad, pad.at, car.offset);
    if (pad.side && (car.height || surface.height < 0.54 || car.pickupLap[key] === lap)) continue;
    car.pickupLap[key] = lap;
    cancelDrift(car);
    car.doubleWindow = car.airTime = 0;
    car.airBoost = false;
    car.height = surface.height;
    if (pad.gap) {
      car.speed = Math.max(car.speed, 42 + pad.gap * 0.26);
      car.vertical = 11.5 + Math.min(4.7, car.speed * 0.054);
      car.clearAt = lip + pad.gap + 3;
      events.push("leap");
    } else {
      car.vertical = 9.7 + Math.min(4.2, car.speed * 0.047);
      startTrick(car, pad.side);
      events.push("barrel");
    }
    car.miniTime = Math.max(car.miniTime, 1.12);
  }
}

const HALF_KART = 1.14;

function wallContact(car: Driver, edge: number, bend: number, events: Cue[]) {
  const side = Math.sign(car.offset);
  car.offset = edge * side;
  if (Math.abs(car.speed) > 9 && !car.contact) {
    const impact = Math.abs(car.speed * Math.sin(car.yaw) + car.push) + Math.max(0, -side * bend * car.speed ** 2) * 0.065;
    if (impact < 6 && Math.abs(car.yaw) < 0.13) {
      if (!car.scrape) {
        car.scrape = 0.24;
        car.speed *= 0.965;
        car.bump = Math.max(0.08, car.bump);
        events.push("scrape");
      }
      car.yaw = -side * 0.044 * Math.sign(car.speed);
      car.push = -side * 1.5;
      return;
    }
    events.push("wall");
    car.hits++;
    car.speed *= 0.68 - Math.min(0.32, Math.abs(car.yaw) * 0.73);
    car.contact = 0.58;
    car.wheel = 0;
    cancelTurbo(car);
    car.bump = 0.21;
    cancelDrift(car);
  }
  car.yaw = -side * 0.13 * Math.sign(car.speed);
  car.push = -side * 3.8;
}

// At a fork the two decks share one wide apron. Rebase lateral coordinates
// at the divider so the vehicle stays in the same world-space lane.
function moveAlongRoad(track: Track, car: Driver, travel: number, events: Cue[]) {
  const from = car.distance;
  car.distance = Math.max(-45, track.advance(from, travel, car.shortcut));
  const d = wrap(from, track.length);
  const next = d + car.distance - from;
  const cut = car.shortcut ? track.branchAt(from) :
    track.cuts.find(route => d >= route.gate && d < route.start || d >= route.end && next < route.end);
  if (!cut) return;
  if (car.shortcut) {
    if (next < cut.start || next >= cut.end) {
      car.shortcut = false;
      car.offset += cut.shift;
      if (travel > 0) car.yaw = clamp(car.yaw - cut.side * 0.1, -0.94, 0.94);
    }
    return;
  }
  if (d < cut.start && (cut.speed || cut.secondLap)) {
    // Once opened on the approach the gate stays open, even if a boost ends.
    // A closed lane follows the main road edge before the two decks diverge.
    if (!canEnter(cut, car, track.length)) {
      const limit = track.at(car.distance).width - HALF_KART - 0.35;
      if (car.offset * cut.side > limit) car.offset = cut.side * limit;
      return;
    }
    car.openFork = forkId(cut, car, track.length);
  }
  if (((d < cut.start && next >= cut.start) || (d >= cut.end && next < cut.end)) && car.offset * cut.side > cut.throat) {
    car.shortcut = true;
    car.offset -= cut.shift;
    car.distance += (next - (travel > 0 ? cut.start : cut.end)) * (1 / cut.ratio - 1);
    if (travel > 0) events.push("shortcut");
  }
}

// Arcade tyre model in road coordinates. Yaw is relative to the road tangent.
export function drive(track: Track, car: Driver, input: Controls, pace: number, events: Cue[], time = 0) {
  const spec = KARTS[car.model];
  const last = car.distance;
  const point = track.at(last, car.shortcut);
  car.scrape = Math.max(0, car.scrape - DT);
  car.contact = Math.max(0, car.contact - DT);
  car.bump = Math.max(0, car.bump - DT);
  car.invulnerable = Math.max(0, car.invulnerable - DT);
  const airborne = car.height > 0;
  const surface = roadFeel(track, car);
  updateTurbo(car, input, events);
  const turbo = (car.boostTime > 0 ? 19 : car.miniTime > 0 ? 11 : 0) + (car.doubleTime > 0 ? 8 : 0);
  const slope = track.circuit.cut ? clamp(-point.grade * 25, -3.5, 6) : 0;
  const limit = spec.top * pace + turbo + slope + (surface?.speed ?? 0) + 4.2 * car.slipstream - (car.drift ? 3.6 : 0);
  const power = spec.acceleration * (surface?.power ?? 1) * (1 - 0.72 * clamp(car.speed / limit, 0, 1)) + (turbo ? 26 : 0);
  car.braking = input.brake && car.speed > 0;
  if (input.brake) car.speed = Math.max(-9, car.speed - DT * (car.speed > 0 ? 34 : 9));
  else if (input.gas || turbo) {
    car.speed = car.speed > limit
      ? Math.max(limit, car.speed - 16 * DT)
      : Math.min(limit, car.speed + (power - 13 * point.grade) * DT);
  } else car.speed -= Math.sign(car.speed) * Math.min(Math.abs(car.speed), DT * (6 + 0.1 * Math.abs(car.speed)));

  const apron = track.clearance(last, point.width, Math.sign(car.offset), car.shortcut);
  const width = apron > point.width || !car.drift && Math.abs(car.slide) <= 0.05
    ? apron : Math.min(point.width, track.look(car, car.speed * 0.22).width);
  const clearance = width - HALF_KART - Math.abs(car.offset);
  const { wheel, yaw, slide, steer } = steering(car, input.steer, spec.agility * (input.sensitivity ?? 1), DT, clearance, input.assist, point.bend, surface?.grip);
  car.wheel = wheel;
  car.slide = slide;
  const floor = crossingSpeed(car);
  if (floor) car.speed = Math.max(car.speed, floor);
  const travel = car.speed * Math.cos(yaw) / clamp(1 - car.offset * point.bend, 0.76, 1.26);
  moveAlongRoad(track, car, (floor ? Math.max(floor, travel) : travel) * DT, events);
  const next = track.at(car.distance, car.shortcut);
  const swept = angle(next.heading - point.heading);
  const assist = Math.sign(steer) === Math.sign(swept) && Math.abs(steer) > 0.14 ? 0.49 : 0.26;
  car.yaw = clamp(yaw - swept * (1 - assist), -0.94, 0.94);
  car.offset += (car.speed * Math.sin(car.yaw) + car.push) * DT;
  car.push *= 1 - 6.8 * DT;
  const edge = track.clearance(car.distance, next.width, Math.sign(car.offset), car.shortcut) - HALF_KART;
  if (Math.abs(car.offset) > edge) {
    if (car.height > 1.1) car.offset = Math.sign(car.offset) * edge;
    else wallContact(car, edge, next.bend, events);
  }
  traceApex(car, swept, edge);
  if (!car.shortcut) {
    courseCrossings(track, car, last, airborne, time, events);
    applyFeatures(track, car, last, events);
    takeoff(track, car, last, events);
  }
  car.nitro = Math.min(2, car.nitro);
  car.peak = Math.max(car.peak, car.speed);
}
