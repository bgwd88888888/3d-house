import type { Intent } from "./input";
import { fighters, type Art, type Fighter, type Match, type Pair, type Side } from "./roster";

export const WIDTH = 1280;
export const HEIGHT = 720;
export const FLOOR = 618;
export const MARGIN = 98;
export const SECONDS = 60;
export const COOLDOWN = 240;
export const INTRO = 115;

export type Motion = "idle" | "run" | "jump" | "guard" | "strike" | "dash" | "skill" | "ultimate" | "hurt" | "down";
export type Phase = "intro" | "fight" | "finish" | "result";
export type EffectKind = "hit" | "shield" | "parry" | "break" | "dust" | "cast" | "swing" | "burst" | "power" | "ready";
export interface Effect {
  kind: EffectKind;
  x: number;
  y: number;
  side: Side;
  color: string;
  facing: number;
  age: number;
  life: number;
}

export interface Actor {
  side: Side;
  hero: Fighter;
  x: number;
  y: number;
  vx: number;
  vy: number;
  facing: number;
  hp: number;
  trailHp: number;
  energy: number;
  poise: number;
  motion: Motion;
  age: number;
  hit: boolean;
  stun: number;
  chill: number;
  flash: number;
  cooldown: number;
  dodge: number;
  target: number;
  chain: number;
  follow: number;
  recoil: number;
  streak: number;
  comboTime: number;
  buffer: keyof Pick<Intent, "strike" | "skill" | "ultimate" | "jump"> | null;
  bufferTime: number;
}

export interface Shot {
  side: Side;
  kind: Art | "ultimate";
  x: number;
  y: number;
  vx: number;
  age: number;
  delay: number;
  life: number;
  damage: number;
  radius: number;
}

export interface RecordLine {
  hits: number;
  guards: number;
  longest: number;
}

export interface Duel {
  records: Pair<RecordLine>;
  match: Match;
  actors: Pair<Actor>;
  scores: Pair<number>;
  round: number;
  tick: number;
  remaining: number;
  phase: Phase;
  phaseTime: number;
  winner: Side | null;
  stopped: number;
  shake: number;
  effects: Effect[];
  shots: Shot[];
}

function actor(side: Side, id: number): Actor {
  return {
    hero: fighters[id], side, x: side ? 934 : 346, y: 0, facing: side ? -1 : 1, vx: 0, vy: 0,
    hp: 100, trailHp: 100, poise: 100, energy: 0, motion: "idle", age: 0, hit: false,
    stun: 0, chill: 0, flash: 0, cooldown: 0, dodge: 0, target: 0,
    chain: 0, follow: 0, recoil: 0, streak: 0, comboTime: 0, buffer: null, bufferTime: 0,
  };
}

export function newDuel(match: Match, round = 1, scores: Pair<number> = [0, 0]): Duel {
  return {
    match, round, scores, records: [{hits: 0, guards: 0, longest: 0}, {hits: 0, guards: 0, longest: 0}],
    actors: [actor(0, match.picks[0]), actor(1, match.picks[1])],
    tick: 0, remaining: SECONDS * 60, phase: "intro", phaseTime: 0, winner: null,
    stopped: 0, shake: 0, effects: [], shots: [],
  };
}

export function effect(game: Duel, a: Actor, kind: EffectKind, life: number, x = a.x, y = a.y + 95) {
  game.effects.push({ kind, life, x, y, age: 0, side: a.side, facing: a.facing, color: a.hero.color });
}

export function motion(a: Actor, name: Motion) {
  a.motion = name;
  a.age = 0;
  a.hit = false;
}

export function charge(game: Duel, a: Actor, amount: number) {
  const before = a.energy;
  a.energy = Math.min(100, before + amount);
  if (a.energy === 100 && before < 100) effect(game, a, "ready", 46);
}

export const bound = (x: number) => Math.min(WIDTH - MARGIN, Math.max(MARGIN, x));
export const rival = (side: Side): Side => side === 0 ? 1 : 0;
export const activeCounter = (a: Actor) => a.motion === "skill" && a.hero.art === "counter" && a.age < 17;
