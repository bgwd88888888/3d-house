import { g, H, pilotY, time } from '../flight.mjs'
import { clamp, inRange, isSpecial, items, pick, rand, specialDuration, specialIds, specialInterval, specials, tierOf, W } from '../rules.mjs'
import { chime, specialPickupSound, tone } from '../sound.mjs'
import { damage, destroyGround, interrupt } from './damage.mjs'
import { label, sparks } from './effects.mjs'
import { dropSupply } from './rewards.mjs'

export function activateSpecial(id) {
  const weapon=specials[id]
  Object.assign(g.special,{id,remaining:specialDuration,cooldown:0,arcs:[]})
  sparks(g.x,pilotY(),24,weapon.color)
  label(g.x,pilotY()-62,weapon.name+'  '+specialDuration+'s',weapon.color)
  specialPickupSound(id)
}
export function updateSpecial(dt) {
  const s=g.special
  s.wait=Math.max(0,s.wait-dt)
  if(s.id && !betweenFights()) {
    s.remaining-=dt
    if(s.remaining<1e-8) {
      s.id=null
      s.remaining=0
      s.arcs=[]
      g.shots=g.shots.filter(shot=>!shot.special)
      g.fire=0
      label(g.x,pilotY()-54,'常规火力已恢复','#c8faff')
    }
  }
  if(s.wait>1e-8 || s.id || g.warning>0 || g.cleared>0 || g.drops.some(d=>isSpecial(d.id))) return
  s.wait=specialInterval
  if(s.misses<2 && Math.random()>=.7) {
    s.misses++
    return
  }
  s.misses=0
  dropSupply(pick(specialIds),rand(58,W-58),-28)
  tone(620,1100,.18,.06,'triangle')
}
export function betweenFights() {
  return g.cleared>0 || ((g.rush || g.warning>0 || !!g.boss) && !g.enemies.some(inRange))
}
export function collect(id) {
  if(isSpecial(id)) return activateSpecial(id)
  const tier=tierOf(g)
  let message=items[id][0]
  if(id==='bomb') {
    interrupt()
    destroyGround()
    for(const e of g.enemies) if(inRange(e)) damage(e,32,'bomb')
    g.flash=.2
  } else if(id==='magnet') {
    g.magnet=15
    message+=' 15s'
  } else if(g[id]<items[id][2]) {
    g[id]++
    message+=id==='life'?' +1':' Lv.'+g[id]
  } else {
    g.score+=500
    message+=' +500'
  }
  if(tierOf(g)>tier) g.evolution=1.3
  chime()
  sparks(g.x,pilotY(),36,items[id][1])
  label(g.x,pilotY()-57,message,'#ffffff')
}
export function updateDrops(dt) {
  for(const d of g.drops) {
    const dx=g.x-d.x,dy=pilotY()-d.y
    const auto=d.reward && (dy<165 || g.cleared<1)
    if(auto || (g.magnet>0 && Math.hypot(dx,dy)<230)) {
      d.x+=dx*dt*6
      d.y+=dy*dt*6
    } else {
      d.y+=dt*(d.reward?pilotY()*.38:125*pilotY()/661)
      d.x=clamp(d.x+Math.sin(time*2.5+d.phase)*dt*21,24,W-24)
    }
    if(Math.abs(dx)<43 && Math.abs(dy)<34) {
      d.taken=true
      collect(d.id)
    }
  }
  g.drops=g.drops.filter(d=>!d.taken && d.y<H+44)
}
