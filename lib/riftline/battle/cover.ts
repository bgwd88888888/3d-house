import { distance, eye, floorAt, origin, radius, visible } from "./geometry"
import type { Arena } from "./maps"
import type { Fighter, Point } from "./types"

export type Cover = { pos:Point; crouch:boolean; watch:Point }

// A reload is short enough that taking a detour around a wall would waste it.
// Only consider a direct walk, keeping the last visible threat in front.
export function coverForReload(p:Fighter,enemy:Fighter,map:Arena):Cover|null {
  const watch=origin(enemy)
  const start=distance(p,watch)
  const limit=Math.min(5.6,p.reload*4.4)
  const source={x:p.x,y:p.y,z:p.z}
  const standing=eye({...p,crouch:false}), low=eye({...p,crouch:true})
  function shelter(pos:Point) {
    function hidden(height:number) {
      const y=pos.y+height
      if (visible(watch,{...pos,y:y+.13},map.solids)) return false
      // A visible shoulder at the edge still leaves the bot open to a shot.
      const width=radius/Math.max(radius,distance(watch,pos))
      const dx=(watch.z-pos.z)*width,dz=(pos.x-watch.x)*width
      return !visible(watch,{x:pos.x+dx,y:y-.12,z:pos.z+dz},map.solids) &&
        !visible(watch,{x:pos.x-dx,y:y-.12,z:pos.z-dz},map.solids)
    }
    if (hidden(standing)) return {pos,crouch:false,watch}
    if (hidden(low)) return {pos,crouch:true,watch}
    return null
  }
  let best=shelter(source)
  if (best) return best
  let cost=Infinity
  for (let i=0;i<16;i++) {
    const yaw=i*Math.PI/8
    const dx=Math.sin(yaw),dz=Math.cos(yaw)
    let floor=p.y
    for(let d=.35;d<=limit && d<cost;d+=.35) {
      const x=p.x+dx*d,z=p.z+dz*d
      const next=floorAt(x,z,map.solids,radius-.0001)
      if (next>floor+.29 || next<floor-.48) break
      floor=next
      const spot=shelter({x,y:next,z})
      if (!spot) continue
      const risk=Math.max(0,start-distance(spot.pos,watch))
      const price=d+risk*.72+(spot.crouch?.45:0)
      if (price<cost) {
        cost=price
        best=spot
      }
      break
    }
  }
  return best
}
