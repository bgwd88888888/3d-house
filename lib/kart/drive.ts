import { KARTS, type Controls, type Driver } from "./grid";
import type { ItemCue } from "./items";
import { angle, clamp, RAMP_GRADE, RAMP_LENGTH, type Track } from "./track";

export type Cue = ItemCue | "go" | "tick" | "launch" | "drift" | "mini" | "superMini" | "nitro" | "empty" | "wall" | "bump" | "cell" | "pad" | "jump" | "trick" | "land" | "lap" | "finish" | "reset";
export const DT = 1 / 120;
export const MINI_CHARGE = 0.38;
export const SUPER_CHARGE = 0.74;
export const CHAIN_WINDOW = 0.2;

export function cancelDrift(car: Driver) {
  car.drift = car.driftTime = car.driftCharge = 0;
}

export function cancelTurbo(car: Driver) {
  car.boostTime = car.miniTime = 0;
  car.queuedBoost = false;
}

function updateNitro(car: Driver, pressed: boolean, events: Cue[]) {
  car.boostTime = Math.max(0, car.boostTime - DT);
  if (pressed && !car.heldBoost) {
    if (car.nitro < 1) events.push("empty");
    else if (car.boostTime <= CHAIN_WINDOW) car.queuedBoost = true;
  }
  car.heldBoost = pressed;
  if (car.queuedBoost && !car.boostTime) {
    car.queuedBoost = false;
    car.nitro -= 1;
    car.boostTime = KARTS[car.model].nitro;
    car.boosts++;
    events.push("nitro");
  }
}

function updateTurbo(car: Driver, input: Controls, events: Cue[]) {
  updateNitro(car, input.boost, events);
  car.miniTime = Math.max(0, car.miniTime - DT);
  if (car.height > 0) {
    if (input.drift && !car.heldDrift && !car.trick && car.vertical > -4) {
      car.trick = true;
      events.push("trick");
    }
    car.vertical -= 21 * DT;
    car.airTime += DT;
    car.height = Math.max(0, car.height + car.vertical * DT);
    if (car.height === 0) {
      car.bump = 0.16;
      if (car.trick) {
        car.miniTime = 1.12;
        car.nitro += 0.36;
        events.push("land");
      }
      car.trick = false;
      car.airTime = 0;
    }
  }
  if (car.drift && (!input.drift || car.speed < 11 || car.height > 0)) {
    if (car.driftCharge >= MINI_CHARGE && car.speed > 11 && car.height === 0) {
      const full = car.driftCharge >= SUPER_CHARGE;
      car.miniTime = Math.max(car.miniTime, Math.min(1.15, (full ? 0.45 : 0.25) + car.driftCharge * 0.48));
      car.drifts++;
      events.push(full ? "superMini" : "mini");
      car.yaw *= 0.62;
    }
    cancelDrift(car);
  }
  if (!car.drift && input.drift && Math.abs(input.steer) > 0.25 && car.speed > 13 && !car.height) {
    car.drift = Math.sign(input.steer);
    events.push("drift");
  }
  if (car.drift) {
    car.driftTime += DT;
    const charge = DT * (0.32 + 0.68 * Math.max(0, car.drift * input.steer));
    car.driftCharge += charge;
    car.nitro += charge * 0.48;
  }
  car.heldDrift = input.drift;
}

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
      car.height = RAMP_GRADE * RAMP_LENGTH;
      car.vertical = 9;
      car.miniTime = 0.95;
      cancelDrift(car);
    }
  }
}

// Arcade tyre model in road coordinates. The yaw is the velocity angle relative to the tangent.
export function drive(track: Track, car: Driver, input: Controls, pace: number, events: Cue[]) {
  const spec = KARTS[car.model];
  const last = car.distance;
  const point = track.at(last);
  car.contact = Math.max(0, car.contact - DT);
  car.bump = Math.max(0, car.bump - DT);
  car.invulnerable = Math.max(0, car.invulnerable - DT);
  updateTurbo(car, input, events);
  const turbo = car.boostTime > 0 ? 19 : car.miniTime > 0 ? 11 : 0;
  const limit = spec.top * pace + turbo + 4.2 * car.slipstream - (car.drift ? 3.6 : 0);
  const power = spec.acceleration * (1 - 0.72 * clamp(car.speed / limit, 0, 1)) + (turbo ? 26 : 0);
  if (input.brake) car.speed = Math.max(-9, car.speed - DT * (car.speed > 0 ? 34 : 9));
  else if (input.gas || turbo) {
    car.speed = car.speed > limit
      ? Math.max(limit, car.speed - 16 * DT)
      : Math.min(limit, car.speed + (power - 13 * point.grade) * DT);
  } else car.speed -= Math.sign(car.speed) * Math.min(Math.abs(car.speed), DT * (6 + 0.1 * Math.abs(car.speed)));

  car.wheel += (input.steer - car.wheel) * DT * (car.drift ? 8.8 : 12.8);
  const grip = clamp(Math.abs(car.speed) / 12, 0, 1);
  const steer = car.drift ? car.wheel * 1.19 + car.drift * 0.43 : car.wheel;
  const yawRate = steer * spec.agility * (1.44 - Math.max(car.speed - 32, 0) * 0.008);
  const friction = car.drift ? 1.56 : Math.abs(input.steer) > 0 ? 2.15 : 3.85;
  car.yaw += (yawRate * grip * Math.sign(car.speed) - car.yaw * friction) * DT;
  const travel = car.speed * Math.cos(car.yaw) * DT;
  car.distance = Math.max(-45, last + travel / clamp(1 - car.offset * point.bend, 0.76, 1.26));
  const next = track.at(car.distance);
  const swept = angle(next.heading - point.heading);
  const assist = (Math.sign(steer) === Math.sign(swept) && Math.abs(steer) > 0.14) ? 0.49 : 0.26;
  car.yaw = clamp(car.yaw - swept * (1 - assist), -0.94, 0.94);
  car.offset += (car.speed * Math.sin(car.yaw) + car.push) * DT;
  car.push *= 1 - 6.8 * DT;
  const edge = next.width - 1.14;
  if (Math.abs(car.offset) > edge) {
    const sign = Math.sign(car.offset);
    car.offset = edge * sign;
    if (Math.abs(car.speed) > 9 && !car.contact) {
      events.push("wall");
      car.hits++;
      car.speed *= 0.68 - Math.min(0.32, Math.abs(car.yaw) * 0.73);
      car.contact = 0.58;
      cancelTurbo(car);
      car.bump = 0.21;
      cancelDrift(car);
    }
    car.yaw = -sign * 0.13 * Math.sign(car.speed);
    car.push = -sign * 3.8;
  }
  applyFeatures(track, car, last, events);
  car.nitro = Math.min(2, car.nitro);
  car.peak = Math.max(car.peak, car.speed);
}
