import type { Fighter } from "../battle/types"
import { clamp } from "../battle/geometry"

export const thigh = .431, shin = .396, sole = .09
const maxReach=thigh+shin-.001

// A two-link leg bends in the plane from the hip to the planted or swinging ankle.
export function legAngles(x:number, down:number, z:number) {
  const vertical=Math.hypot(x,down)
  const reach=clamp(Math.hypot(vertical,z),thigh-shin+.001,maxReach)
  const knee=-Math.acos((reach*reach-thigh*thigh-shin*shin)/(2*thigh*shin))
  const hip=Math.atan2(-z,vertical)+Math.acos((reach*reach+thigh*thigh-shin*shin)/(2*thigh*reach))
  return { hip, knee, side:Math.atan2(x,down) }
}

export const gait = (id:number) => ({
  x:0,z:0,phase:id*2.17,dx:0,dz:-1,amount:0,
  clock:0,crouch:0,sprint:0,aim:0,landing:0,vy:0
})
export type Gait = ReturnType<typeof gait>
export const strideLength = (p:Fighter) => p.crouch ? 1.48 : p.sprint ? 2.8 : 2.28

export function stride(last:Gait, p:Fighter, dt:number):Gait {
  const dx=p.x-last.x, dz=p.z-last.z
  const distance=Math.hypot(dx,dz), moving=distance>.0001 && distance<1.6
  const sin=Math.sin(p.yaw), cos=Math.cos(p.yaw)
  const pace=strideLength(p)
  const alpha=1-Math.exp(-dt*18)
  const target=p.grounded ? Math.min(1,p.speed/3) : .66
  const reset=!last.clock || distance>=1.6
  const blend=reset ? 1 : 1-Math.exp(-dt*26)
  const landing=reset ? 0 : p.grounded && last.vy<0 ? Math.min(.081,-last.vy*.011) : last.landing*Math.exp(-dt*14)
  // Gameplay changes the hit box immediately. Ease the last few centimetres only.
  const crouch=Number(p.crouch)
  return {
    x:p.x,z:p.z,amount:last.amount+(target-last.amount)*alpha,
    clock:last.clock+dt,vy:p.vy,landing,
    crouch:crouch+clamp((last.crouch-crouch)*(1-blend),-.11,.11),
    sprint:last.sprint+(Number(p.sprint)-last.sprint)*blend,
    aim:last.aim+(Number(p.aim)-last.aim)*blend,
    phase:last.phase+(moving && p.grounded ? distance*Math.PI*2/pace : 0),
    dx:moving ? last.dx+((dx*cos+dz*sin)/distance-last.dx)*alpha : last.dx,
    dz:moving ? last.dz+((dz*cos-dx*sin)/distance-last.dz)*alpha : last.dz
  }
}

export function footstep(step:Gait,p:Fighter,side:number,hipHeight:number) {
  const {amount,phase,dx,dz}=step
  const reach=p.crouch ? .252 : p.sprint ? .412 : .367
  const pace=strideLength(p),contact=reach/pace
  const run=(phase/(2*Math.PI)+(side<0 ? .75 : .25))%1
  // The planted foot travels backwards at ground speed. Only the airborne
  // part of the cycle accelerates to catch up for the next heel strike.
  const transfer=clamp((run-contact)/(1-2*contact),0,1)
  const swing=p.grounded ? Math.sin(Math.PI*transfer) : side===1 ? 1 : .33
  const travel=(p.grounded ? transfer*transfer*(3-2*transfer)-run : -side*contact)*pace*amount
  const lift=swing*amount*(p.crouch ? .091 : p.grounded ? .148+.097*step.sprint : .32)
  // Widen the stance during a sidestep, keeping the inside ankle clear
  // of the other leg when bringing the trailing foot back under the hip.
  const lateral=Math.abs(dx)*amount
  const width=.053+step.crouch*.032+lateral*.064
  const x=side*Math.max(-.019,width+side*dx*travel*.58)
  const z=side*(.115*(1-amount)+lateral*.089)+dz*travel
  const ankle=z-step.crouch*(.064+Math.max(0,z)*.59)
  const toe=-swing*amount*(.35+.15*step.sprint-.11*step.crouch+.16*Math.cos(Math.PI*transfer))
  // Preserve foot height when a diagonal stride exceeds the leg's reach.
  const down=hipHeight-sole-lift
  const radiusSq=Math.max(0,maxReach**2-down*down)
  const distanceSq=x*x+ankle*ankle
  const scale=distanceSq>radiusSq ? Math.sqrt(radiusSq/distanceSq) : 1
  return { ...legAngles(x*scale,down,ankle*scale), toe }
}
