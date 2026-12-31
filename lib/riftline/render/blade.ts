import * as T from "three"
import { knifeTiming } from "../battle/melee"
import type { Fighter } from "../battle/types"
import { openHand } from "./hands"
import { knifeGrip } from "./knifeGrip"
import { bladePath, readyKnife } from "./knifeMotion"
import { handleCenter } from "./knifeSteel"
import { meleeSteel } from "./meleeSteel"
import { kukri, meleeWeapons } from "../meleeCatalog"
import { knifeTrail } from "./knifeTrail"
import type { Palette } from "./kit"
import { operators, type Operator } from "./operators"

export function fieldBlade(palette:Palette,id=0) {
  return meleeSteel(palette,id,true)
}

export function heldBlade(palette:Palette,initial=operators[0],allMelee=true) {
  const root=new T.Group(), right=new T.Group()
  const tools=allMelee ? meleeWeapons.map((_,id)=>meleeSteel(palette,id)) : [meleeSteel(palette,0)]
  for(const tool of tools) tool.visible=tool===tools[0]
  let selected=0
  const guard=openHand(palette,initial), grip=knifeGrip(palette,initial), left=guard.hand
  right.add(...tools,grip.hand)
  root.add(right,left)
  const pivot=new T.Vector3()
  const trail=knifeTrail(root)
  let elapsed=Infinity, heavy=false, direction=1, next=1
  function dress(look:Operator) {
    guard.dress(look)
    grip.dress(look)
  }
  function reset() {
    elapsed=Infinity
    heavy=false
    next=1
  }
  function strike(strong:boolean,side?:number) {
    heavy=strong
    direction=side===1 || side===-1 ? side : next
    if (!strong) next=-direction
    elapsed=0
  }
  function pose(time:number,dt:number,sway:number,sprint:number,lower:number,guarding=0,fighter?:Fighter) {
    // Replays and spectators may enter mid-strike. Older snapshots only
    // supplied the slash event, so keep the event clock for those callers.
    const synced=fighter?.knifeHeavy!==undefined && fighter.knifeSide!==undefined
    if (synced) {
      heavy=!!fighter.knifeHeavy
      direction=fighter.knifeSide===-1 ? -1 : 1
    }
    const id=fighter?.melee && tools[fighter.melee] ? fighter.melee : 0
    if (id!==selected) {
      tools[selected].visible=false
      tools[id].visible=true
      selected=id
    }
    const {windup,recovery}=knifeTiming(heavy,id)
    elapsed=synced ? fighter.flash>0 ? Math.max(0,windup+recovery-fighter.flash) : Infinity : elapsed+dt
    const load=Math.max(0,Math.min(1,elapsed/windup,1-(elapsed-windup)/recovery))
    const brace=guarding*(1-load)
    const idle=readyKnife(time,sway,sprint,lower,brace,id)
    trail(idle,elapsed,direction,windup,heavy,id)
    const [x,y,z,pitch,yaw,roll]=bladePath(idle,elapsed,heavy,direction,id)
    right.rotation.set(pitch,yaw,roll,"YXZ")
    right.position.set(x,y,z).sub(pivot.set(...handleCenter).applyQuaternion(right.quaternion))
    grip.align(right)
    // Keep the free hand behind the edge until a cross-body cut has cleared.
    const across=direction>0 && (!heavy || id===kukri)
    const withdraw=across ? T.MathUtils.smoothstep(load,0,elapsed<windup?.9:.4) : 0
    const tuck=Math.max(id ? brace*.137 : 0,withdraw*(id===kukri?.302:.211))
    const swing=Math.sin(time*13.5)*sway
    const lift=Math.sin(time*3)*.006+Math.cos(time*27)*.01*sway
    left.position.set(-.204-.143*load+.013*swing-.054*brace-tuck*.58,
      -.152+lift-(heavy?.103:.184)*load-.265*lower-.047*brace-tuck*.23,-.672-.057*swing+.1*load+.117*brace+tuck)
    left.rotation.set(.22-.196*load,-.49+.19*brace,.53-.15*swing+.18*load)
    guard.align(root)
  }
  return {root,strike,pose,dress,reset}
}
