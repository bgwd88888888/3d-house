import { axe, meleeWeapon } from "../meleeCatalog"
import type { Solid } from "./maps"
import type { Fighter, Input, Match, Point } from "./types"
import { along, clamp, direction, origin, visible } from "./geometry"

export const knifeTiming=(heavy:boolean,id=0)=>meleeWeapon(id)[heavy ? "heavy" : "light"]

export const guardWindow=.25, guardDelay=1.4
const ready=(left:number)=>left<1e-6

export function guardPose(p:Fighter) {
  const left=p.guard??0
  return clamp(Math.max(Math.min(guardWindow-left,left)*24,(p.parryFlash??0)*10),0,1)
}

export function lunge(p:Fighter) {
  if (!p.knifeHeavy || !p.grounded || p.crouch) return 0
  const {heavy,drive}=meleeWeapon(p.melee)
  const phase=(p.flash-heavy.recovery)/heavy.windup
  return phase>0 && phase<1 ? drive*Math.sin(phase*Math.PI) : 0
}

// Return a single contact tick. Resolve it after every fighter has moved or raised a guard.
export function advanceBlade(game:Match,p:Fighter,cmd:Input,previous:number,dt:number) {
  const queue=game.knifeQueue
  if (p.guard) p.guard=p.guard>dt+1e-6 ? p.guard-dt : 0
  if (p.guardCooldown) p.guardCooldown=p.guardCooldown>dt+1e-6 ? p.guardCooldown-dt : 0
  if (p.parryFlash) p.parryFlash=Math.max(0,p.parryFlash-dt)
  const guard=cmd.reload && game.rules.mode===2 && (p.guardCooldown??0)<=p.cooldown+1e-6
  const pressed=guard ? "guard" : cmd.altTap ? "heavy" : cmd.tap ? "light" : undefined
  if (!ready(p.cooldown)) {
    if (p.human && p.cooldown<=.13 && pressed) queue[p.id]=pressed
    const {recovery}=knifeTiming(!!p.knifeHeavy,p.melee)
    return previous>recovery+1e-6 && p.flash<=recovery+1e-6
  }
  p.cooldown=p.flash=0
  const action=pressed ?? queue[p.id] ?? (cmd.aim ? "heavy" : cmd.shoot ? "light" : undefined)
  queue[p.id]=undefined
  if (!action) return false
  if (action==="guard") {
    p.shield=0
    p.guard=guardWindow
    p.guardCooldown=guardDelay
    p.cooldown=guardWindow+.31
    return false
  }
  const heavy=action==="heavy"
  const {windup,recovery}=knifeTiming(heavy,p.melee)
  p.shield=0
  p.knifeSide=heavy || p.knifeSide!==1 ? 1 : -1
  p.knifeHeavy=heavy
  p.flash=p.cooldown=windup+recovery
  game.events.push({type:"slash",from:p.id,melee:p.melee,heavy,side:p.knifeSide})
  return false
}

function headContact(eye:Point,forward:Point,head:Point,solids:Solid[],reach:number) {
  const dx=head.x-eye.x,dy=head.y-eye.y,dz=head.z-eye.z
  const depth=dx*forward.x+dy*forward.y+dz*forward.z
  if (depth<=0 || depth>reach) return false
  const hit=along(eye,forward,depth)
  return Math.hypot(head.x-hit.x,head.y-hit.y,head.z-hit.z)<.194 && visible(eye,hit,solids)
}

// Compare the attack direction to the nearest reachable point on the torso.
// At close range a crouched opponent still has a head and shoulders to hit.
export function knifeTarget(p:Fighter,fighters:readonly Fighter[],solids:Solid[],heavy:boolean,first?:Fighter) {
  const eye=origin(p),forward=direction(p.yaw,p.pitch)
  const {reach,cosine}=knifeTiming(heavy,p.melee)
  let best=Infinity, result:{victim:Fighter;pos:Point;backstab:boolean;blocked:boolean;head:boolean}|undefined
  for (const victim of fighters) {
    if (first===victim || !victim.hp || victim.shield || victim.team===p.team) continue
    const dx=victim.x-eye.x,dz=victim.z-eye.z
    const flat=Math.hypot(dx,dz)
    if (flat>reach || flat<.001) continue
    // A sweep catches enemies side by side, never a second body directly behind the first.
    if (first && Math.abs((first.x-eye.x)*dz-(first.z-eye.z)*dx)<.52*flat) continue
    const pos=origin(victim)
    pos.y=clamp(eye.y+Math.sin(p.pitch)*flat,victim.y+.48,pos.y+.08)
    const dy=pos.y-eye.y, range=Math.hypot(flat,dy)
    const facing=(dx*forward.x+dy*forward.y+dz*forward.z)/range
    if (range>reach || facing<cosine-.115/range) continue
    const score=range+(1-facing)*.94
    if (score>=best || !visible(eye,pos,solids)) continue
    const behind=(Math.sin(victim.yaw)*dx-Math.cos(victim.yaw)*dz)/flat
    best=score
    const backstab=!heavy && behind>.72 && flat<1.82
    const head=!heavy && !backstab && p.melee===axe && headContact(eye,forward,origin(victim),solids,reach)
    result={victim,pos,head,backstab,blocked:!!victim.guard && behind<-.38}
  }
  return result
}
