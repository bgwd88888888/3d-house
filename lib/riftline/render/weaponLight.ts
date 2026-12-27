import * as T from "three"
import { origin, wallHit } from "../battle/geometry"
import type { Arena } from "../battle/maps"
import type { Fighter, Point } from "../battle/types"

// The weapon camera has its own depth range. Sample the arena at the hands, then
// bring the world light direction into the camera's local coordinates.
export function sunExposure(p:Fighter,map:Arena,sun:Point) {
  const at=origin(p)
  const dx=Math.sin(p.yaw), dz=-Math.cos(p.yaw)
  at.y-=.16
  let lit=0
  for (let i=0;i<3;i++) {
    if (wallHit(at,sun,map.solids,1)===1) lit++
    at.x+=dx*.15
    at.z+=dz*.15
  }
  return lit/3
}

export function weaponLight(scene:T.Scene,map:Arena,sun:T.DirectionalLight,quality:number) {
  const night=map.zone.theme==="neon", snow=map.zone.theme==="snow"
  const warm=map.zone.theme==="villa" || map.zone.theme==="sand"
  const key=new T.DirectionalLight(night?0x36d6ff:map.zone.sun)
  const edge=new T.DirectionalLight(night?0xff2699:snow?0xd8eeff:0xadd9ff)
  const sky=new T.HemisphereLight(night?0x9796ff:0xe4f0ff,night?0x822c82:warm?0xffac7a:snow?0xd4edff:0x968579,night?.89:1.03)
  key.target.position.set(0,-.1,-.46)
  edge.target=key.target
  scene.add(key,edge,sky,key.target)
  if (quality) {
    key.castShadow=true
    const size=quality===2 ? 1024 : 512
    key.shadow.mapSize.set(size,size)
    Object.assign(key.shadow.camera,{left:-.74,right:.74,top:.74,bottom:-.74,near:.06,far:4.1})
    key.shadow.camera.updateProjectionMatrix()
    key.shadow.normalBias=.0016
    key.shadow.bias=-.00016
    scene.traverse(obj=>{
      if (obj instanceof T.Mesh && obj.material instanceof T.MeshStandardMaterial) obj.castShadow=true
    })
  }
  const inverse=new T.Quaternion()
  const sunlight=sun.position.clone().normalize().multiplyScalar(2)
  const rim=new T.Vector3(1.6,1.1,-1.4)
  let exposure=-1
  function update(renderer:T.WebGLRenderer,view:T.Quaternion,p:Fighter,dt:number) {
    inverse.copy(view).invert()
    scene.environmentRotation.setFromQuaternion(inverse)
    if (night) {
      const sign=Math.sin(p.z*.47+p.x*.28)
      key.position.set(-1.72,1.26,sign*1.55)
      edge.position.set(1.6,.9,-sign*1.55)
      key.intensity=2.8+sign*1.23
      edge.intensity=2.4-sign*1.17
      scene.environmentIntensity=.28
    } else {
      const sample=sunExposure(p,map,sun.position)
      exposure=exposure<0 ? sample : exposure+(sample-exposure)*(1-Math.exp(-dt*16))
      key.position.copy(sunlight)
      edge.position.copy(rim)
      key.intensity=sun.intensity*(.16+1.13*exposure)
      edge.intensity=.95+.66*exposure
      scene.environmentIntensity=(snow?.69:.43)+exposure*.33
    }
    key.position.applyQuaternion(inverse).add(key.target.position)
    edge.position.applyQuaternion(inverse).add(key.target.position)
    sky.position.set(0,1,0).applyQuaternion(inverse)
    if (key.castShadow) renderer.shadowMap.needsUpdate=true
  }
  return {update,reset:()=>{ exposure=-1 },dispose:()=>key.shadow.dispose()}
}
