import type { Driver } from "./grid";
import { clamp, lerp } from "./track";

type SteeringState = Pick<Driver, "offset" | "wheel" | "yaw" | "speed" | "drift" | "driftTime" | "slide" | "exitSide" | "recovery">;

function approach(value: number, target: number, rate: number, dt: number) {
  return lerp(value, target, 1 - Math.exp(-rate * dt));
}

// The tyre direction builds progressively. Letting go or reversing should unload it faster.
export function steering(car: SteeringState, input: number, agility: number, dt: number, clearance: number, assist = 1, bend = 0, traction = 1) {
  const speed = Math.abs(car.speed);
  const fast = clamp((speed - 20) / 40, 0, 1);
  const correcting = input * car.wheel < 0;
  const rate = !input ? 17 : correcting ? (car.drift ? 19 : 14) : lerp(9.5, 6.8, fast);
  const wheel = approach(car.wheel, input, rate * traction, dt);
  const grip = Math.min(speed / 12, 1);
  const counter = Math.max(0, -car.drift * input);
  const entry = clamp(car.driftTime / lerp(0.32, 0.275, fast), 0, 1);
  const hold = 0.63 + 0.37 * car.drift * input;
  const slide = approach(car.slide, car.drift * entry * hold, car.drift ? 12 + 5 * counter : 10.5, dt);

  // The chassis can swing wide while the velocity stays close to the road tangent.
  const lock = lerp(1.46, 0.84, fast) * agility;
  const steer = car.drift ? wheel * (1 - 0.28 * counter) + car.drift * entry * 0.12 * (1 - counter) : wheel;
  // As lateral speed builds, resist further lock but keep countersteer available.
  const lateral = Math.max(0, Math.sign(steer) * car.yaw * speed - 4);
  const base = car.drift ? 3.95 + counter * 3 + lateral * 0.32 :
    input ? 4.55 + lateral * 0.14 : 4.4 + Math.abs(slide) * 7;
  // Ease an outward slide away from the rail. Release as soon as the kart turns back.
  const outward = car.speed > 0 && car.offset * car.yaw > 0;
  const horizon = 0.12 + fast * 0.05 + Math.abs(slide) * 0.1;
  const projected = speed * horizon * (Math.abs(Math.sin(car.yaw)) - Math.sign(car.offset) * bend * speed * horizon * 0.23);
  const margin = clearance - Math.max(0, projected) * Math.min(1, assist * 0.72);
  const risk = clamp(1 - margin / (3 + fast * 0.48), 0, 1);
  // A quick thumb release can leave the rear sliding out after the visual
  // drift has settled. Only catch the outside of the same bend with neutral input.
  const catchSlide = !input && car.offset * car.exitSide < 0
    ? Math.min(1, car.recovery / 0.36) * clamp(bend * car.exitSide * speed, 0, 1) : 0;
  const load = Math.max(0.23 * Math.abs(wheel) + Math.abs(slide) * 0.77, catchSlide);
  const edge = outward ? assist * load * risk * (1.5 - 0.5 * risk) : 0;
  const damping = base * traction + 16 * edge;
  const target = (steer * lock * grip * traction * Math.sign(car.speed) - Math.sign(car.offset) * 0.7 * edge) / damping;
  const yaw = approach(car.yaw, target, damping, dt);
  return { wheel, slide, yaw, steer };
}
