import { duel, alive, banner, clamp, type Controls, type Unit, type World } from './model'
import { checkProgress, finishRound } from './campaign'
import { fighter, physics, tickUnit } from './fighters'
import { opponents } from './enemies'
import { environment } from './encounters'
import { readRival } from './rival'
import { contacts } from './damage'

function separate(a:Unit,b:Unit,dt:number) {
  if(a.dash || b.dash || a.blink || b.blink || Math.abs(a.z-b.z)>43 || !alive(a) || !alive(b)) return
  const dx=b.x-a.x,dy=b.y-a.y
  const spacing=a.role==='hero'&&b.role==='hero'?85:56
  if(Math.abs(dx)>spacing || Math.abs(dy)>27) return
  const impact=(Math.sign(dx)||1)*(spacing-Math.abs(dx))*Math.min(.5,dt*7)
  if(a.role!=='hero' || b.role==='hero') a.x-=impact
  if(b.role!=='hero' || a.role==='hero') b.x+=impact
  if(a.role==='mob' && b.role==='mob'){
    const slack=(Math.sign(dy)||1)*(27-Math.abs(dy))*dt*3.8
    a.y-=slack;b.y+=slack
  }
}
function visuals(w:World,dt:number){
  w.shake=Math.max(0,w.shake-dt*41)
  w.fade=Math.max(0,w.fade-dt)
  w.titleTime=Math.max(0,w.titleTime-dt)
  w.bannerTime=Math.max(0,w.bannerTime-dt)
  w.cueCD=Math.max(0,w.cueCD-dt)
  if(w.finisher && (w.finisher.time-=dt)<=0) w.finisher=null
  for(const e of w.effects) e.age+=dt
  for(const n of w.pops) n.age+=dt
  w.effects=w.effects.filter(e=>e.age<e.life)
  w.pops=w.pops.filter(n=>n.age<.63)
}

export function advance(w:World,input:Controls,delta:number){
  if(w.status!=='play') return
  if(w.roundEnd){
    visuals(w,delta)
    w.roundEnd=Math.max(0,w.roundEnd-delta)
    for(const u of w.units) if(!alive(u)) physics(w,u,delta*.38)
    if(!w.roundEnd) finishRound(w)
    return
  }
  w.elapsed+=delta
  if(input.tap){w.queued=input.tap;w.queueTime=.23}
  if(input.swap>=0)w.swapRequest=input.swap
  if(w.hitstop>0) {w.hitstop-=delta;return}
  const dt=w.slowmo>0?delta*.36:delta
  w.slowmo=Math.max(0,w.slowmo-delta)
  w.clock+=dt
  visuals(w,dt)
  if(w.intro){
    const intro=w.intro
    w.intro=Math.max(0,w.intro-dt)
    if(duel(w) && w.intro<.49 && intro>=.49){banner(w,'FIGHT','',.54);w.sounds.add('go')}
    return
  }
  const p=w.player
  w.comboTime=Math.max(0,w.comboTime-dt)
  w.overdrive=Math.max(0,w.overdrive-dt);w.frenzy=Math.max(0,w.frenzy-dt)
  if(w.comboTime===0) w.combo=0
  for(const u of w.units) if(alive(u)) tickUnit(w,u,dt)
  if(!w.transition){
    const used=fighter(w,p,{...input,tap:w.queued,swap:w.swapRequest},dt)
    w.swapRequest=-1
    if(used || (w.queueTime-=dt)<=0) w.queued=null
    if(duel(w)){
      const cpu=w.units[1]
      fighter(w,cpu,readRival(w,cpu,dt),dt)
    }else {
      if(w.finisher?.hero!==1 || w.finisher.who.ai) {
        for(const v of w.units) if(v.ai && alive(v) && v.role!=='prop') opponents(w,v,dt)
        environment(w,dt)
      }
    }
    for(let i=0;i<w.units.length;i++){
      for(let j=i+1;j<w.units.length;j++) separate(w.units[i],w.units[j],dt)
    }
    contacts(w,dt)
  }
  for(const u of w.units) physics(w,u,dt)
  if(!duel(w)){
    w.units=w.units.filter(v=>v===p || alive(v) || v.dead)
    const desired=clamp(p.x-548,0,w.arena-1280)
    w.offset=clamp(w.offset+(desired-w.offset)*Math.min(1,dt*7),0,w.arena-1280)
  }
  checkProgress(w,dt)
}
