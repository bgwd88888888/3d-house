import { clamp } from "../battle/geometry"
import { receiveMarker } from "../battle/markers"
import { type Event, type Frame, idle, type Input, type Match } from "../battle/types"
import { defaultSetup, type Rules } from "../catalog"
import { validFrame, validEvent } from "./validation"
import { cleanName } from "../storage"

type Loadout = { gun:number; melee?:number }
export type Member = Loadout & { id:number; name:string; role?:number }
export type Roster = { type:"roster"; rules:Rules; members:Member[]; id:number }
export type Command = Loadout & { type:"input"; cmd:Input; round:number }
export type Snapshot = Frame & { type:"frame"; events:Event[] }
type Join = Omit<Member,"id"> & { type:"join"; team:number }
export type Packet = Roster | Command | Snapshot | Join | {type:"start"|"full"|"leave"}

export function seat(members:Member[],team:number) {
  const seats = team===0 ? [1,2,3,4,5,6,7,8,9] : [5,6,7,8,9,1,2,3,4]
  return seats.find(id=>!members.some(p=>p.id===id))
}
export function memberName(value:string,members:Member[]) {
  const base=cleanName(value)
  const taken=new Set(members.map(m=>m.name))
  let name=base
  for (let n=2;taken.has(name);n++) name=base.slice(0,9-String(n).length)+"-"+n
  return name
}
export function readCommand(src:Input,prev:Input) {
  const out = idle()
  if (!src) return out
  for (const key of ["forward","right","yaw","pitch"] as const)
    out[key] = Number.isFinite(src[key]) ? clamp(src[key],key==="yaw"?-1e4:-1.5,key==="yaw"?1e4:1.5) : 0
  for (const key of ["aim","shoot","crouch","sprint"] as const) out[key] = src[key]===true
  for (const key of ["reload","grenade","jump","tap","altTap","ping"] as const) out[key] = prev[key] || src[key]===true
  out.slot = src.slot===0 || src.slot===1 || src.slot===2 ? src.slot : prev.slot
  return out
}
export function snapshot(game: Match, events:Event[]): Snapshot {
  return { type:"frame",events,score:game.score,time:game.time,finished:game.finished,
    frags:game.frags,fighters:game.fighters }
}
export function receiveFrame(game:Match,frame:Snapshot,id:number) {
  if (!validFrame(frame,game,game.rules.goal)) return
  frame.fighters.forEach((player,i)=>{
    const old = game.fighters[i]
    if (i===id && (!old.hp || old.deaths!==player.deaths) && player.hp) {
      game.inputs[id].yaw = player.yaw
      game.inputs[id].pitch = player.pitch
    }
    for (const key of Object.keys(old)) Reflect.set(old,key,Reflect.get(player,key))
    if (game.rules.mode!==1) {
      old.melee=player.melee??defaultSetup.melee
      old.nextMelee=player.nextMelee??old.melee
    }
    old.name=cleanName(player.name)
  })
  game.time=frame.time
  game.score=frame.score
  game.finished=frame.finished
  game.frags=frame.frags
  for (const e of frame.events) {
    if (!validEvent(e)) continue
    if (e.type==="ping") {
      if (game.fighters[id].team!==game.fighters[e.from].team) continue
      receiveMarker(game,e)
    }
    game.events.push(e)
  }
}
