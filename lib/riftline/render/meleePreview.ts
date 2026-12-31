import * as T from "three"
import { Palette } from "./kit"
import { meleeSteel } from "./meleeSteel"
import { studio } from "./studio"

export function meleePreview(canvas:HTMLCanvasElement,id:number) {
  const scene=new T.Scene(), pivot=new T.Group()
  const model=meleeSteel(new Palette(),id)
  const bounds=new T.Box3().setFromObject(model)
  model.position.sub(bounds.getCenter(new T.Vector3()))
  pivot.add(model)
  scene.add(pivot)
  const size=bounds.getSize(new T.Vector3())
  return studio(canvas,scene,(camera,yaw,pitch,time)=>{
    const tilt=Math.min(.35,.78/camera.aspect)
    pivot.rotation.set(pitch+.08,yaw-.22+Math.sin(time*.84)*.26,-Math.PI/2+tilt,"YXZ")
    const height=size.x*Math.cos(tilt)+size.y*Math.sin(tilt)
    camera.position.z=Math.max(height*2.68,size.y*2.78/camera.aspect)
  })
}
