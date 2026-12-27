import type { Fighter } from "../battle/types"
import { clamp } from "../battle/geometry"

export const thigh = .415, shin = .337, sole = .109

// A two-link leg bends in the plane from the hip to the planted or swinging ankle.
export function legAngles(x:number, down:number, z:number) {
  const vertical=Math.hypot(x,down)
  const reach=clamp(Math.hypot(vertical,z),thigh-shin+.001,thigh+shin-.001)
  const knee=-Math.acos((reach*reach-thigh*thigh-shin*shin)/(2*thigh*shin))
  const hip=Math.atan2(-z,vertical)+Math.acos((reach*reach+thigh*thigh-shin*shin)/(2*thigh*reach))
  return { hip, knee, side:Math.atan2(x,down) }
}

export type Gait = { x:number; z:number; phase:number; dx:number; dz:number; amount:number }
export const gait = (id:number):Gait => ({ x:0,z:0,phase:id*2.17,dx:0,dz:-1,amount:0 })
export const strideLength = (p:Fighter) => p.crouch ? 1.48 : p.sprint ? 2.8 : 2.28

export function stride(last:Gait, p:Fighter, dt:number):Gait {
  const dx=p.x-last.x, dz=p.z-last.z
  const distance=Math.hypot(dx,dz), moving=distance>.0001 && distance<1.6
  const sin=Math.sin(p.yaw), cos=Math.cos(p.yaw)
  const pace=strideLength(p)
  const alpha=1-Math.exp(-dt*18)
  const target=p.grounded ? Math.min(1,p.speed/3) : .66
  return {
    x:p.x,z:p.z,amount:last.amount+(target-last.amount)*alpha,
    phase:last.phase+(moving && p.grounded ? distance*Math.PI*2/pace : 0),
    dx:moving ? last.dx+((dx*cos+dz*sin)/distance-last.dx)*alpha : last.dx,
    dz:moving ? last.dz+((dz*cos-dx*sin)/distance-last.dz)*alpha : last.dz
  }
}

export function footstep(step:Gait,p:Fighter,side:number,hipHeight:number) {
  const amount=step.amount, wave=step.phase+(side<0 ? Math.PI : 0)
  const swing=p.grounded ? Math.max(0,Math.sin(wave)) : side===1 ? 1 : .33
  const reach=(p.crouch ? .205 : p.sprint ? .386 : .312)*amount
  const travel=(p.grounded ? -Math.cos(wave) : -side)*reach
  const lift=swing*amount*(p.crouch ? .087 : p.grounded ? .197 : .36)
  const x=side*(.059+.017*Number(p.crouch)) + step.dx*travel*.72
  const z=side*.122*(1-amount)+step.dz*travel
  return { ...legAngles(x,hipHeight-sole-lift,z), toe:-swing*.42*amount }
}
