import * as T from "three"
import { gunModel, muzzle } from "./guns"
import { disposeTree, Palette } from "./kit"
import { environment } from "./light"

export function inspect(canvas: HTMLCanvasElement, id: number, skin:number) {
  const scene = new T.Scene()
  const renderer = new T.WebGLRenderer({ canvas, alpha:true, antialias:true })
  const camera = new T.PerspectiveCamera(27,1,.01,10)
  const lamp = new T.DirectionalLight(0xabcfff,3)
  lamp.position.set(-1,2,2)
  const edge = new T.DirectionalLight(0xffb580,4)
  edge.position.set(1,.6,-1.5)
  scene.environment = environment()
  const pivot = new T.Group()
  scene.add(lamp,edge,pivot,new T.HemisphereLight(0xffffff,0x8c9caa,1.5))
  const { root } = gunModel(new Palette(),id,skin)
  root.position.z = (muzzle[id]-.34)/2
  pivot.add(root)
  let yaw = 1.24, pitch = .13, frame = 0
  canvas.onpointerdown = e => canvas.setPointerCapture(e.pointerId)
  canvas.onpointermove = e=>{
    if (!canvas.hasPointerCapture(e.pointerId)) return
    yaw += e.movementX*.013
    pitch = Math.min(1.22,Math.max(-1.22,pitch+e.movementY*.012))
  }
  renderer.setPixelRatio(Math.min(devicePixelRatio,2))
  function render(time: number) {
    if (!canvas.isConnected) return
    camera.aspect = canvas.clientWidth/canvas.clientHeight
    camera.position.z = Math.max(1.21,(muzzle[id]+.47)*2.44/camera.aspect)
    camera.position.y = -.064
    camera.updateProjectionMatrix()
    if (canvas.width!==Math.floor(canvas.clientWidth*renderer.getPixelRatio()) || canvas.height!==Math.floor(canvas.clientHeight*renderer.getPixelRatio()))
      renderer.setSize(canvas.clientWidth,canvas.clientHeight,false)
    pivot.rotation.set(pitch,yaw+Math.sin(time*.0008)*.16,.06)
    renderer.render(scene,camera)
    frame = requestAnimationFrame(render)
  }
  frame = requestAnimationFrame(render)
  return () => {
    cancelAnimationFrame(frame)
    disposeTree(scene)
    scene.environment?.dispose()
    renderer.dispose()
    renderer.forceContextLoss()
  }
}
