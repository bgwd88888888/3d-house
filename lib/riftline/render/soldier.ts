import * as T from "three"
import { type Fighter } from "../battle/types"
import { arm, poseArms } from "./arms"
import { carrier } from "./carrier"
import { stride, type Gait } from "./gait"
import { headgear } from "./headgear"
import { knifeStage } from "./knifeStance"
import { face } from "./face"
import type { Operator } from "./operators"
import { leg, poseLeg } from "./legs"
import { bitmap, half, Kit, type Palette, pi } from "./kit"

export function soldier(palette: Palette, look: Operator) {
  const root = new T.Group(), k = new Kit(palette)
  carrier(k,look)
  const body = k.finish(root,false)
  body.position.y = .956
  face(k,look)
  headgear(k,look)
  const head = k.finish(root,false)
  head.position.set(0,1.614,-.045)
  const gun = new T.Group()
  gun.position.set(.103,.415,-.34)
  gun.rotation.y = .1
  body.add(gun)
  const support=arm(palette,look,-1,body), grip=arm(palette,look,1,body)
  const left = leg(palette,look,-1,root), right = leg(palette,look,1,root)
  const shadow = new T.Mesh(new T.PlaneGeometry(1.66,1.36),palette.material("shadow",()=>new T.MeshBasicMaterial({
    map:bitmap(128,128,c=>{
      const g = c.createRadialGradient(64,64,4,64,64,64)
      g.addColorStop(0,"#070816ae")
      g.addColorStop(.48,"#08091170")
      g.addColorStop(1,"#090a1200")
      c.fillStyle = g
      c.fillRect(0,0,128,128)
    }),transparent:true,depthWrite:false
  })))
  shadow.rotation.x = -half
  shadow.position.y = .015
  root.add(shadow)
  return { root, body, head, gun, left, right, shadow, support, grip }
}

const collar=new T.Vector3(), nape=new T.Vector3()

export function pose(model: ReturnType<typeof soldier> & {step:Gait;knifeOnly?:boolean}, p: Fighter, dt: number, lowReady=false) {
  const { root, body, head, left, right, shadow, gun } = model
  const elapsed=p.hp ? 0 : Math.min(1,(2.6-p.dead)*1.85)
  const fall=elapsed*elapsed*(3-2*elapsed)
  const side=p.id%2 ? 1 : -1
  const hurt = p.hp && p.hp<100 ? Math.max(0,1-p.lastHit*5)**2 : 0
  root.position.set(p.x,p.y,p.z)
  root.rotation.set(fall*half,-p.yaw,side*fall*.084*pi,"YXZ")
  const step = model.step = stride(model.step,p,dt)
  const {crouch,sprint,aim,amount,phase}=step
  const breath=Math.sin(step.clock*2.24+p.id*1.7)*(1-amount)*(1-aim*.78)*.006
  const bob=amount*Math.sin(phase)**2
  const knife=p.slot===2 ? knifeStage(p) : undefined
  const dip=Math.sin(fall*pi)*.16+step.landing+(knife?.sink??0)*(1-fall)*(1-crouch*.66)
  const hip=.9-crouch*.395-(amount*(.073+sprint*.021)+bob*.043)*(1-crouch*.8)-dip
  poseLeg(left,step,p,hip,fall)
  poseLeg(right,step,p,hip,fall)
  const turn=amount*Math.cos(phase)*(.08+sprint*.08)
  const lean=amount*(Math.sin(phase)*.036-step.dx*.064)
  const pitch=p.pitch*.136-.066-sprint*.14-crouch*.089
  const spine=knife ? T.MathUtils.clamp(pitch+knife.lean,-.235,.19) : pitch
  body.position.y=.956-crouch*.493-bob*.032-dip+breath
  body.rotation.set(spine*(1-fall)-Math.sin(fall*pi)*.41+hurt*.13,
    -.115+turn+(knife?.turn??0)*(1-fall),lean+hurt*side*.076,"YXZ")
  // Lean the torso into a run but keep the face centered on the shootable head.
  head.position.set(-lean*.36+aim*.027,1.614-crouch*.516-bob*.029-dip+breath-aim*.022,
    (-.044-sprint*.051-crouch*.034+p.pitch*.047)*(1-fall)+.094*fall)
  head.rotation.set((p.pitch*.55-sprint*.07-hurt*.16)*(1-fall)-.095*fall,
    turn*.21+side*fall*.34,lean*.36-aim*.135+hurt*.061,"YXZ")
  // Rotate around the base of the neck. Keep the eye close to the hit volume
  // while the head follows both the spine and the player's viewing angle.
  collar.set(0,.592,0).applyQuaternion(body.quaternion).add(body.position)
  nape.set(0,-.056,.008).applyQuaternion(head.quaternion)
  collar.sub(nape)
  head.position.z=collar.z
  head.position.x=(head.position.x+collar.x)*.5
  head.position.y+=(collar.y-head.position.y)*.4
  // In regular matches all melee models follow the firearms at the blade slot.
  const equipped=(model.knifeOnly ? 0 : p.gun)+(p.slot===2 ? p.melee??0 : 0)
  if (!lowReady) gun.children.forEach((obj,i)=>{ obj.visible = i===equipped })
  poseArms(model.support,model.grip,gun,p,fall,step,lowReady,knife)
  shadow.visible = p.grounded && !!p.hp
  root.visible = fall < 1 || p.dead > 1.49
  if (fall) root.position.y += fall*.264
}
