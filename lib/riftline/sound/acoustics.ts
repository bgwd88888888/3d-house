import { along, clamp, origin, visible } from "../battle/geometry"
import type { Solid } from "../battle/maps"
import type { Event, Fighter, Point } from "../battle/types"

export function report(listener:Fighter,source:Point,solids:Solid[]) {
  const ear=origin(listener)
  const dx=source.x-ear.x,dy=source.y-ear.y,dz=source.z-ear.z
  const range=Math.hypot(dx,dy,dz)
  const clear=visible(ear,source,solids)
  const gain=(clear ? .53 : .22)/(1+.097*range+.0029*range*range)
  const pan=.93*(dx*Math.cos(listener.yaw)+dz*Math.sin(listener.yaw))/Math.max(.1,Math.hypot(dx,dz))
  const cutoff=clear ? 14800/(1+.036*range) : 1540/(1+.019*range)
  return {gain,pan,cutoff}
}

// Only a projectile passing the ears can make a flyby. A ray extended past its
// impact would also whistle through cover or when fired away from the listener.
export function flyby(listener:Fighter,shooter:Fighter,shot:Event,events:Event[],solids:Solid[]) {
  if (shot.type!=="shot" || !shot.pos || !listener.hp || shooter.team===listener.team || shot.target===listener.id) return
  const ear=origin(listener),start=origin(shooter)
  const dx=shot.pos.x-start.x, dy=shot.pos.y-start.y, dz=shot.pos.z-start.z
  const length=Math.hypot(dx,dy,dz)
  if (length<1.7) return
  const dir={x:dx/length,y:dy/length,z:dz/length}
  const passed=(ear.x-start.x)*dir.x+(ear.y-start.y)*dir.y+(ear.z-start.z)*dir.z
  if (passed<1.4 || passed>length-.25) return
  const closest=along(start,dir,passed)
  const x=closest.x-ear.x,z=closest.z-ear.z
  const radius=Math.hypot(x,closest.y-ear.y,z)
  if (radius>=1.85 || !visible(start,closest,solids) || !visible(ear,closest,solids)) return
  // Shotguns send one tracer and potentially several separate pellet hits.
  if (events.some(e=>e.type==="hit" && e.from===shot.from && e.target===listener.id)) return
  const rx=Math.cos(listener.yaw),rz=Math.sin(listener.yaw)
  const side=.92*(x*rx+z*rz)/Math.max(.12,radius)
  const travel=.73*(dir.x*rx+dir.z*rz)
  const strength=clamp((1.85-radius)/1.58,0,1)
  return {from:clamp(side-travel,-1,1),to:clamp(side+travel,-1,1),strength}
}
