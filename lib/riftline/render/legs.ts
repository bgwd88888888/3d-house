import type { Group } from "three"
import type { Fighter } from "../battle/types"
import { Kit, type Palette } from "./kit"
import { footstep, type Gait, shin, thigh } from "./gait"

export function leg(palette: Palette, color: number, side: number, root: Group) {
  const k = new Kit(palette), dark=0x1a202a
  k.tube(0,-.21,0,.125,.43,color,"uniform",undefined,.098)
  k.oval(0,-.192,.011,.238,.477,.259,color,"uniform")
  for (const y of [-.115,-.29]) k.tube(0,y,.005,y===-.115?.131:.121,.04,dark,"cloth")
  k.box(side*.097,-.196,.014,.103,.196,.178,0x373a41,"uniform",.024)
  k.box(side*.15,-.149,.014,.018,.066,.174,0x252830,"cloth",.005)
  k.box(side*.162,-.179,.014,.008,.034,.051,0x6d7475,"steel")
  k.oval(0,-thigh,-.014,.226,.212,.222,dark)
  k.box(0,-.406,-.111,.148,.165,.091,0x464951,"steel",.042)
  k.box(0,-.406,-.15,.091,.11,.019,0x262b34,"matte",.007)
  const top = k.finish(root,false)
  top.position.x = .139*side
  k.tube(0,-.135,0,.103,.29,color,"uniform",undefined,.086)
  k.tube(0,-.184,0,.099,.044,dark,"cloth")
  k.tube(0,-.269,0,.092,.16,dark)
  k.tube(0,-.225,0,.099,.025,0x323a42)
  const bottom = k.finish(top,false)
  bottom.position.y = -thigh
  k.box(0,-.028,-.049,.177,.143,.303,dark,"matte",.046)
  k.box(0,-.086,-.049,.183,.046,.321,0x10151c,"matte",.019)
  for (let i=0;i<3;i++) k.box(0,.012+i*.024,-.114+i*.01,.106,.012,.025,0x515356)
  const boot=k.finish(bottom,false)
  boot.position.y=-shin
  return { top,bottom,boot,side }
}

type Leg = ReturnType<typeof leg>
export function copyLeg(from:Leg,top:Group):Leg {
  const bottom=top.children[from.top.children.indexOf(from.bottom)] as Group
  const boot=bottom.children[from.bottom.children.indexOf(from.boot)] as Group
  return {top,bottom,boot,side:from.side}
}

export function poseLeg(part:Leg,step:Gait,p:Fighter,height:number) {
  const {hip,side,knee,toe}=footstep(step,p,part.side,height)
  part.top.position.y=height
  part.top.rotation.set(hip,0,side,"ZXY")
  part.bottom.rotation.x=knee
  part.boot.rotation.set(toe-hip-knee,0,-side,"XYZ")
}
