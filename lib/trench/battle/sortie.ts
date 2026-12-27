import { groundY } from "../terrain/earth";
import type { Point } from "./rules";

export const payload = 9;
export const impactAt = (n: number) => 2.22 + n * .16;
export const fallTime = 1.06;

export function dropZone(target: Point, n: number): Point {
  const x = target.x + (n - 4) * 4;
  const z = target.z + (n % 2 ? -3 : 3) + 1;
  return {x, y: groundY(x, z), z};
}

export function flightPath(target: Point, elapsed: number): Point {
  const t = elapsed - 2.03;
  return { x: target.x + t * 25, y: 9.7 + t * t * 1.75, z: Math.min(-30, target.z - 5) + t * 2 };
}
