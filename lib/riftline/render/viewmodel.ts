import * as T from "three"
import type { Arena } from "../battle/maps"
import type { Fighter } from "../battle/types"
import { guardPose } from "../battle/melee"
import { blade, secondary, weapons } from "../catalog"
import { boltKnob, gunModel, muzzle } from "./guns"
import { casings } from "./casings"
import { heldBlade } from "./blade"
import { grippingHand } from "./hands"
import { cycleAction, handling } from "./handling"
import { reloadPose } from "./reload"
import { Palette } from "./kit"
import { operators, type Operator } from "./operators"
import { weaponLight } from "./weaponLight"

const boltGrip=new T.Vector3(.014,-.111,.039)

function viewGun(palette: Palette, index: number, flare: T.Texture, skin:number) {
  const { root, magazine, action, pulse } = gunModel(palette,index,skin)
  const flash = new T.Sprite(new T.SpriteMaterial({map:flare,blending:T.AdditiveBlending,depthWrite:false}))
  if (index===3) flash.material.color.setHex(0x71e7ff)
  flash.position.z = -muzzle[index]-.08
  root.add(flash)
  return { root, magazine, action, flash, pulse }
}

export function firstPerson(env: T.Texture, flare: T.Texture, skin:number, map:Arena, sun:T.DirectionalLight, quality:number, initial:Operator=operators[0],mode=0) {
  const scene = new T.Scene(), camera = new T.PerspectiveCamera(59,1,.025,4)
  const palette = new Palette()
  scene.environment = env
  const fire = new T.PointLight(0xff7425,0,1.65)
  scene.add(fire)
  const knifeOnly=mode===2
  const knife=heldBlade(palette,initial,mode!==1), brass=casings(scene,palette)
  scene.add(knife.root)
  const guns = weapons.slice(0,knifeOnly?1:blade).map((_,i)=>viewGun(palette,i,flare,i<secondary?skin:0))
  for (const g of guns) scene.add(g.root)
  const support=grippingHand(palette,true,initial), trigger=grippingHand(palette,false,initial)
  let wearer=initial.id
  guns[0].root.add(support.hand,trigger.hand)
  const light=weaponLight(scene,map,sun,quality)
  let kick = 0, returnKick=0, ads = 0, switchTime = 0, sway = 0, sprint = 0
  let ejection=0, manual=-1, elapsed=0
  let motion:ReturnType<typeof handling>|undefined
  function fireGun(id: number) {
    if (!guns[id]) return
    kick = Math.min(.125,kick+weapons[id].kick*1.26)
    if (id===3 || id===4) {
      elapsed=0
      manual=id
      ejection=id===3 ? .39 : .245
    } else brass.eject(guns[id].root,id)
  }
  function lower(seconds: number) { switchTime = seconds }
  function draw(renderer: T.WebGLRenderer, p: Fighter, dt: number, time: number, view:T.PerspectiveCamera, inspecting:boolean,look:Operator=initial) {
    if (look.id!==wearer) {
      support.dress(look)
      trigger.dress(look)
      knife.dress(look)
      wearer=look.id
    }
    const aspect=view.aspect
    const id=knifeOnly || p.gun===blade ? 0 : p.gun
    const gun = guns[id]
    if (support.hand.parent!==gun.root) gun.root.add(support.hand,trigger.hand)
    knife.root.visible=p.gun===blade
    for(const g of guns) g.root.visible = g===gun && !knife.root.visible
    const w = weapons[p.gun]
    const pistol = p.slot === 1
    const target = p.aim && !p.reload && switchTime<=0 ? 1 : 0
    ads += (target-ads)*(1-Math.exp(-dt*28))
    if (Math.abs(target-ads)<.002) ads=target
    gun.pulse?.(time,p.heat,p.flash,p.streak,ads)
    sprint += ((p.sprint?1:0)-sprint)*(1-Math.exp(-dt*13))
    switchTime = Math.max(0,switchTime-dt)
    sway += (Math.min(1,p.speed/5)-sway)*(1-Math.exp(-dt*11))
    const gunMove = Math.sin(Math.min(1,switchTime/.5)*Math.PI)
    const bob = sway*(1-ads)
    if (knife.root.visible) knife.pose(time,dt,sway,sprint,gunMove,guardPose(p),p)
    const reload = p.reload ? 1-p.reload/w.reload : 0
    const sniper=p.gun===3
    if (p.gun!==manual) manual=-1
    elapsed+=dt
    const empty=p.clips[p.slot]===0 && reload<.79
    const cycle=cycleAction(id,manual===p.gun?elapsed:0,p.flash,empty)
    gun.action.rotation.z=cycle.rotation
    gun.action.position.z=cycle.z
    if (ejection>0) {
      ejection-=dt
      if (ejection<=0 && p.gun===manual) brass.eject(gun.root,p.gun)
    }
    const change=reloadPose(id,reload,gun.action.position.z)
    const tilt = change.tilt+cycle.travel*(sniper?-.64:.12)*(1-ads)
    motion=handling(motion,p,dt,inspecting)
    const {phase:stride,turn,rise,landing,inspect}=motion
    const y = (pistol ? -.047 : -.115)*ads - (pistol ? .16 : .201)*(1-ads)
    gun.root.position.set((pistol?.138:.208)*(1-ads)+Math.sin(stride)*.015*bob-.048*tilt,
      y + Math.cos(stride*2)*.009*bob + Math.sin(time*2.7)*.0015*(1-ads) - gunMove*.3 + tilt*.061 - sprint*.082*(1-ads)+change.push,
      (pistol?-.414:-.409)+kick*.87-tilt*.063+sprint*.065)
    gun.root.rotation.set((.058+kick*1.9)*(1-ads)+tilt*.295-.32*gunMove,(.161+sprint*.52)*(1-ads)+.19*tilt,(-.055+sprint*.17+kick*.51)*(1-ads)-tilt*.76+Math.sin(stride)*bob*.025,"YXZ")
    const position=gun.root.position, rotation=gun.root.rotation
    position.x-=turn*(1-ads)
    position.y-=(rise+landing*.036+p.vy*.0024)*(1-ads)
    rotation.z+=turn*(1-ads)*1.75
    rotation.x-=landing*.073*(1-ads)
    if (inspect>.001) {
      const side=pistol?.028:(muzzle[p.gun]-.33)*.29
      const depth=(pistol?.492:.666+Math.max(0,muzzle[p.gun]-.61)*.46)*Math.max(1,1.57/aspect)
      position.x+=(side-position.x)*inspect
      position.y+=(-.029-position.y)*inspect
      position.z-=(depth+position.z)*inspect
      rotation.x+=(.153+Math.sin(time*2)*.052-rotation.x)*inspect
      rotation.y+=(1.23+Math.sin(time*1.7)*.19-rotation.y)*inspect
      rotation.z+=(-.28+Math.sin(time*2.22)*.27-rotation.z)*inspect
    }
    gun.magazine.position.set(change.magX,change.magY,change.magZ)
    gun.magazine.rotation.x=change.pitch
    support.hand.position.set(change.handX,change.handY,change.handZ)
    support.hand.rotation.x=change.handPitch
    trigger.hand.position.set(...boltKnob).applyQuaternion(gun.action.quaternion)
      .add(gun.action.position).sub(boltGrip).multiplyScalar(cycle.reach)
    support.align(gun.root)
    trigger.align(gun.root)
    gun.flash.visible = !knife.root.visible && p.flash > .009
    if (gun.flash.visible) gun.flash.scale.setScalar((.27+Math.random()*.23)*(1-ads*.46))
    fire.position.copy(gun.flash.position).applyQuaternion(gun.root.quaternion).add(gun.root.position)
    if (gun.flash.visible) fire.color.setHex(sniper?0x65dcff:0xff7425)
    fire.intensity = gun.flash.visible ? .91 : 0
    brass.update(dt)
    const damping=Math.exp(-dt*15), c=Math.cos(dt*19), s=Math.sin(dt*19)
    const nextKick=(kick*c-returnKick*s)*damping
    returnKick=(kick*s+returnKick*c)*damping
    kick=nextKick
    if (!p.hp || (p.gun===3 && p.aim)) return false
    // A portrait view otherwise crops the axe and spade heads off screen.
    camera.position.z = knife.root.visible ? T.MathUtils.clamp(.56/aspect-.608,0,.67) : 0
    camera.aspect = aspect
    camera.fov = Math.max(59,76-aspect*16) - ads*7
    camera.updateProjectionMatrix()
    light.update(renderer,view.quaternion,p,dt)
    renderer.clearDepth()
    renderer.render(scene,camera)
    return inspect>.12
  }
  function reset() {
    motion=undefined
    knife.reset()
    light.reset()
    brass.clear()
    manual=-1
    ejection=kick=returnKick=ads=sway=sprint=switchTime=0
  }
  return { draw, scene, ready:palette.ready(), fireGun, lower, strike:knife.strike, reset,dispose:light.dispose }
}
