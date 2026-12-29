import { g, H, pilotY } from '../flight.mjs'
import { bossWing, bossY, clamp, rand, W } from '../rules.mjs'
import { tone } from '../sound.mjs'
import { charge, takeHit } from './damage.mjs'
import { burst, label, sparks } from './effects.mjs'

function enemyX(e,t) {
  const amp=[0,43,104,28,62][e.type]
  const rate=e.type===2?1.36:.94
  const drift=Math.sin(t*rate+e.phase)*amp
  return clamp(e.home+drift,e.w*.43,W-e.w*.43)
}
export function crossing(m,line) {
  const t=(line-m.y)/m.vy
  return {t,x:m.x+t*m.vx,r:33}
}

// Include the already committed hazards when reserving a gap on the flight line.
function safeSalvo(shots,beams) {
  const line=pilotY()
  const crossings=g.missiles.map(m=>crossing(m,line))
  for(const e of g.enemies) {
    if(e.type===5 || e.y>=line+40 || e.health<=0) continue
    const hover=e.type===4 ? Math.max(0,6.2-e.t-Math.max(0,165-e.y)/e.speed) : 0
    const t=(line-e.y)/e.speed+hover
    crossings.push({x:enemyX(e,e.t+t),t,r:e.w*.35+31})
  }
  for(const b of g.beams) crossings.push({x:b.x,t:b.delay+b.life*.5,r:b.r+30})
  const count=crossings.length
  for(const s of shots) crossings.push(crossing(s,line))
  for(const b of beams) crossings.push({x:b.x,t:b.delay+b.life*.5,r:b.r+30})
  for(let i=count;i<crossings.length;i++) {
    const {t}=crossings[i]
    let open=false
    for(let x=36;x<=444;x+=12) {
      if(!crossings.some(c=>Math.abs(c.t-t)<.4 && Math.abs(c.x-x)<c.r)) {open=true;break}
    }
    if(!open) return false
  }
  return true
}
function sweepBeams(e) {
  const {chief,pattern,pods}=e
  const lanes=[]
  if(chief===2 && pattern%2===1) {
    lanes.push(e.target)
    if(pods[0] && pods[1]) lanes.push(e.target<240?e.target+166:e.target-166)
  } else if(chief===3 && pattern%2===0) {
    lanes.push(e.target)
    if(pods[0]) lanes.push(e.target-125)
    if(pods[1]) lanes.push(e.target+125)
  } else if(chief===4 && pattern%3===1) {
    const origin=pattern%2?78:151
    lanes.push(origin+150)
    if(pods[0]) lanes.push(origin)
    if(pods[1]) lanes.push(origin+300)
  }
  return lanes.filter(x=>x>0 && x<W).map(x=>({x,r:chief===2?28:22,delay:.94,life:.38}))
}
function salvo(e) {
  const y=e.y+e.w*(e.pods ? .095 : .29), dist=pilotY()-y
  if(dist<150) return
  const vy=196*g.rules.attack*pilotY()/661
  const shots=[], beams=sweepBeams(e)
  function fire(x,target) {
    shots.push({x,y,vy,vx:(target-x)*vy/dist})
  }
  if(!beams.length) {
    const boss=e.type===5
    const frenzy=e.health<e.max*.4
    const count=boss?Math.min(5,g.wave+2)+Number(frenzy):e.type
    const aim=clamp(e.target-e.x,-dist*.56,dist*.56)
    const sweep=boss && (g.rank>0 || g.wave>5) ? Math.sin(e.pattern*1.7)*32 : 0
    if(e.chief===1 || (e.chief===4 && e.pattern%3===2)) {
      fire(e.x,e.target)
      e.pods.forEach((health,i)=>{
        if(!health) return
        const side=i?1:-1
        const target=240-(e.pattern%2?134:60)*side
        for(const delta of [-38,38]) fire(e.x+side*e.w*bossWing,target+delta)
      })
    } else {
      for(let i=0;i<count;i++) {
        if(e.pods && ((i===0 && !e.pods[0]) || (i===count-1 && !e.pods[1]))) continue
        const offset=i-(count-1)/2
        const x=e.x+offset*(e.pods?e.w*bossWing*2/(count-1):boss?24:10)
        const target=boss && e.pattern%2 ? 240+offset*79+sweep : e.x+aim+offset*(boss?89:71)
        fire(x,target)
      }
    }
  }
  while((shots.length || beams.length) && !safeSalvo(shots,beams)) {
    if(shots.length) shots.pop()
    else beams.pop()
  }
  g.missiles.push(...shots)
  g.beams.push(...beams)
  e.pattern++
  if(shots.length) tone(245,93,.21,.037,'triangle')
  if(beams.length) tone(295,890,.85,.06,'sine')
}
function moveEnemy(e,dt) {
  e.t+=dt
  e.flash=Math.max(0,e.flash-dt)
  const oldX=e.x
  if(e.type===5) {
    e.y=Math.min(bossY,e.y+dt*e.speed)
    const speed=e.chief===1?1.53:e.chief===0 ? .58 : .91
    const range=e.pods?(W-e.w)*.53:114
    e.x=240+Math.sin(e.t*speed*g.rules.flight)*range
  } else {
    const hover=e.type===4 && e.y>165 && e.t<6.2
    if(!hover) e.y+=e.speed*dt
    e.x=enemyX(e,e.t)
  }
  e.tilt=clamp(-(e.x-oldX)/(dt*705),-.23,.23)
  if(e.type && e.y>42 && e.y<pilotY()-150 && g.warning<=0 && g.strike<=0) {
    if(e.aim>0) {
      e.aim-=dt
      if(e.aim<=0) {
        salvo(e)
        const delay=e.type===5 ? (e.health<e.max*.5?.62:1.06) : rand(1.75,2.7)
        e.cooldown=g.beams.length && e.type===5 ? 1.08 : delay/g.rules.attack
      }
    } else if ((e.cooldown-=dt)<=0) {
      e.aim=g.rules.warning
      e.target=g.x
    }
  } else e.aim=0
}
function collision(e) {
  const dx=Math.abs(e.x-g.x),dy=Math.abs(e.y-pilotY())
  return (dx<13+e.w*.33 && dy<9+e.w*.16) || (dx<13+e.w*.14 && dy<18+e.w*.32)
}
function updateBeams(dt) {
  g.beams=g.beams.filter(b=>{
    if(b.delay>0) {
      b.delay-=dt
      if(b.delay>0) return true
      tone(680,70,.36,.095,'sawtooth')
      g.shake=Math.max(2,g.shake)
    }
    if(Math.abs(b.x-g.x)<b.r+9) takeHit()
    return (b.life-=dt)>0
  })
}
function updateMissiles(dt) {
  const line=pilotY()
  g.missiles=g.missiles.filter(m=>{
    m.x+=dt*m.vx
    m.y+=dt*m.vy
    const dx=Math.abs(m.x-g.x),dy=m.y-line
    if(dx<16 && Math.abs(dy)<20) {
      takeHit()
      return false
    }
    // Award once, after clearing the collision window, never during invulnerability.
    if(dy>=20 && dy-dt*m.vy<20 && dx<41 && !g.invincible && g.life>0) {
      g.grazes++
      g.score+=250
      charge(g.rush?9:6)
      sparks(m.x,line,28,'#3bf7ff')
      label(g.x,line-43,'擦弹 +250','#7efff4')
      tone(840,1460,.14,.04)
    }
    return m.y<H+20 && m.x>-20 && m.x<W+20
  })
}
export function updateHazards(dt) {
  for (const e of g.enemies) {
    if(e.health<=0) continue
    moveEnemy(e,dt)
    if(collision(e)) {
      takeHit()
      burst(e.x,e.y,e.w)
      e.health=0
    }
  }
  g.enemies=g.enemies.filter(e=>e.health>0 && e.y<H+e.w)
  updateBeams(dt)
  updateMissiles(dt)
}
