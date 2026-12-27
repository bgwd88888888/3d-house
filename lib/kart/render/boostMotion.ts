import type { Driver } from "../grid";
import { clamp, lerp } from "../track";

type Turbo = Pick<Driver, "speed" | "boostTime" | "miniTime" | "doubleTime">;

export function jetPower(car: Pick<Turbo, "boostTime" | "miniTime" | "doubleTime">) {
  return (car.boostTime ? 1 : car.miniTime ? 0.62 : 0) + (car.doubleTime ? 0.4 : 0);
}

export const coast = { power: 0, surge: 0, blur: 0, zoom: 0 };

// An accelerating zoom at ignition, then a gentler sustained pull. A second
// boost can add another impulse without snapping back to the regular lens.
export function boostMotion(prev: typeof coast, car: Turbo, dt: number, reduced: boolean) {
  const target = jetPower(car);
  const attack = 14, decay = 6;
  const remaining = Math.exp(-(target > prev.power ? attack : 8.5) * dt);
  const power = lerp(prev.power, target, 1 - remaining);
  // Integrate the rising power over the frame so a long frame cannot exaggerate the kick.
  const falloff = Math.exp(-decay * dt);
  const surge = prev.surge * falloff + Math.max(0, target - prev.power) * attack * (falloff - remaining) / (attack - decay);
  const speed = clamp((car.speed - 6) / 58, 0, 1);
  const blur = reduced ? 0 : clamp((power * 0.77 + surge * 0.73) * (0.48 + speed * 0.52), 0, 1);
  const zoom = reduced ? power * 0.2 : power + surge * 0.65;
  return { power, surge, blur, zoom };
}
