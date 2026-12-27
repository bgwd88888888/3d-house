import { groundY } from "../terrain/earth";
import { clamp, type Fighter, type Difficulty } from "./rules";

function unit(id: number, x: number, z: number, ally: boolean): Fighter {
  return {
    id, x, z, ally, y: groundY(x, z), yaw: ally ? Math.PI : 0, run: 0, phase: id * 3.47,
    fire: 0, fall: 0, crouch: 0, hp: 100, lane: 0, speed: 0, timer: 0, hold: 0, shots: 0, age: 0,
  };
}

export function makeAllies(count: number) {
  return Array.from({ length: count }, (_, i) => {
    const x = (i % 2 === 0 ? -1 : 1) * (3.9 + Math.floor(i / 2) * 1.42);
    return { ...unit(-i - 1, x, -.82, true), timer: .9 + i * .61, y: -.17 };
  });
}

export function attacker(id: number, wave: number, rank: number, difficulty: Difficulty, random: () => number) {
  const opening = rank < Math.min(4 + wave, 9);
  const depth = opening ? 20 + rank * 2.7 + random() * 4 : 37 + random() * 18;
  const flank = wave % 6 === 2;
  const lane = rank === 0 ? 0 : (rank % 2 ? 1 : -1) * (flank ? .24 + random() * .21 : .04 + random() * .39);
  const soldier = unit(id, lane * (depth + 2), -depth, false);
  soldier.lane = lane;
  soldier.run = 1;
  soldier.speed = (1.7 + random() * .95 + Math.min(1.55, wave * .12)) * [.84, 1, 1.12][difficulty];
  soldier.timer = 2 + random() * 4;
  soldier.shots = wave % 6 === 4 ? 3 : 1 + Math.floor(random() * 2);
  return soldier;
}

export function advance(s: Fighter, dt: number, playerX: number) {
  s.age += dt;
  s.timer -= dt;
  s.hold = Math.max(0, s.hold - dt);
  s.fire *= Math.exp(-dt * 17);
  const firing = s.hold > 0;
  s.crouch += (Number(firing) - s.crouch) * clamp(dt * 7);
  s.run += (Number(!firing) - s.run) * clamp(dt * 11);
  const step = dt * s.speed * s.run;
  s.phase += step * 4.55;
  s.z += step;
  const weave = Math.sin(s.age * 1.38 + s.phase * .06 + s.id * 2.1);
  const laneX = s.lane * (2 - s.z) + weave * .95;
  const vx = clamp((laneX - s.x) * 1.5, -.85, .85);
  s.x += step * vx;
  s.y = groundY(s.x, s.z);
  s.yaw = firing ? Math.atan2(playerX - s.x, -s.z) : Math.atan(vx);
}
