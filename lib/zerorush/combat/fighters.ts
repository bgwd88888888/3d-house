import { heroes } from '../catalog'
import { clamp, duel, effect, nearest, skills, timers, type Controls, type Unit, type World } from './model'
import { available, cast } from './moves'

export const heroHeight = [174,172,162,172]
export function tickUnit(w:World,u:Unit,dt:number){
  for(const name of timers) if(u[name]) u[name]=Math.max(0,u[name]-dt)
  u.age+=dt
  u.poseTime=Math.max(0,u.poseTime-dt)
  u.walk=false
  u.trailHp=Math.max(u.hp,u.trailHp-dt*u.max*.61)
  if(u.role==='boss' && !u.guardBreak && !u.armor) u.armor=u.maxArmor
  if(u.role!=='hero') return
  for(let j=0;j<4;j++){
    const cds=u.cooldown[j]
    for(let i=1;i<=4;i++) cds[i]=Math.max(0,cds[i]-dt*(!duel(w) && w.combo>=200?1.67:1))
  }
  if(!u.guarding && !u.strain && !u.guardBreak) u.armor=Math.min(u.maxArmor,u.armor+dt*23)
  if(u.stun || u.freeze) u.stunnedFor+=dt
  else u.stunnedFor=Math.max(0,u.stunnedFor-dt*2.5)
  u.dashes=Math.min(3,u.dashes+dt*(duel(w)?.57:1.04))
}
function swap(w:World,u:Unit,k:number){
  if(k===u.kind || k<0 || k>3 || u.swapCD || duel(w) || u.cancel>.35) return false
  effect(w,'shadow',u,u.z,heroes[u.kind].color,1,.34,u.face,u,9)
  u.kind=k;u.height=heroHeight[k];u.invuln=.33;u.stun=0;u.freeze=0;u.cancel=0;u.recovery=0;u.dash=0;u.chain=0;u.swapCD=.86
  u.push=0;u.action++
  effect(w,'gate',u,0,heroes[k].color,117,.37)
  const cd=u.cooldown[k][1]
  u.cooldown[k][1]=0
  cast(w,u,1)
  u.cooldown[k][1]=cd
  w.title=heroes[k].name+' · 援击'
  w.sounds.add('swap')
  return true
}
function dash(w:World,u:Unit,input:Controls){
  if(u.dash || u.dashes<.999 || u.cancel>.48 || u.guardBreak) return false
  if((u.stun || u.freeze) && u.dashes<1.999) return false
  u.dashes-=u.stun||u.freeze?2:1
  u.cancel=0;u.recovery=0;u.stun=0;u.freeze=0;u.guarding=false;u.push=0
  u.dashX=input.x || (Math.abs(input.y)>.5?0:u.face)
  u.dashY=input.y
  u.dash=.157;u.poseTime=0;u.invuln=.255;u.evade=.25;u.action++
  w.sounds.add('dodge')
  effect(w,'dash',u,65,heroes[u.kind].color,130,.22,u.dashX||u.face)
  return true
}
export function fighter(w:World,u:Unit,input:Controls,dt:number){
  const tap=input.tap
  if(!u.ai && swap(w,u,input.swap)) return true
  if(tap==='dash' && dash(w,u,input)) return true
  if(u.stun || u.dash || u.freeze) {u.guarding=false;return false}
  const target=nearest(w,u)
  const guard=(input.guard || tap==='guard' || (u.guarding && u.parry>0 && !tap && !input.attack)) && !u.cancel && !u.guardBreak && !u.z
  if(guard && !u.guarding) u.parry=.116
  u.guarding=!!guard
  if(guard){
    if(target) u.face=Math.sign(target.x-u.x)||u.face
    u.skill=-1;u.pose=4;u.poseTime=.12
    return tap==='guard'
  }
  if(tap==='jump' && u.jumps && !u.cancel){
    u.jumps--;u.vz=650;u.poseTime=0;u.recovery=0;u.z=Math.max(1,u.z)
    w.sounds.add('dodge')
    effect(w,'dust',u,u.z,'#d2eeff',76,.26)
    return true
  }
  const i=tap?skills.indexOf(tap):input.attack?0:-1
  const unavailable=i>0 && !available(w,u,i)
  const used=i!==-1 && cast(w,u,unavailable && input.attack?0:i)
  const moving=Math.abs(input.x)+Math.abs(input.y)>.1
  if(moving){
    const rate=(u.recovery>0?(u.kind>1?.65:.29):1)*(u.z?.92:1)
    u.x+=input.x*rate*426*dt
    u.y+=input.y*rate*221*dt
    if(!u.recovery && !u.poseTime){
      u.walk=true
      if(input.x && (!duel(w)||!target)) u.face=Math.sign(input.x)
      else if(target) u.face=Math.sign(target.x-u.x)||u.face
    }
  } else if(input.attack && !used && target && !u.cancel && !u.ai && !duel(w)){
    const dx=target.x-u.x,dy=target.y-u.y
    if(u.kind<2 && Math.abs(dx)>130) {u.x+=Math.sign(dx)*320*dt;u.walk=true}
    u.y+=clamp(dy,-140*dt,140*dt)
  }
  return used
}

export function physics(w:World,u:Unit,dt:number){
  if(u.dead>0) u.dead=Math.max(0,u.dead-dt)
  if(u.dash){
    u.x+=u.dashX*dt*1500;u.y+=u.dashY*dt*630
    if(Math.floor(u.age*60)%2===0) effect(w,'shadow',u,u.z,heroes[u.kind].color,1,.19,u.face,u,2)
  }
  u.x+=u.push*dt; u.push*=Math.exp(-dt*6.5)
  if(u.z>0 || u.vz!==0){
    u.vz-=dt*1590
    u.z+=u.vz*dt
    if(u.z<=0){
      u.z=0; u.vz=0; u.jumps=2
      effect(w,'dust',u,0,'#b0d1ed',56,.16)
    }
  }
  const lo=u.role==='boss'?119:63
  if((u.x<lo || u.x>w.arena-lo) && Math.abs(u.push)>260 && u.z>12){
    u.push*=-.64;u.vz=260
    effect(w,'impact',u,70,'#fadb98',79,.21,-u.face)
  }
  u.x=clamp(u.x,lo,w.arena-lo);u.y=clamp(u.y,0,122)
}
