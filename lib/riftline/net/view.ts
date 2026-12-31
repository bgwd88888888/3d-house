import { angle, distance } from "../battle/geometry"
import { move } from "../battle/motion"
import { tick } from "../battle/simulation"
import type { Match } from "../battle/types"

// Render between host snapshots without changing authoritative positions, health or ammunition.
export function guestView(source:Match, id:number) {
  const view:Match={...source,fighters:source.fighters.map(p=>({...p}))}
  let last=-1, age=0
  function update(dt:number) {
    const fresh=last!==source.time
    age=fresh ? 0 : Math.min(.1,age+dt)
    const elapsed=source.time+age
    view.time=source.finished ? source.time : Math.max(elapsed,view.time)
    view.finished=source.finished
    view.frags=source.frags
    view.score=source.score
    for(const remote of source.fighters) {
      const p=view.fighters[remote.id], self=p.id===id
      const snap=last<0 || source.finished || !remote.hp || !p.hp || p.deaths!==remote.deaths ||
        distance(p,remote)>1.6 || Math.abs(p.y-remote.y)>1.35
      const {x,y,z,yaw,pitch}=p
      Object.assign(p,remote)
      if (snap) continue
      if (p.slot===2 && age) {
        p.flash=Math.max(0,p.flash-age)
        if (p.guard) p.guard=Math.max(0,p.guard-age)
        if (p.parryFlash) p.parryFlash=Math.max(0,p.parryFlash-age)
        if (p.guardCooldown) p.guardCooldown=Math.max(0,p.guardCooldown-age)
      }
      if (self) {
        const cmd={...source.inputs[id],jump:false}
        // Limit local motion to a short collision-checked preview when a connection stalls.
        for (let left=Math.min(.085,age+.028);left>0;left-=tick) move(p,cmd,view.map,Math.min(left,tick),source.fighters)
      }
      const alpha=1-Math.exp(-dt*(self?52:30))
      p.x=x+(p.x-x)*alpha
      p.y=y+(p.y-y)*alpha
      p.z=z+(p.z-z)*alpha
      if (!self) {
        p.yaw=yaw+angle(p.yaw-yaw)*alpha
        p.pitch=pitch+(p.pitch-pitch)*alpha
      }
    }
    last=source.time
  }
  return {view,update}
}
