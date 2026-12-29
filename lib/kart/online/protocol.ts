import type { Cue } from "../drive";
import type { Controls, Driver } from "../grid";
import type { Entrant } from "../race";

export interface Course {
  track: number;
  level: number;
}

export type Command =
  | { type: "join"; driver: Entrant }
  | { type: "course"; course: Course }
  | { type: "ready"; ready: boolean }
  | { type: "start" | "loaded" | "reset" }
  | { type: "input"; seq: number; controls: Controls };

export interface Score {
  name: string;
  finish: number;
  remaining: number;
  ai: boolean;
  paint: string;
}

export interface Lobby extends Course {
  type: "lobby";
  slot: number;
  members: (Entrant & { ready: boolean })[];
  results?: Score[];
  notice?: string;
}

export interface Lineup extends Course {
  type: "load";
  slot: number;
  entrants: Entrant[];
}

type PoseKey = "distance" | "offset" | "speed" | "yaw" | "wheel" | "height" | "slide" | "drift" |
  "shortcut" | "braking" | "boostTime" | "miniTime" | "doubleTime" | "trick" | "airTime" | "roll" | "trickPhase" | "vertical" | "finish";

export interface Frame {
  type: "frame";
  time: number;
  ack: number;
  inputAt: number;
  player: Driver;
  cars: Pick<Driver, PoseKey>[];
  cues: Cue[];
  remaining: number;
}

export type Update = Lobby | Lineup | Frame
  | { type: "latency"; values: (number | null)[] }
  | { type: "takeover"; slot: number }
  | { type: "error"; message: string };

export function canStart(members: Lobby["members"]) {
  return members.length >= 2 && members.every((member, index) => !index || member.ready);
}
