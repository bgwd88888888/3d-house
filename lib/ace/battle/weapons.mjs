import { g, H, pilotY, time } from '../flight.mjs'
import { beamRadius, clamp, inRange, rand, rangeScale, specials, spectrum, strikeDamage, wingX, W } from '../rules.mjs'
import { specialFireSound, tone } from '../sound.mjs'
import { damage, destroyGround, interrupt } from './damage.mjs'
import { burst, sparks } from './effects.mjs'
import { betweenFights } from './supplies.mjs'

export const canStrike=()=>g.energy>=100 && g.strike<=0 && !betweenFights()
export function airstrike() {
  if(!canStrike()) return
  g.energy=g.blasts=0
  g.strike=1.15
  for(const e of g.enemies) e.blasted=false
  g.invincible=Math.max(g.invincible,1.3)
  interrupt()
  tone(100,800,.85,.12,'triangle')
}
export function updateStrike(dt) {
  if(g.strike<=0) return
  g.strike=Math.max(0,g.strike-dt)
  const row=Math.floor((1.15-g.strike)*12)
  if(row<g.blasts) return
  const y=pilotY()*(1-row/13)
  for(let i=0;i<3;i++) burst(i*156+rand(21,150),y+rand(-28,28),rand(76,130))
  g.blasts=row+1
  g.missiles.length=0
  if(g.ground && g.ground.y>=y-48) destroyGround()
  for(const e of g.enemies) {
    if(inRange(e) && e.y>=y-48 && !e.blasted) {
      damage(e,strikeDamage(e),'bomb')
      e.blasted=true
    }
  }
}
function fireMainGun() {
  const count=g.multi+1
  for(let i=0;i<count;i++) {
    const offset=i-(count-1)/2
    g.shots.push({x:g.x+offset*10,y:pilotY()-32,vx:offset*49,vy:-660*rangeScale(H),dmg:1+g.power*.3,r:3+g.power*.48})
  }
  tone(780,185,.078,.026,'triangle')
}
function shoot() {
  if(!g.special.id) fireMainGun()
  for(let i=0;i<g.wing;i++) g.shots.push({wing:true,x:wingX(g.x,i),y:pilotY()+8,vx:0,vy:-648*rangeScale(H),dmg:1,r:2.6})
  g.fire+=.168/((1+g.speed*.2)*(g.boost>0?1.5:1))
}
function pulseLaser(power) {
  const r=beamRadius(g.multi)
  for(const e of g.enemies) {
    if(!inRange(e) || e.y>pilotY() || Math.abs(e.x-g.x)>r+e.w*.38) continue
    sparks(clamp(g.x,e.x-e.w*.35,e.x+e.w*.35),e.y+e.w*.24,12,specials.laser.color)
    damage(e,2.8*power,'shot',g.x)
  }
}
function arcLightning(power) {
  const targets=g.enemies.filter(e=>inRange(e) && e.y<pilotY())
  const arcs=g.special.arcs=[]
  let from={x:g.x,y:pilotY()-24}
  while(targets.length && arcs.length<4+g.multi) {
    const distance=e=>Math.hypot(e.x-from.x,e.y-from.y)
    const next=targets.reduce((a,b)=>distance(a)<distance(b)?a:b)
    targets.splice(targets.indexOf(next),1)
    arcs.push({x:next.x,y:next.y})
    sparks(next.x,next.y,18,specials.chain.color)
    damage(next,5.5*power)
    if(g.cleared>0) break
    from=next
  }
}
function fireBarrage(id,power) {
  const snake=id==='snake'
  const count=(snake?7:13)+g.multi
  const sweep=Math.sin(time*5)*.22
  for(let i=0;i<count;i++) {
    const offset=i-(count-1)/2
    const angle=snake ? offset*.072 : offset*1.92/(count-1)+sweep
    const v=snake?690:550
    g.shots.push({
      special:id,x:g.x+offset*5,y:pilotY()-24,vx:Math.sin(angle)*v,vy:-Math.cos(angle)*v*rangeScale(H),
      phase:0,side:i%2?1:-1,color:snake?(i%2?'#ff60de':'#b78aff'):spectrum[i%spectrum.length],
      r:snake?4:6,dmg:(snake?1.12:1.75)*power
    })
  }
}
function fireSpecial(dt) {
  const s=g.special
  if(!s.id || (s.cooldown-=dt)>0) return
  const power=1+g.power*.3
  const focused=power*(1+g.multi*.14)
  if(s.id==='laser') pulseLaser(focused)
  else if(s.id==='chain') arcLightning(focused)
  else fireBarrage(s.id,power)
  if(s.id!=='chain' || s.arcs.length) specialFireSound(s.id,s.remaining)
  s.cooldown+=specials[s.id].interval/((1+g.speed*.16)*(g.boost>0?1.3:1))
}
function moveShot(s,dt) {
  if(s.rocket) guideRocket(s,dt)
  s.x+=s.vx*dt
  s.y+=s.vy*dt
  if(s.special==='snake') {
    const phase=s.phase+dt*14
    s.x+=s.side*32*(Math.sin(phase)-Math.sin(s.phase))
    s.phase=phase
  } else if(s.special==='nova' && (s.x<s.r || s.x>W-s.r)) {
    s.x=clamp(s.x,s.r,W-s.r)
    s.vx*=-1
  }
}
function fireRockets() {
  for(let i=0;i<g.rocket;i++) {
    g.shots.push({x:g.x+(i-1)*16,y:pilotY(),vx:(i-1)*142,vy:-420*rangeScale(H),r:5,dmg:4,rocket:true})
  }
  g.rocketTime=1.25
}
function guideRocket(s,dt) {
  let target, nearest=Infinity
  for(const e of g.enemies) {
    const d=Math.hypot(e.x-s.x,e.y-s.y)
    if(e.health>0 && e.y<s.y && d<nearest) { nearest=d; target=e }
  }
  if(!target) return
  const angle=Math.atan2(target.x-s.x,(s.y-target.y)/rangeScale(H))
  s.vx+=(Math.sin(angle)*510-s.vx)*Math.min(1,dt*10)
  s.vy=-Math.max(195,Math.cos(angle)*510)*rangeScale(H)
}
export function updateShots(dt) {
  if((g.fire-=dt)<=0) shoot()
  fireSpecial(dt)
  if(g.rocket && (g.rocketTime-=dt)<=0 && g.enemies.length) fireRockets()
  const remaining=g.shots.filter(s=>{
    moveShot(s,dt)
    for(const e of g.enemies) {
      if(!inRange(e)) continue
      if(Math.abs(s.x-e.x)<e.w*(e.pods ? .44 : .38)+s.r && Math.abs(s.y-e.y)<e.w*(e.pods ? .16 : .26)+s.r) {
        damage(e,s.dmg,'shot',s.x)
        sparks(s.x,s.y,s.rocket?22:10,s.color||'#ffdc74')
        return false
      }
    }
    return s.y>-22 && s.x>-10 && s.x<W+10
  })
  if(g.cleared<=0) g.shots=remaining
}
