import * as T from "three"
import type { Arena } from "../battle/maps"
import { bitmap,seeded } from "./kit"

export function weather(scene:T.Scene, map:Arena, quality:number) {
  const wind = seeded(3024)
  const {index,w,d}=map
  const snow = index===2, rain=index===3, autumn=index===4
  const count = (quality+1)*(snow||rain ? 480 : autumn ? 84 : 57)
  const data = new Float32Array(count*3)
  const geometry = new T.BufferGeometry()
  for(let i=0;i<count;i++) {
    data[i*3]=(wind()-.5)*w
    data[i*3+1]=wind()*10
    data[i*3+2]=(wind()-.5)*d
  }
  const positions = new T.BufferAttribute(data,3)
  geometry.setAttribute("position",positions)
  const texture = bitmap(32,32,c=>{
    c.fillStyle="#ffffff"
    c.beginPath()
    c.ellipse(16,16,rain ? .89 : autumn ? 6 : 10,rain ? 16 : 11,autumn ? .59 : .07,0,Math.PI*2)
    c.fill()
  })
  const cloud = new T.Points(geometry,new T.PointsMaterial({
    color:autumn?0xfc5118:snow?0xffffff:rain?0x79d0ff:0xffe0aa,
    transparent:true,opacity:rain?.36:snow||autumn?.74:.37,depthWrite:false,
    map:texture,size:rain?.41:autumn?.17:.059
  }))
  scene.add(cloud)
  return function update(t:number,dt:number) {
    for(let i=0;i<count;i++) {
      const j=i*3
      data[j]+=dt*(.3+Math.sin(i+t*1.44)*.69)
      data[j+1]-=dt*(rain?10.5:snow||autumn?1.28+Math.cos(t+i)*.49:.28)
      if (data[j+1]<0) data[j+1]+=10
      if (data[j]>w/2) data[j]-=w
    }
    positions.needsUpdate=true
  }
}
