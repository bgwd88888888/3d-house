import * as T from "three"
import type { Point } from "../battle/types"
import { bitmap, seeded } from "./kit"
import { particles } from "./particles"
import type { ImpactMaterial } from "./ricochet"

const color={snow:0xe1f3ff,metal:0xbfc6c8,wood:0xc39261,stone:0xcfc5ae}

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
  const cloud=particles(scene,map,44,false)
  function scatter(pos:Point,blast:boolean,surface:ImpactMaterial="stone",face?:Point) {
    if(!blast) {
      const scale=surface==="metal"?.15:surface==="snow"?.31:.24
      const speed=new T.Vector3(0,.42,0)
      if(face) speed.addScaledVector(face,.83)
      cloud.emit("cloud",pos,speed,.33,scale,color[surface],surface==="metal"?.17:.32)
      return
    }
    for(let i=0;i<8;i++) {
      const a=(i+Math.random())*Math.PI/4
      const low=i%2===0
      const speed=low ? 3+Math.random() : 1.4
      const motion={x:Math.cos(a)*speed,y:low?.68:1.5+Math.random(),z:Math.sin(a)*speed}
      cloud.emit("cloud",pos,motion,low?.64:1.25,low?.96:1.43,low?0x8c7a69:0x4a4643,low?.27:.38)
    }
  }
  function dispose() {
    cloud.dispose()
    map.dispose()
  }
  return { scatter,update:cloud.update,clear:cloud.clear,dispose }
}
