import * as T from "three"
import { gunModel, muzzle } from "./guns"
import { Palette } from "./kit"
import { studio } from "./studio"

export function inspect(canvas: HTMLCanvasElement, id: number, skin:number) {
  const scene = new T.Scene()
  const pivot = new T.Group()
  scene.add(pivot)
  const { root, pulse } = gunModel(new Palette(),id,skin)
  root.position.z = (muzzle[id]-.34)/2
  pivot.add(root)
  return studio(canvas,scene,(camera,yaw,pitch,time)=>{
    camera.position.z = Math.max(1.21,(muzzle[id]+.47)*2.44/camera.aspect)
    camera.position.y = -.064
    pivot.rotation.set(pitch+.13,1.24+yaw+Math.sin(time*.8)*.16,.06)
    pulse?.(time)
  })
}
