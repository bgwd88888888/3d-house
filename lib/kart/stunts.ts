import type { Circuit } from "./circuits";
import type { Driver } from "./grid";

export const GRAVITY = 21;
export const APPROACH = 22;

export interface Ramp {
  at: number;
  side: -1 | 0 | 1;
  width: number;
  gap: number;
}

export function rampPlan(circuit: Circuit, length: number, widths: { width: number }[]): Ramp[] {
  const step = length / widths.length;
  return circuit.stunts.map(([fraction, side, span]) => {
    const i = Math.round(fraction * widths.length);
    return { at: i * step, side, gap: span ? Math.round(span / step) * step : 0, width: widths[i].width };
  });
}

const unit = (value: number) => Math.min(1, Math.max(0, value));

export function rampSurface(ramp: Ramp, distance: number, offset: number) {
  const t = unit(1 - (ramp.at - distance) / APPROACH);
  const u = ramp.side ? unit((offset * ramp.side / ramp.width - 0.08) / 0.85) : 1;
  const rise = ramp.side ? u * (2.14 + 0.34 * u) : 2.23;
  return {
    height: rise * t * t,
    pitch: Math.atan(2 * rise * t / APPROACH),
    bank: Math.atan(ramp.side * (2.14 + 0.68 * u) * t * t / (0.85 * ramp.width)) * unit(u * 8),
  };
}

export function timeToLand(height: number, velocity: number) {
  return (velocity + Math.sqrt(velocity * velocity + 2 * GRAVITY * height)) / GRAVITY;
}

export function startTrick(car: Driver, side: number) {
  car.trick = true;
  car.roll = side;
  car.trickPhase = 0;
  car.trickRate = 1 / Math.max(0.01, timeToLand(car.height, car.vertical) - 0.032);
}

export function endTrick(car: Driver) {
  car.trick = false;
  car.trickPhase = car.trickRate = car.roll = car.clearAt = 0;
}

export function trickAngle(phase: number) {
  const t = unit(phase);
  return 2 * Math.PI * t * t * (3 - 2 * t);
}

// A powered lip must carry even a braking or recently hit vehicle across
// the missing deck. Release the minimum forward speed after clearing it.
export function crossingSpeed(car: Driver) {
  const remaining = car.clearAt - car.distance;
  if (!car.clearAt || remaining <= 0 || !car.height) return 0;
  return Math.min(76, remaining / Math.max(0.05, timeToLand(car.height, car.vertical) - 0.19));
}
