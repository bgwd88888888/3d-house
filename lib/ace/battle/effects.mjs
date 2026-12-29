import { g } from '../flight.mjs'
import { clamp, pick, rand, TAU, W } from '../rules.mjs'
import { boom } from '../sound.mjs'

export function sparks(x,y,size,color='#ffb027') {
  const count=Math.min(210-g.sparks.length,Math.ceil(size*.23),18)
  for(let i=0;i<count;i++) {
    const angle=rand(0,TAU), v=rand(50,170)+size*1.2, duration=rand(.11,.34)
    g.sparks.push({x,y,vx:Math.cos(angle)*v,vy:Math.sin(angle)*v,
      t:duration,duration,color:pick([color,color,'#fffcad','#ffffff'])})
  }
}
export function burst(x,y,size,delay=0) {
  if(g.explosions.length<42) {
    g.explosions.push({x,y,size,age:-delay,duration:Math.min(.96,.34+size*.0027),angle:rand(-.65,.65)})
  }
  if(delay===0) {
    sparks(x,y,size)
    g.shake=Math.max(g.shake,Math.min(size*.016,4))
    boom(size)
  }
}
export function label(x,y,text,color='#ffe270') {
  if(g.labels.length>=10) g.labels.shift()
  g.labels.push({x:clamp(x,56,W-56),y,text,color,t:1})
}
export function updateEffects(dt) {
  g.shake=Math.max(0,g.shake-dt*23)
  g.flash=Math.max(0,g.flash-dt)
  g.hit=Math.max(0,g.hit-dt)
  g.evolution=Math.max(0,g.evolution-dt)
  g.explosions=g.explosions.filter(e=>{
    e.age+=dt
    if(e.age>=0 && e.age<dt) boom(e.size)
    return e.age<e.duration
  })
  g.sparks=g.sparks.filter(p=>{
    p.x+=p.vx*dt
    p.y+=p.vy*dt
    p.vy+=dt*130
    return (p.t-=dt)>0
  })
  g.labels=g.labels.filter(l=>{
    l.y-=dt*48
    return (l.t-=dt)>0
  })
}
