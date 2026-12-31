import { angle, clamp } from "../battle/geometry"
import type { Fighter } from "../battle/types"
import { secondary, weapons } from "../catalog"
import { strideLength } from "./gait"

type Handling = {
  yaw:number; pitch:number; vy:number; phase:number; turn:number; rise:number; landing:number; inspect:number
}

export function cycleAction(id:number,elapsed:number,flash:number,empty:boolean) {
  const bolt=id===3, pump=id===4
  if (!bolt && !pump) {
    const hold=empty && (id===0 || id===secondary)
    const stroke=hold ? 1 : clamp(flash/.058,0,1)
    return {rotation:0,travel:0,z:(id===secondary?.037:.047)*stroke,reach:0}
  }
  const phase=clamp((elapsed-.09)/(weapons[id].delay*.58),0,1)
  const lift=Math.min(1,Math.sin(phase*Math.PI)*2)
  const pull=bolt ? clamp((phase-.16)/.68,0,1) : phase
  const travel=Math.sin(pull*Math.PI)**2
  // Catch the handle before lifting it, then release it after it locks again.
  const reach=bolt ? clamp(Math.min(elapsed/.096,(.948-elapsed)/.14),0,1) : 0
  return {rotation:bolt ? lift*.88 : 0,travel,z:travel*(bolt?.108:.08),reach}
}

// Motion stays on the view model. The crosshair and hit direction follow the player.
export function handling(previous:Handling|undefined,p:Fighter,dt:number,held:boolean):Handling {
  const {yaw,pitch,vy}=p
  const last=previous??{yaw,pitch,vy,phase:0,turn:0,rise:0,landing:0,inspect:0}
  const jump=p.grounded && last.vy< -1 ? Math.min(1,-last.vy/6) : 0
  const landing=Math.max(jump,last.landing*Math.exp(-dt*15))
  const turn=clamp(last.turn*Math.exp(-dt*13)+angle(yaw-last.yaw)*.052,-.028,.028)
  const rise=clamp(last.rise*Math.exp(-dt*14)+(pitch-last.pitch)*.069,-.022,.022)
  const phase=last.phase+(p.grounded?p.speed*dt*2*Math.PI/strideLength(p):0)
  const interrupt=p.aim || p.sprint || p.reload || !p.hp || p.cooldown || p.slot===2
  const target=held?1:0
  const inspect=interrupt?0:target+(last.inspect-target)*Math.exp(-dt*(held?9:19))
  return {yaw,pitch,vy,phase,turn,rise,landing,inspect}
}
