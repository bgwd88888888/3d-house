import type { CircuitId } from "../../circuits";

// Anchors are on open stretches, after the turn-in and away from fork mouths.
// The action peaks about 80 m ahead of the driver, before it leaves the view.
export const spectacleAt: Record<CircuitId, number> = {
  bay: 0.191, mesa: 0.426, metro: 0.473,
  maple: 0.097, frost: 0.250, lantern: 0.246,
  bayan: 0.775, abyss: 0.538, celestial: 0.576,
  caldera: 0.288, ruins: 0.208, orbit: 0.300,
};

export function ease(value: number) {
  const t = Math.max(0, Math.min(1, value));
  return t * t * (3 - 2 * t);
}
