import type { SoldierPose } from "../troops";

export const weapons = [
  { name: "重机枪", model: "勃朗宁", capacity: 100, damage: 54, interval: 0.097, reload: 3.35, fov: 39, spread: .0085 },
  { name: "步枪", model: "中正式", capacity: 5, damage: 110, interval: .58, reload: 1.95, fov: 28, spread: .004 },
  { name: "狙击枪", model: "毛瑟 · 6×", capacity: 5, damage: 200, interval: 1.12, reload: 2.45, fov: 10, spread: .006 },
] as const;
export type Weapon = 0 | 1 | 2;
export type Mode = "campaign" | "endless";
export type Difficulty = 0 | 1 | 2;
export type Options = { allies: number; difficulty: Difficulty; mode: Mode };
export const difficulties = ["新兵", "老兵", "精锐"];
export const finalWave = 6;
export const airCooldown = 36;
export const clamp = (v: number, min = 0, max = 1) => Math.max(min, Math.min(v, max));
export const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
export const smooth = (a: number, b: number, dt: number, speed = 13) => lerp(a, b, 1 - Math.exp(-speed * dt));
export const waveSize = (wave: number, difficulty: Difficulty) =>
  Math.round(Math.min(60, 6 + wave * 4 + Math.max(0, wave - 3) * 3) * [.8, 1, 1.2][difficulty]);
export const waveNames = ["前哨接敌", "两翼突袭", "集群冲锋", "交叉火力", "突击梯队", "全线压境"];

export interface Point { x: number; y: number; z: number }
export type Fighter = SoldierPose & {
  hp: number; lane: number; speed: number;
  timer: number; hold: number; shots: number; age: number;
};
export type Attack = "rifle" | "grenade" | "strike" | "ally";
export type Cue =
  | { type: "fire"; weapon: Weapon }
  | { type: "reload" | "ready" | "throw" | "air" | "swap" | "breach" | "wave" }
  | { type: "tracer"; from: Point; to: Point; team: "enemy" | "friend" | "self" }
  | { type: "burst"; point: Point; power: number }
  | { type: "impact"; point: Point; body: boolean }
  | { type: "hit"; kill: boolean; head: boolean; score: number; via: Attack }
  | { type: "hurt"; side: number };
export type Grenade = { start: Point; target: Point; elapsed: number; duration: number };
export type Sortie = { target: Point; elapsed: number; dropped: number };
export const blankInput = () => ({
  fire: false, aim: false, cover: false, move: 0, tap: false, touch: false,
});
export type Input = ReturnType<typeof blankInput>;
