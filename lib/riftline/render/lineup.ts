import * as T from "three"
import { fighter } from "../battle/players"
import { gait } from "./gait"
import { gunModel } from "./guns"
import { Palette } from "./kit"
import { operatorFor } from "./operators"
import { pose, soldier } from "./soldier"
import { studio } from "./studio"

export function lineup(canvas:HTMLCanvasElement, role:number, gun:number, skin:number) {
  const scene=new T.Scene(), gear=new Palette(), weapon=gunModel(gear,gun,skin)
  scene.environmentIntensity=.52
  function pair(slot:number) {
    return [0,1].map(team=>{
      const p=fighter(team*5+slot,gun,false)
      p.hp=100
      const model={...soldier(gear,operatorFor(team,p.id,slot)),step:gait(p.id)}
      model.gun.add(weapon.root.clone())
      scene.add(model.root)
      return {model,p,side:team ? 1 : -1}
    })
  }
  const cache=new Map<number,ReturnType<typeof pair>>()
  let current=pair(role), zoom=0, close=false
  cache.set(role,current)
  canvas.style.opacity="0"
  void gear.ready().then(()=>{ canvas.style.opacity="1" })
  function select(slot:number) {
    for(const {model} of current) model.root.visible=false
    current=cache.get(slot) ?? pair(slot)
    cache.set(slot,current)
  }
  const dispose=studio(canvas,scene,(camera,yaw,_,time,dt)=>{
    zoom+=(Number(close)-zoom)*(1-Math.exp(-dt*13))
    const distance=Math.max(4.27-zoom*2.66,(4.12-zoom*1.67)/camera.aspect)
    camera.fov=18
    camera.position.set(0,1.37+zoom*.16,distance*1.515)
    camera.lookAt(0,.898+zoom*(.866-.167*distance),0)
    weapon.pulse?.(time)
    for(const {model,p,side} of current) {
      p.x=side*distance*camera.aspect*.12
      p.yaw=Math.PI-yaw+side*(.5-zoom*.33)+Math.sin(time*.67+side)*.066
      pose(model,p,dt,true)
    }
  })
  return {dispose,select,focus:(value:boolean)=>{ close=value }}
}
