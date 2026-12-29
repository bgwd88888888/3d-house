import { KARTS, type Controls, type Driver } from "./grid";
import type { Cue } from "./drive";
import { endTrick, GRAVITY, startTrick } from "./stunts";

export const DT = 1 / 120;
export const MINI_CHARGE = 0.38;
export const SUPER_CHARGE = 0.74;
export const CHAIN_WINDOW = 0.2;
export const DOUBLE_WINDOW = 0.6;

export function cancelDrift(car: Driver) {
  car.drift = car.driftTime = car.driftCharge = car.recovery = car.cleanArc = car.insideArc = 0;
}

export function cancelTurbo(car: Driver) {
  car.boostTime = car.miniTime = 0;
  car.doubleWindow = car.doubleTime = 0;
  car.landing = car.miniBuffer = car.tapBuffer = 0;
  car.airBoost = car.queuedBoost = false;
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

function flight(car: Driver, input: Controls, events: Cue[]) {
  car.doubleWindow = car.tapBuffer = 0;
  if (input.drift && !car.heldDrift && !car.trick && car.vertical > -4) {
    startTrick(car, 0);
    events.push("trick");
  }
  if (car.miniBuffer && !car.airBoost) {
    car.airBoost = true;
    car.miniBuffer = 0;
    car.miniTime = Math.max(car.miniTime, 0.55);
    car.doubleTime = 0.38;
    events.push("airMini");
  }
  if (car.trick) car.trickPhase = Math.min(1, car.trickPhase + car.trickRate * DT);
  car.vertical -= GRAVITY * DT;
  car.airTime += DT;
  car.height = Math.max(0, car.height + car.vertical * DT);
  if (car.height > 0) return;
  car.bump = 0.16;
  car.landing = input.brake ? 0 : 0.5;
  if (car.trick) {
    car.miniTime = 1.12;
    car.nitro += 0.36;
    events.push("land");
  }
  endTrick(car);
  car.airBoost = false;
  car.airTime = 0;
}

// Measure the bend actually covered on the inside, independent of tick rate.
// A scrape invalidates this attempt even if its feedback timer expires.
export function traceApex(car: Driver, swept: number, edge: number) {
  if (!car.drift || car.cleanArc < 0) return;
  if (car.scrape || car.contact || car.bump || car.braking || car.invulnerable) {
    car.cleanArc = -1;
    return;
  }
  const arc = swept * car.drift;
  const inside = car.offset * car.drift;
  if (arc <= 0 || car.speed < 26 || car.slide * car.drift < 0.4 || inside < edge * 0.18) return;
  car.cleanArc += arc;
  if (edge - inside < 2.4) car.insideArc += arc;
}

function releaseDrift(car: Driver, brake: boolean, events: Cue[]) {
  const recover = !brake && car.driftTime >= 0.16 && car.speed > 20 && !car.height && !car.contact;
  car.exitSide = car.drift;
  if (car.driftCharge >= MINI_CHARGE && car.speed > 11 && !car.height) {
    const full = car.driftCharge >= SUPER_CHARGE;
    if (!brake) car.doubleWindow = DOUBLE_WINDOW;
    car.miniTime = Math.max(car.miniTime, Math.min(1.15, (full ? 0.45 : 0.25) + car.driftCharge * 0.48));
    car.drifts++;
    events.push(full ? "superMini" : "mini");
    if (!brake && !car.bump && car.cleanArc >= 0.32) {
      const close = car.insideArc >= 0.14;
      car.nitro += close ? 0.18 : 0.1;
      events.push(close ? "apex" : "clean");
    }
  }
  cancelDrift(car);
  if (recover) car.recovery = 1.4;
}

function chain(car: Driver, input: Controls, events: Cue[]) {
  const centered = Math.abs(input.steer) <= 0.25;
  if (car.landing && car.miniBuffer) {
    car.landing = car.miniBuffer = 0;
    car.miniTime = Math.max(car.miniTime + 0.44, 0.82);
    car.doubleTime = 0.48;
    events.push("landingMini");
  }
  if (!car.doubleWindow) return;
  // A thumb can finish recentering just after the second tap. An opposite
  // steer still starts a fresh drift immediately on linked switchbacks.
  if (input.drift && !car.heldDrift && (centered || input.steer * car.exitSide > 0)) car.tapBuffer = 0.11;
  if (!car.miniBuffer && !(car.tapBuffer && centered)) return;
  car.doubleWindow = car.tapBuffer = car.miniBuffer = 0;
  car.doubleTime = 0.65;
  car.miniTime = Math.max(car.miniTime + 0.45, 0.82);
  events.push(car.boostTime ? "nitroDouble" : "double");
}

export function updateTurbo(car: Driver, input: Controls, events: Cue[]) {
  updateNitro(car, input.boost, events);
  car.miniTime = Math.max(0, car.miniTime - DT);
  car.doubleTime = Math.max(0, car.doubleTime - DT);
  car.doubleWindow = Math.max(0, car.doubleWindow - DT);
  car.landing = Math.max(0, car.landing - DT);
  car.recovery = input.brake ? 0 : Math.max(0, car.recovery - DT);
  car.tapBuffer = Math.max(0, car.tapBuffer - DT);
  car.miniBuffer = input.mini && !car.heldMini ? 0.12 : Math.max(0, car.miniBuffer - DT);
  car.heldMini = !!input.mini;
  if (input.brake) car.doubleWindow = car.landing = car.tapBuffer = car.miniBuffer = 0;
  if (car.height > 0) flight(car, input, events);
  if (car.drift && (!input.drift || car.speed < 11 || car.height > 0)) releaseDrift(car, input.brake, events);
  chain(car, input, events);
  const waiting = car.tapBuffer && car.doubleWindow && input.steer * car.exitSide > 0;
  if (!car.drift && !waiting && input.drift && Math.abs(input.steer) > 0.25 && car.speed > 13 && !car.height && car.contact < 0.36) {
    car.doubleWindow = car.tapBuffer = 0;
    car.recovery = 0;
    car.drift = Math.sign(input.steer);
    events.push("drift");
  }
  if (car.drift) {
    car.driftTime += DT;
    const charge = DT * (0.67 + 0.33 * car.drift * input.steer);
    car.driftCharge += charge;
    car.nitro += charge * 0.48;
  }
  car.heldDrift = input.drift;
}
