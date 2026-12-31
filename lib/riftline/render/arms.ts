import * as T from "three"
import type { Fighter } from "../battle/types"
import { weapons } from "../catalog"
import { fieldGlove, lowerSleeve, upperSleeve } from "./armwear"
import type { Gait } from "./gait"
import { cycleAction } from "./handling"
import { half, Kit, type Palette } from "./kit"
import { knifeStage, knifeStance } from "./knifeStance"
import { handleCenter } from "./knifeSteel"
import type { Operator } from "./operators"
import { reloadPose } from "./reload"

const down=new T.Vector3(0,-1,0)
const upperLength=.342, lowerLength=.362
const maxReach=upperLength+lowerLength-.001
const knifePalm=new T.Vector3(.035,.004,.027)
const heldPalm=new T.Vector3(...handleCenter).add(knifePalm)

// Two fixed bone lengths. The right elbow stays outside the carrier when
// pulling the stock in, while the left elbow tucks under the fore-end.
export function elbowPoint(shoulder:T.Vector3,hand:T.Vector3,side:number,flare=0) {
  const upper=upperLength,lower=lowerLength
  const axis=hand.clone().sub(shoulder)
  const reach=Math.max(lower-upper+.001,Math.min(maxReach,axis.length()))
  if(axis.lengthSq()<1e-8) axis.z=-1
  axis.normalize()
  const along=(upper*upper-lower*lower+reach*reach)/(2*reach)
  const offset=Math.sqrt(Math.max(0,upper*upper-along*along))
  const bend=new T.Vector3((side<0 ? -.245 : .361)+side*flare,-1,.32)
  bend.addScaledVector(axis,-bend.dot(axis))
  if (bend.lengthSq()<1e-8) bend.set(1,0,0).cross(axis)
  return shoulder.clone().addScaledVector(axis,along).addScaledVector(bend.normalize(),offset)
}

export function arm(palette:Palette,look:Operator,side:number,body:T.Group) {
  const k=new Kit(palette)
  upperSleeve(k,look,side)
  const upper=k.finish(body,false)
  lowerSleeve(k,look,side)
  const forearm=k.finish(body,false)
  fieldGlove(k,look,side)
  const glove=k.finish(body,false)
  const width=look.female ? .84 : 1
  for(const part of [upper,forearm]) part.scale.set(width,1,width)
  if (look.female) glove.scale.setScalar(.934)
  const shoulder=look.female ? .161 : .186
  return {upper,forearm,glove,side,shoulder}
}

type Arm=ReturnType<typeof arm>

export function copyArm(arm:Arm,body:T.Group) {
  const copy=(part:T.Group)=>body.children[part.parent!.children.indexOf(part)] as T.Group
  return {...arm,upper:copy(arm.upper),forearm:copy(arm.forearm),glove:copy(arm.glove)}
}

function bone(part:T.Group,a:T.Vector3,b:T.Vector3) {
  const direction=b.clone().sub(a)
  part.position.copy(a)
  part.quaternion.setFromUnitVectors(down,direction.normalize())
}

function reach(arm:Arm,grasp:T.Vector3,orientation:T.Quaternion,blade:boolean,rail?:T.Vector3,flare=0) {
  const {glove,side}=arm
  glove.quaternion.copy(orientation)
  // The rig ends at the palm. Offset the geometry back to the grip axis so
  // the fingers stay wrapped around it when the knife changes the grasp.
  const pivot=side<0 ? new T.Vector3(-.038,-.008,.021) :
    blade ? knifePalm : new T.Vector3(.025,-.002,.007)
  for (const part of glove.children) part.position.copy(pivot).multiplyScalar(-1/glove.scale.x)
  const hand=glove.position.copy(pivot).applyQuaternion(orientation).add(grasp)
  const base=new T.Vector3(side*arm.shoulder,.412,-.01)
  let distance=base.distanceTo(hand)
  if (rail && distance>maxReach) {
    // On a steep shot, slide the support palm back along the fore-end before
    // protracting the shoulder. Use the near intersection with its reach sphere.
    const along=base.clone().sub(hand).dot(rail)
    const slide=Math.min(.075,Math.max(0,along-Math.sqrt(Math.max(0,along*along+maxReach*maxReach-distance*distance))))
    hand.addScaledVector(rail,slide)
    distance=base.distanceTo(hand)
  }
  if (distance>maxReach) {
    if(blade) hand.lerp(base,1-maxReach/distance)
    else base.lerp(hand,1-maxReach/distance)
  }
  const elbow=elbowPoint(base,hand,side,flare)
  bone(arm.upper,base,elbow)
  bone(arm.forearm,elbow,hand)
}

const foregrip=[-.21,-.227,-.191,-.227,-.265]
export function poseArms(left:Arm,right:Arm,gun:T.Group,p:Fighter,fall:number,step:Gait,lowReady=false,
  knife=p.slot===2 ? knifeStage(p) : undefined) {
  const {aim,amount,phase}=step
  const local=gun.parent!.quaternion.clone().invert()
  if(knife) {
    const {grip,support,rotation,brace}=knifeStance(p,step,knife,fall)
    gun.quaternion.copy(local).multiply(rotation)
    const flare=.33+knife.wind*(knife.heavy?1.14:.67)+knife.through*.47
    reach(right,grip.applyQuaternion(local),gun.quaternion,true,undefined,flare)
    // Build the transform from the solved palm so a stretched arm never loses
    // the handle, even at the steepest downward stab.
    gun.position.copy(right.glove.position).sub(heldPalm.clone().applyQuaternion(gun.quaternion))
    reach(left,support.applyQuaternion(local),brace.premultiply(local),true,undefined,.28)
    return
  }
  const pistol=p.slot===1
  const w=weapons[p.gun]
  const progress=p.reload ? 1-p.reload/w.reload : 0
  const reload=Math.sin(Math.PI*progress)
  const sprint=step.sprint*(1-reload)
  const kick=p.flash*(.51+w.kick*9)
  const pitch=lowReady ? -.815 : (p.pitch*(.9-sprint*.62-reload*.59)+kick-sprint*.43+reload*.27)*(1-fall)-fall*.76
  const yaw=lowReady ? .66 : .009-aim*.005+sprint*.72+fall*1.42
  const sway=Math.sin(phase)*amount*(1-aim*.77)
  gun.rotation.set(pitch,yaw,-reload*.61-fall*.72+sway*.032-sprint*.23,"YXZ")
  gun.quaternion.premultiply(local)
  const offset=(x:number,y:number,z:number)=>new T.Vector3(x,y,z).applyQuaternion(gun.quaternion)
  const transform=(x:number,y:number,z:number)=>offset(x,y,z).add(gun.position)
  if (pistol) {
    const length=.395-kick*.31
    gun.position.set(.103-aim*.067-sprint*.078+sway*.01+.081*fall,
      .417+aim*.148+reload*.031+Math.sin(pitch)*length,
      -.162-Math.cos(pitch)*length+sprint*.086).applyQuaternion(local)
  } else {
    // Work back from the rubber butt pad. The receiver now rotates with the
    // stock at the shoulder even when the torso leans or twists into a stride.
    gun.position.set(right.shoulder*.68-aim*.016+sprint*.063+fall*.084,
      .416+aim*.04-reload*.049-sprint*.075+sway*.006-fall*.31,
      -.09+kick*.23-reload*.055-sprint*.057-Math.abs(p.pitch)*.024)
    gun.position.sub(offset(0,-.057,.315))
  }
  const grip=transform(0,-.091,.046)
  const action=cycleAction(p.gun,w.delay-p.cooldown,p.flash,false)
  if(p.gun===3 && action.reach) grip.lerp(transform(.081,.018+.055*action.rotation,.055+.09*action.travel),action.reach)
  reach(right,grip,gun.quaternion,false)
  const support=pistol ? transform(-.018,-.108,.024) :
    transform(0,-.017,foregrip[p.gun]+(p.gun===4?action.z:0))
  const rotation=gun.quaternion.clone()
  const mag=progress ? reloadPose(p.gun,progress,0) : undefined
  const take=mag ? Math.min(1,mag.tilt) : 0
  if (mag) {
    const y=Math.max(-.408,mag.handY+(pistol ? -.006 : .029))
    support.lerp(transform(mag.handX,y,mag.handZ),take)
  }
  rotation.multiply(new T.Quaternion().setFromEuler(new T.Euler(
    pistol ? -.18 : -half*(1-take),0,pistol ? .22 : .38*(1-take),"ZXY")))
  if (fall) support.lerp(new T.Vector3(-.538,-.116,.124),fall)
  reach(left,support,rotation,false,pistol ? undefined : offset(0,0,1))
}
