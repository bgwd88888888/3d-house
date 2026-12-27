import * as T from "three"
import type { Point } from "../battle/types"
import { bitmap, seeded } from "./kit"

export function dust(scene:T.Scene) {
  const map=bitmap(128,128,c=>{
    const random=seeded(258)
    for (let i=0;i<46;i++) {
      const a=random()*6.28, d=random()*41
      const x=64+Math.cos(a)*d, y=64+Math.sin(a)*d
      const g=c.createRadialGradient(x,y,0,x,y,17+random()*14)
      g.addColorStop(0,"#ffffff5d")
      g.addColorStop(1,"#ffffff00")
      c.fillStyle=g
      c.fillRect(0,0,128,128)
    }
  })
  const cloud=Array.from({length:22},()=>{
    const sprite=new T.Sprite(new T.SpriteMaterial({map,transparent:true,depthWrite:false}))
    sprite.visible=false
    scene.add(sprite)
    return {sprite,speed:new T.Vector3(),age:0,life:0,size:0,opacity:0}
  })
  let next=0
  function scatter(pos:Point,blast:boolean) {
    for (let i=0;i<(blast?9:1);i++) {
      const part=cloud[next++%cloud.length], s=part.sprite
      part.age=0
      part.life=blast ? .81+Math.random()*.54 : .28
      part.size=blast ? 2.1+Math.random()*1.7 : .31+Math.random()*.21
      part.opacity=blast ? .46 : .29
      part.speed.set(Math.random()-.5,.26+Math.random()*.5,Math.random()-.5).multiplyScalar(blast ? 3.2 : .81)
      s.position.copy(pos)
      s.scale.setScalar(part.size*.41)
      s.material.rotation=Math.random()*6.28
      s.material.opacity=part.opacity
      s.material.color.setHex(blast ? 0x514b4a : 0xcfc5ae)
      s.visible=true
    }
  }
  function update(dt:number) {
    for (const p of cloud) {
      const s=p.sprite
      if (!s.visible) continue
      p.age+=dt
      const t=p.age/p.life
      if (t>=1) {s.visible=false;continue}
      s.position.addScaledVector(p.speed,dt*(1-t*.61))
      s.material.opacity=p.opacity*(1-t)
      s.material.rotation+=dt*.47
      s.scale.setScalar(p.size*(.41+Math.sqrt(t)))
    }
  }
  return { scatter,update,clear:()=>cloud.forEach(p=>{p.sprite.visible=false}) }
}
