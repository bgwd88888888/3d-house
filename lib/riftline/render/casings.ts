import * as T from "three"
import { Kit, type Palette } from "./kit"

function casing(palette:Palette, shell:boolean) {
  const k=new Kit(palette), brass=0xecab4f
  const radius=shell ? .011 : .0068
  k.tube(0,.003,0,radius,.043,shell ? 0xb92318 : brass,shell ? "matte" : "steel")
  k.tube(0,-.018,0,radius*1.06,.011,brass,"steel")
  k.tube(0,-.024,0,radius*1.19,.002,0x9b5a29,"steel")
  k.tube(0,.025,0,radius*.86,.002,0x33200b)
  return k.finish(new T.Group(),false)
}

export function casings(scene:T.Scene,palette:Palette) {
  const templates=[casing(palette,false),casing(palette,true)]
  let cursor=0
  const pool=Array.from({length:8},()=>{
    const root=new T.Group()
    root.add(...templates.map(t=>t.clone()))
    root.visible=false
    scene.add(root)
    return { root,life:0,velocity:new T.Vector3(),spin:0 }
  })
  function eject(gun:T.Object3D,id:number) {
    const item=pool[cursor++%pool.length], obj=item.root
    const shell=id===4
    obj.visible=true
    obj.children[0].visible=!shell
    obj.children[1].visible=shell
    obj.scale.setScalar(id===5 || id===2 ? .68 : 1)
    obj.position.set(.042,.021,-.052).applyQuaternion(gun.quaternion).add(gun.position)
    obj.rotation.set(Math.PI/2,0,0)
    item.life=.37
    item.spin=15+Math.random()*23
    item.velocity.set(1.1+Math.random()*.86,1.15+Math.random()*.58,.16+Math.random()*.35)
  }
  function update(dt:number) {
    for (const item of pool) {
      if (!item.root.visible) continue
      item.life-=dt
      item.root.visible=item.life>0
      item.velocity.y-=dt*9.81
      item.root.position.addScaledVector(item.velocity,dt)
      item.root.rotation.x+=item.spin*dt
      item.root.rotation.z+=item.spin*.78*dt
    }
  }
  return { eject,update,clear:()=>pool.forEach(item=>{item.root.visible=false}) }
}
