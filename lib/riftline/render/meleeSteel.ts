import * as T from "three"
import { cuttingEdge, handleCenter, knifeSteel, knifeTip } from "./knifeSteel"
import { Kit, type Palette, type Vec } from "./kit"
import { kukri } from "./kukri"
import { hatchet } from "./hatchet"
import { spade } from "./spade"

const z=handleCenter[2]
const profiles=[
  {tip:knifeTip,edge:cuttingEdge},
  {tip:[-.091,.347,z],edge:[-.098,.244,z]},
  {tip:[-.166,.32,z],edge:[-.16,.273,z]},
  {tip:[0,.447,z],edge:[-.104,.35,z]}
] as const satisfies readonly {tip:Vec;edge:Vec}[]

export function meleeEdge(id:number):{tip:Vec;edge:Vec} {
  return profiles[id]??profiles[0]
}

export function meleeSteel(palette:Palette,id:number,field=false) {
  const forge=[kukri,hatchet,spade][id-1]
  if (!forge) return knifeSteel(palette,field)
  const k=new Kit(palette)
  forge(k,field)
  return k.finish(new T.Group(),false)
}
