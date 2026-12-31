import * as T from "three"
import type { Point } from "../battle/types"
import { particleBatch } from "./particleBatch"

type Shape="cloud"|"flare"|"spark"|"trace"

// Analytic drag and gravity keep short streaks consistent at 30 and 144 Hz.
export function sparkPosition(to:T.Vector3,start:Point,velocity:Point,seconds:number) {
  const drag=2.3, distance=-Math.expm1(-seconds*drag)/drag
  to.set(start.x+velocity.x*distance,
    start.y+velocity.y*distance-9.81*(seconds-distance)/drag,
    start.z+velocity.z*distance)
  return to
}

export function particles(scene:T.Scene,map:T.Texture,capacity:number,additive:boolean) {
  const batch=particleBatch(scene,map,capacity,additive)
  const pool=Array.from({length:capacity},()=>({
    start:new T.Vector3(),velocity:new T.Vector3(),color:new T.Color(),shape:"flare" as Shape,
    age:0,life:0,size:0,opacity:0,angle:0
  }))
  const center=new T.Vector3(),tail=new T.Vector3()
  let count=0
  function draw(p:typeof pool[number]) {
    const t=p.age/p.life
    let width=p.size,opacity=p.opacity*(1-t)
    center.copy(p.start)
    tail.set(0,0,0)
    if (p.shape==="spark") {
      const time=p.age+.015
      sparkPosition(center,p.start,p.velocity,time)
      sparkPosition(tail,p.start,p.velocity,Math.max(0,time-.036)).sub(center)
      width*=1-.65*t
    } else if(p.shape==="trace") {
      const head=1-.46*(1-t)**2
      center.addScaledVector(p.velocity,head)
      tail.copy(p.velocity).multiplyScalar(-.49*(1-t*t))
    } else if(p.shape==="flare") {
      center.addScaledVector(p.velocity,p.age)
      width*=.61+.52*Math.sqrt(t)
      opacity*=1-t
    } else {
      center.addScaledVector(p.velocity,p.age*(1-.39*t))
      width*=.37+Math.sqrt(t)
      opacity*=1-t*.56
    }
    batch.put(center,tail,width,p.angle+p.age*.53,p.color,opacity)
  }
  function emit(shape:Shape,pos:Point,velocity:Point|undefined,life:number,size:number,color:number,opacity:number) {
    if (count>=capacity) return
    const p=pool[count++]
    p.start.copy(pos)
    if (velocity) p.velocity.copy(velocity)
    else p.velocity.set(0,0,0)
    p.shape=shape
    p.age=0
    p.angle=Math.random()*Math.PI*2
    p.life=life
    p.opacity=opacity
    p.size=size
    p.color.setHex(color)
    draw(p)
  }
  function update(dt:number) {
    batch.clear()
    let index=0
    while(index<count) {
      const p=pool[index]
      p.age+=dt
      if (p.age>=p.life) {
        pool[index]=pool[--count]
        pool[count]=p
      } else {
        draw(p)
        index++
      }
    }
  }
  return {emit,update,clear:()=>{count=0;batch.clear()},dispose:batch.dispose}
}
