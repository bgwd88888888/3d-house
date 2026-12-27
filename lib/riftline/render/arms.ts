import * as T from "three"
import type { Fighter } from "../battle/types"
import { weapons } from "../catalog"
import { Kit, type Palette } from "./kit"

const down=new T.Vector3(0,-1,0)
const dark=0x181d26

// Two fixed bone lengths with the elbow biased downwards and away from the chest.
export function elbowPoint(shoulder:T.Vector3,hand:T.Vector3,side:number) {
  const upper=.342,lower=.362
  const axis=hand.clone().sub(shoulder)
  const reach=Math.max(lower-upper+.001,Math.min(upper+lower-.001,axis.length()))
  if(axis.lengthSq()<1e-8) axis.z=-1
  axis.normalize()
  const along=(upper*upper-lower*lower+reach*reach)/(2*reach)
  const offset=Math.sqrt(Math.max(0,upper*upper-along*along))
  const bend=new T.Vector3(side*.54,-1,.39)
  bend.addScaledVector(axis,-bend.dot(axis)).normalize()
  return shoulder.clone().addScaledVector(axis,along).addScaledVector(bend,offset)
}

export function arm(palette:Palette,suit:number,color:number,side:number,body:T.Group) {
  const k=new Kit(palette)
  k.tube(0,-.5,0,.102,1,suit,"uniform",undefined,.082)
  k.tube(0,-.91,0,.09,.13,dark,"uniform")
  const upper=k.finish(body,false)
  k.tube(0,-.5,0,.093,1,suit,"uniform",undefined,.061)
  k.oval(0,0,0,.188,.51,.186,dark,"uniform")
  k.tube(0,-.72,0,.082,.16,dark,"uniform")
  k.tube(0,-.68,0,.083,.029,color,"uniform")
  const forearm=k.finish(body,false)
  k.box(0,-.011,0,.115,.138,.122,dark,"matte",.032)
  for (let i=0;i<4;i++) k.box(-side*.035,.027-i*.025,-.034,.107,.022,.066,0x343b43,"matte",.008)
  const glove=k.finish(body,false)
  return {upper,forearm,glove,side}
}

type Arm=ReturnType<typeof arm>

export function copyArm(arm:Arm,body:T.Group) {
  const copy=(part:T.Group)=>body.children[part.parent!.children.indexOf(part)] as T.Group
  return {upper:copy(arm.upper),forearm:copy(arm.forearm),glove:copy(arm.glove),side:arm.side}
}

function bone(part:T.Group,a:T.Vector3,b:T.Vector3) {
  const direction=b.clone().sub(a)
  part.position.copy(a)
  part.scale.y=direction.length()
  part.quaternion.setFromUnitVectors(down,direction.normalize())
}

function reach(arm:Arm,hand:T.Vector3,orientation:T.Quaternion) {
  const base=new T.Vector3(arm.side*.257,.355,-.04)
  const elbow=elbowPoint(base,hand,arm.side)
  bone(arm.upper,base,elbow)
  bone(arm.forearm,elbow,hand)
  arm.glove.position.copy(hand)
  arm.glove.quaternion.copy(orientation)
}

export function poseArms(left:Arm,right:Arm,gun:T.Group,p:Fighter,fall:number) {
  const blade=p.slot===2, pistol=p.slot===1
  const reload=p.reload ? Math.sin(Math.PI*p.reload/weapons[p.gun].reload) : 0
  const swing=blade ? Math.sin(Math.min(1,p.flash/.36)*Math.PI) : 0
  const kick=blade ? 0 : p.flash*1.4
  gun.position.set(.103-swing*.19,.415+reload*.024-swing*.077-fall*.12,(blade?-.495:-.34)-swing*.218+kick*.47)
  gun.rotation.set(p.pitch*.55+kick-(p.sprint?.34:0)+reload*.41-fall*.64,
    .1+swing*1.06+(p.sprint?.46:0),reload*.81-(blade?.4:0)-fall*.71,"YXZ")
  const transform=(x:number,y:number,z:number)=>new T.Vector3(x,y,z).applyQuaternion(gun.quaternion).add(gun.position)
  const grip=blade ? transform(.035,-.108,.069) : transform(.018,-.095,.046)
  const support=blade ? new T.Vector3(-.29,.295-fall*.24,-.377+swing*.19) :
    transform(-.048-reload*.052,-.063-reload*.185,pistol?.039:-.213+reload*.145)
  reach(left,support,gun.quaternion)
  reach(right,grip,gun.quaternion)
}
