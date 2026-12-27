import type { Driver } from "../grid";
import { clamp, lerp } from "../track";

export const rest = { speed: 0, pitch: 0, roll: 0, air: false, rebound: 1, compression: 0, brake: 0 };

type Load = Pick<Driver, "speed" | "height" | "wheel" | "slide" | "braking">;

export function suspension(prev: typeof rest, car: Load, dt: number) {
  const { speed, height, wheel, slide } = car;
  const air = height > 0;
  const pace = clamp(speed / 42, 0, 1);
  const acceleration = dt > 0 && !air ? clamp((speed - prev.speed) / (36 * dt), -1, 1) : 0;
  const pitch = lerp(prev.pitch, acceleration * 0.049, 1 - Math.exp(-dt * 10));
  const roll = lerp(prev.roll, air ? 0 : (wheel * 0.048 + slide * 0.029) * pace, 1 - Math.exp(-dt * 12));
  const brake = lerp(prev.brake, car.braking && !air ? pace : 0, 1 - Math.exp(-dt * 14));
  // Time since touchdown drives a damped rebound, independent of display refresh rate.
  const rebound = air ? 1 : prev.air ? 0 : Math.min(1, prev.rebound + dt);
  const compression = 0.153 * Math.exp(-10 * rebound) * Math.sin(24 * rebound);
  return { speed, pitch, roll, air, rebound, compression, brake };
}

export function wingLoad(speed: number, slide: number, boost: number, brake: number) {
  const pressure = clamp((speed - 21) / 40, 0, 1);
  return Math.min(1, Math.max(pressure * pressure * 0.66 + Math.abs(slide) * 0.29, boost, brake));
}
