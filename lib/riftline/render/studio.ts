import * as T from "three"
import { disposeTree } from "./kit"
import { environment } from "./light"

type View = (camera:T.PerspectiveCamera,yaw:number,pitch:number,time:number,dt:number)=>void

export function studio(canvas:HTMLCanvasElement, scene:T.Scene, draw:View) {
  const renderer = new T.WebGLRenderer({ canvas, alpha:true, antialias:true })
  const camera = new T.PerspectiveCamera(27,1,.01,10)
  const lamp = new T.DirectionalLight(0xabcfff,3)
  lamp.position.set(-1,2,2)
  const edge = new T.DirectionalLight(0xffb580,4)
  edge.position.set(1,.6,-1.5)
  scene.environment = environment()
  scene.add(lamp,edge,new T.HemisphereLight(0xffffff,0x8c9caa,1.5))
  let yaw=0, pitch=0, frame=0, last=0
  let x=0, y=0
  canvas.onpointerdown = e => {
    canvas.setPointerCapture(e.pointerId)
    x=e.clientX
    y=e.clientY
  }
  canvas.onpointermove = e=>{
    if (!canvas.hasPointerCapture(e.pointerId)) return
    yaw += (e.clientX-x)*.013
    pitch = Math.min(1.22,Math.max(-1.22,pitch+(e.clientY-y)*.012))
    x=e.clientX
    y=e.clientY
  }
  renderer.setPixelRatio(Math.min(devicePixelRatio,2))
  function render(time: number) {
    if (!canvas.isConnected) return
    camera.aspect = canvas.clientWidth/canvas.clientHeight
    draw(camera,yaw,pitch,time*.001,Math.min(.08,(time-last)*.001))
    last=time
    camera.updateProjectionMatrix()
    if (canvas.width!==Math.floor(canvas.clientWidth*renderer.getPixelRatio()) || canvas.height!==Math.floor(canvas.clientHeight*renderer.getPixelRatio()))
      renderer.setSize(canvas.clientWidth,canvas.clientHeight,false)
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
