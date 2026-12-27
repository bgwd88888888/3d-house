import { groundY } from "../terrain/earth";
import { clamp, type Fighter, type Point } from "./rules";

export const direction = (yaw: number, pitch: number): Point => ({
  x: Math.sin(yaw) * Math.cos(pitch), y: Math.sin(pitch), z: -Math.cos(yaw) * Math.cos(pitch),
});
export const at = (from: Point, ray: Point, t: number): Point => ({
  x: from.x + ray.x * t, y: from.y + ray.y * t, z: from.z + ray.z * t,
});

// Test a separate head and torso. A small angular allowance keeps distant targets playable on touchscreens.
export function sight(from: Point, ray: Point, enemies: Fighter[], tolerance = .002) {
  let target: Fighter | undefined;
  let head = false;
  let distance = Infinity;
  for (const soldier of enemies) {
    if (soldier.hp <= 0) continue;
    const dx = soldier.x - from.x;
    const d = (dx * ray.x + soldier.z * ray.z) / (1 - ray.y * ray.y);
    if (d <= 0 || d >= distance) continue;
    const width = Math.hypot(dx - ray.x * d, soldier.z - ray.z * d);
    const allowance = tolerance * d;
    if (width > .34 + allowance) continue;
    const y = from.y + ray.y * d - soldier.y;
    const top = 1.61 - soldier.crouch * .46 - soldier.run * .09;
    if (y < -allowance || y > top + .19 + allowance) continue;
    const isHead = y > top - .15;
    if (isHead && width > .2 + allowance) continue;
    target = soldier;
    head = isHead;
    distance = d;
  }
  return { target, head, distance };
}

export function landing(from: Point, ray: Point, max: number, lock?: Fighter): Point {
  let d = 4;
  if (lock) d = clamp(Math.hypot(lock.x - from.x, lock.z), 4, max);
  else {
    for (; d < max; d += .5) {
      const p = at(from, ray, d);
      if (p.y <= groundY(p.x, p.z)) break;
    }
  }
  const { x, z } = at(from, ray, d);
  return { x, y: groundY(x, z), z };
}

export function grenadePosition(start: Point, target: Point, t: number) {
  const arc = 2 + Math.abs(target.z) * .18;
  return {
    x: start.x + (target.x - start.x) * t,
    y: start.y + (target.y - start.y) * t + arc * 4 * t * (1 - t),
    z: start.z + (target.z - start.z) * t,
  };
}
