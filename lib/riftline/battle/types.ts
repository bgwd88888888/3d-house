import type { Rules } from "../catalog"
import type { Arena } from "./maps"
import type { Navigation } from "./navigation"
import type { Cover } from "./cover"

export type Point = { x: number; y: number; z: number }
export type Facing = { yaw: number; pitch: number }
export type Input = Facing & {
  right: number; forward: number; aim: boolean; sprint: boolean; shoot: boolean; tap: boolean; altTap: boolean; crouch: boolean
  jump: boolean; reload: boolean; grenade: boolean; ping: boolean; slot: number
}
export const idle = (): Input => ({
  right: 0, forward: 0, shoot: false, tap: false, altTap: false, aim: false, sprint: false, crouch: false, pitch: 0, yaw: 0,
  jump: false, reload: false, grenade: false, ping: false, slot: -1
})
export function clearPresses(cmd:Input) {
  cmd.tap=cmd.altTap=cmd.ping=cmd.grenade=cmd.reload=cmd.jump=false
  cmd.slot=-1
}
export type Fighter = Point & Facing & {
  id: number; human: boolean; team: number; name: string
  vy: number; grounded: boolean; crouch: boolean; aim: boolean; sprint: boolean; speed: number
  hp: number; shield: number; dead: number; killer: number; lastHit: number; streak: number
  primary: number; nextGun: number; gun: number; slot: number; clips: number[]; reserves: number[]
  melee?:number; nextMelee?:number
  knifeSide?:number; knifeHeavy?:boolean; guard?:number; guardCooldown?:number; parryFlash?:number
  frag: boolean; cooldown: number; heat: number; recoil: number; reload: number; flash: number
  parries?:number; backstabs?:number
  kills: number; assists: number; deaths: number; heads: number; hits: number; shots: number; best: number
}
export type Frag = Point & { owner: number; v: Point; life: number }
export type Event = {
  type: "shot" | "hit" | "kill" | "reload" | "blast" | "throw" | "spawn" | "swap" | "slash" | "parry" | "bounce" | "ping"
  from: number; target?: number; pos?: Point; value?: number; head?: boolean; weapon?: number; melee?:number; heavy?: boolean; side?:number; backstab?:boolean
}
export type Frame = {
  fighters: Fighter[]; frags: Frag[]; time: number; score: number[]; finished: boolean
}
export type Brain = {
  target: number; waypoint: number; decision: number; burst: number; reaction: number; strafe: number; sight: number
  cover?:Cover|null
}
export type Marker = { pos:Point; from:number; until:number; enemy:boolean; helpers:number[] }
export type Match = Frame & {
  markers: (Marker|undefined)[]
  map: Arena; rules: Rules; nav: Navigation; events: Event[]; brains: Brain[]
  shoves:({x:number;z:number;left:number}|undefined)[]
  knifeQueue:("light"|"heavy"|"guard"|undefined)[]
  inputs: Input[]; credit: number[][]; random: () => number
}
