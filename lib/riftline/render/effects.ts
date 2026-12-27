import * as T from "three"
import type { Event, Fighter, Point } from "../battle/types"
import { origin } from "../battle/geometry"
import type { Arena } from "../battle/maps"
import { dust } from "./dust"
import { impacts } from "./impact"
import { bitmap } from "./kit"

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
  const boltGeo = new T.BoxGeometry(.012,.012,1)
  const tracer = new T.MeshBasicMaterial({color:0xffcf83})
  const casing = new T.MeshBasicMaterial({color:0xf5a74b})
  const pointGeo = new T.SphereGeometry(.04,5,4)
  const flash = new T.SpriteMaterial({map:texture,blending:T.AdditiveBlending,depthWrite:false})
  const light = new T.PointLight(0xff7325,0,10)
  scene.add(light)
  const particles: { obj: T.Object3D; life: number; v?: T.Vector3 }[] = []
  function show(obj: T.Object3D, pos: Point, life: number, v?: T.Vector3) {
    scene.add(obj)
    obj.position.copy(pos)
    particles.push({obj,life,v})
  }
  function burst(pos: Point, scale: number) {
    const s = new T.Sprite(flash)
    s.scale.setScalar(scale)
    show(s,pos,scale>.8?.24:.059)
  }
  function emit(e: Event, p: Fighter, local: boolean) {
    if (!e.pos || (e.type!=="blast" && e.type!=="shot")) return
    const blast = e.type==="blast"
    const point = new T.Vector3().copy(e.pos)
    if (blast) {
      burst(point,5.4)
      light.position.copy(point)
      light.intensity = 215
    } else {
      const a = origin(p)
      const start = new T.Vector3(a.x,a.y-.22,a.z)
      start.x += Math.sin(p.yaw)*.86 + Math.cos(p.yaw)*.13
      start.z -= Math.cos(p.yaw)*.86 - Math.sin(p.yaw)*.13
      if (!local) burst(start,.74)
      const bolt = new T.Mesh(boltGeo,tracer)
      const len = start.distanceTo(point)
      bolt.scale.z = Math.min(len,len*.63+1)
      show(bolt,start.lerp(point,.62),.042)
      bolt.lookAt(point)
      if (e.target === undefined) {
        if (!marks.mark(point)) return
        burst(point,.21)
      }
    }
    if (!blast && e.target!==undefined) return
    debris.scatter(point,blast)
    for(let j=0;j<(blast ? 37 : 4);j++) {
      const spark = new T.Mesh(pointGeo,casing)
      spark.scale.setScalar(blast ? 1.3 : .42)
      const vel = new T.Vector3(Math.random()-.5,Math.random(),Math.random()-.5).multiplyScalar(blast ? 12 : 3.4)
      show(spark,point,blast?.61:.16,vel)
    }
  }
  function update(dt: number) {
    debris.update(dt)
    light.intensity *= Math.exp(-13*dt)
    for (let j=particles.length-1;j>=0;j--) {
      const part = particles[j]
      part.life -= dt
      if (part.life<=0) {
        part.obj.removeFromParent()
        particles.splice(j,1)
      } else if (part.v) {
        part.v.y -= dt*15
        part.obj.position.addScaledVector(part.v,dt)
      }
    }
  }
  function clear() {
    marks.clear()
    debris.clear()
    particles.forEach(p=>p.obj.removeFromParent())
    particles.length=0
    light.intensity=0
  }
  function dispose() {
    marks.dispose()
    for (const resource of [boltGeo,tracer,casing,pointGeo,flash]) resource.dispose()
  }
  return { emit, update, clear, dispose }
}
