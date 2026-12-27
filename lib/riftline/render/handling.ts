import { angle, clamp } from "../battle/geometry"
import type { Fighter } from "../battle/types"
import { strideLength } from "./gait"

type Handling = {
  yaw:number; pitch:number; vy:number; phase:number; turn:number; rise:number; landing:number; inspect:number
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
