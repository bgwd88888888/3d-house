/**
 * 庭院随机走动：只挑看得见的直线目标，人与鸡互相让路。
 *
 * 不含渲染依赖，可以脱离页面长时间模拟。
 */
import {
  createSeededRandom,
  distance2,
  isPathClear,
  isWalkable,
  sampleWanderTarget,
  type Vec2,
} from "@/lib/gardenNavigation";

export type Wanderer = {
  x: number;
  z: number;
  facing: number;
  moving: boolean;
  home: Vec2;
  homeRadius: number;
  /** 与房屋、院墙保持的距离 */
  agentRadius: number;
  speed: number;
  target: Vec2 | null;
  /** 停留时为剩余停留时间，行走时为放弃前的剩余时间 */
  timer: number;
  random: () => number;
};

type WandererOptions = {
  x: number;
  z: number;
  facing: number;
  homeRadius: number;
  agentRadius: number;
  speed: number;
  seed: number;
};

/** 身体半径小于避障半径：彼此可以擦肩而过，但不会穿过对方。 */
const BODY_SCALE = 0.62;
const ARRIVE = 0.15;

/** 出生点若在障碍里，螺旋外扩找最近可行走点 */
function resolveSpawn(x: number, z: number, agentRadius: number): Vec2 {
  if (isWalkable(x, z, agentRadius)) return { x, z };
  for (let ring = 1; ring <= 12; ring += 1) {
    const radius = ring * 0.55;
    for (let i = 0; i < 12; i += 1) {
      const angle = (i / 12) * Math.PI * 2;
      const nx = x + Math.cos(angle) * radius;
      const nz = z + Math.sin(angle) * radius;
      if (isWalkable(nx, nz, agentRadius)) return { x: nx, z: nz };
    }
  }
  return { x, z };
}

export function createWanderer({ x, z, facing, seed, ...rest }: WandererOptions): Wanderer {
  const home = resolveSpawn(x, z, rest.agentRadius);
  const random = createSeededRandom(seed);
  return { ...home, ...rest, home, facing, random, moving: false, target: null, timer: 0.4 + random() * 1.8 };
}

/** 朝这个方向迈步会不会挤到别人；已经挨在一起时，走远总是允许的。 */
function crowds(self: Wanderer, x: number, z: number, others: Iterable<Wanderer>): boolean {
  for (const other of others) {
    if (other === self) continue;
    const limit = (self.agentRadius + other.agentRadius) * BODY_SCALE;
    const next = distance2({ x, z }, other);
    if (next < limit && next < distance2(self, other)) return true;
  }
  return false;
}

function pickTarget(self: Wanderer, others: Iterable<Wanderer>): Vec2 | null {
  for (let attempt = 0; attempt < 16; attempt += 1) {
    const target = sampleWanderTarget(self.home, self.random, self.homeRadius, self.agentRadius);
    if (!target) continue;
    const length = distance2(self, target);
    if (length < 1.2 || !isPathClear(self, target, self.agentRadius)) continue;
    const reach = Math.min(0.4, length) / length;
    if (crowds(self, self.x + (target.x - self.x) * reach, self.z + (target.z - self.z) * reach, others)) continue;
    return target;
  }
  return null;
}

function rest(self: Wanderer, seconds: number): void {
  self.moving = false;
  self.target = null;
  self.timer = seconds;
}

/** 前路被挡时立刻换一个走得通的目标；暂时没有就原地等一会儿。 */
function redirect(self: Wanderer, others: Iterable<Wanderer>): void {
  const target = pickTarget(self, others);
  if (!target) {
    rest(self, 0.5 + self.random());
    return;
  }
  self.target = target;
  self.timer = distance2(self, target) / self.speed + 5;
}

export function stepWanderer(self: Wanderer, dt: number, others: Iterable<Wanderer>): void {
  self.timer -= dt;
  if (!self.target) {
    self.moving = false;
    if (self.timer <= 0) redirect(self, others);
    return;
  }

  const dx = self.target.x - self.x;
  const dz = self.target.z - self.z;
  const length = Math.hypot(dx, dz);
  if (length < ARRIVE || self.timer <= 0) {
    rest(self, 1.4 + self.random() * 3.2);
    return;
  }

  let turn = Math.atan2(dx, dz) - self.facing;
  turn = Math.atan2(Math.sin(turn), Math.cos(turn));
  self.facing += turn * Math.min(1, dt * 6);
  self.moving = true;
  // 位置始终沿检查过的直线前进；没转过身来之前先原地转，不会横着滑。
  const step = Math.min(self.speed * dt * Math.max(0, Math.cos(turn)) ** 2, length);
  const x = self.x + (dx / length) * step;
  const z = self.z + (dz / length) * step;
  if (step > 0 && (!isWalkable(x, z, self.agentRadius) || crowds(self, x, z, others))) {
    redirect(self, others);
    return;
  }
  self.x = x;
  self.z = z;
}
