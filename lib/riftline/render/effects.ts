import * as T from "three"
import type { Event, Fighter } from "../battle/types"
import { origin } from "../battle/geometry"
import type { Arena } from "../battle/maps"
import { dust } from "./dust"
import { contact, impacts } from "./impact"
import { muzzle } from "./guns"
import { particles } from "./particles"
import { impactMaterial, sparkVelocity } from "./ricochet"
import { bitmap } from "./kit"

const ember={muzzle:0xff9832,trace:0xff4919,core:0xffdd58,spark:0xff421d}
const frost={muzzle:0x85eaff,trace:0x36bcff,core:0xcfffff,spark:0x6ce3ff}

export function flareTexture() {
  return bitmap(128,128,c => {
    const g = c.createRadialGradient(64,64,0,64,64,64)
    g.addColorStop(0,"#ffffff")
    g.addColorStop(.13,"#fffccb")
    g.addColorStop(.4,"#ff891dbf")
    g.addColorStop(1,"#ff532000")
    c.fillStyle=g
    c.fillRect(0,0,128,128)
    c.translate(64,64)
    c.fillStyle = "#ffffdfdc"
    for(let i=0;i<9;i++) {
      c.rotate(.7)
      c.beginPath()
      c.moveTo(-5,0)
      c.lineTo(0,21+Math.random()*30)
      c.lineTo(5,0)
      c.fill()
    }
  })
}

export function effects(scene: T.Scene, texture: T.Texture, map:Arena) {
  const marks=impacts(scene,map), debris=dust(scene)
  const glow=particles(scene,texture,208,true)
  const light=new T.PointLight(0xff8130,0,9)
  const point=new T.Vector3(), start=new T.Vector3(), ray=new T.Vector3(), speed=new T.Vector3()
  scene.add(light)
  function blast() {
    light.position.copy(point)
    light.intensity=82
    glow.emit("flare",point,undefined,.21,2.36,0xffd374,.92)
    for (let i=0;i<27;i++) {
      const angle=(i+Math.random())*Math.PI*2/27
      const horizontal=3+Math.random()*8
      speed.set(Math.cos(angle)*horizontal,1+Math.random()*7,Math.sin(angle)*horizontal)
      if(i%5===0) glow.emit("flare",point,speed,.17,.82,0xff6831,.59)
      glow.emit("spark",point,speed,.28+.33*Math.random(),.018+Math.random()*.012,0xff832d,.96)
    }
    debris.scatter(point,true)
  }
  function strike(aura:typeof ember|undefined) {
    const face=contact(map,point)
    if (!face) return
    marks.mark(point,face)
    const surface=impactMaterial(map,face.solid)
    const metal=surface==="metal"
    point.addScaledVector(face,face.offset+.012)
    if (metal || aura) {
      glow.emit("flare",point,undefined,.085,aura?.21:.136,aura?.trace??0xffcd7c,.74)
      const count=(metal?6:1)+(aura?3:0)
      for(let i=0;i<count;i++) {
        const velocity=sparkVelocity(face,ray,(metal?2.1:1.3)+Math.random()*3.8,
          (i+Math.random())*Math.PI*2/count,.28+Math.random()*1.32)
        const special=aura && i%2===0
        glow.emit("spark",point,velocity,.105+Math.random()*.183,special?.018:.012,special?aura.spark:0xffb441,.9)
      }
    }
    debris.scatter(point,false,surface,face)
  }
  function emit(e: Event, p: Fighter, local: boolean, gun?:T.Object3D) {
    if (e.type==="parry" && e.pos) {
      const reach=.65*Math.cos(p.pitch)
      point.copy(origin(p))
      point.x+=Math.sin(p.yaw)*reach
      point.z-=Math.cos(p.yaw)*reach
      point.y+=.65*Math.sin(p.pitch)-.12
      glow.emit("flare",point,undefined,.085,.17,0xc6faff,.88)
      for(let i=0;i<11;i++) {
        speed.set(Math.random()*6-3,.45+Math.random()*3,Math.random()*6-3)
        glow.emit("spark",point,speed,.11+.13*Math.random(),.013,i%2?0xa4f6ff:0xffce82,.94)
      }
      return
    }
    if (!e.pos || (e.type!=="blast" && e.type!=="shot")) return
    point.copy(e.pos)
    if (e.type==="blast") return blast()
    const id=e.weapon??p.gun, aura=id===1?ember:id===3?frost:undefined
    const length=muzzle[id]??.62
    const eye=origin(p)
    if(gun && !local) gun.localToWorld(start.set(0,0,-length-.035))
    else {
      const reach=.4+length, lateral=local && p.aim?.01:.108
      const horizontal=Math.cos(p.pitch)*reach
      start.set(eye.x+Math.sin(p.yaw)*horizontal+Math.cos(p.yaw)*lateral,
        eye.y-.21+Math.sin(p.pitch)*reach,
        eye.z-Math.cos(p.yaw)*horizontal+Math.sin(p.yaw)*lateral)
    }
    const distance=point.distanceTo(eye)
    if (distance>start.distanceTo(eye)+.1) {
      ray.subVectors(point,start)
      if(!local) {
        const size=id===5?.225:id===3 || id===4?.381:.285
        glow.emit("flare",start,undefined,.062,size,aura?.muzzle??0xffd582,.84)
        speed.copy(ray).setLength(7)
        glow.emit("flare",start,speed,.053,size*.56,aura?.core??0xffbb6a,.63)
      }
      glow.emit("trace",start,ray,aura?.067:.052,aura?.024:.015,
        aura?.trace??0xffce82,local?.38:.76)
      if(aura) glow.emit("trace",start,ray,.041,.009,aura.core,local?.28:.66)
    }
    if (e.target===undefined) {
      ray.subVectors(point,eye).normalize()
      strike(aura)
    } else if (aura && !local) glow.emit("flare",point,undefined,.071,.129,aura.spark,.56)
  }
  function update(dt:number) {
    glow.update(dt)
    debris.update(dt)
    light.intensity*=Math.exp(-dt*15)
  }
  function clear() {
    marks.clear()
    debris.clear()
    glow.clear()
    light.intensity=0
  }
  function dispose() {
    marks.dispose()
    debris.dispose()
    glow.dispose()
    light.removeFromParent()
  }
  return { emit, update, clear, dispose }
}
