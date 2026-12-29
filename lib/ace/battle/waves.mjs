import { g, H, pilotY } from '../flight.mjs'
import { bossIndex, clamp, hp, pick, rand, sizes, TAU, waveRules, W } from '../rules.mjs'
import { tone } from '../sound.mjs'
import { destroyGround } from './damage.mjs'

export function addEnemy(type,x) {
  const boss=type===5, chief=boss?bossIndex(g.wave):-1
  const w=chief<0?sizes[type]:[342,297,310,326,346][chief]
  const health=boss ? g.rules.bossHP : Math.round(hp[type]*g.rules.armor)
  const e={
    type, w, x, home:x, y:-w*.46, t:0, phase:rand(0,TAU), health, max:health,
    speed:[91,87,106,65,60,85][type]*g.rules.flight*(H/820),
    cooldown:rand(1,2)/g.rules.attack, aim:0, target:0, pattern:0, flash:0, tilt:0
  }
  if(boss) {
    e.chief=chief
    e.speed=158
    if(chief>=0) {
      e.podMax=Math.round(health*.105)
      e.pods=[e.podMax,e.podMax]
    }
  }
  g.enemies.push(e)
  if (boss) g.boss=e
  return e
}
function nextWave() {
  if(g.rush && g.wave===25) {
    g.won=true
    return
  }
  g.wave+=g.rush?5:1
  g.rules=waveRules(g.wave,g.rank,g.rush)
  g.waveTime=g.waveSpawn=0
  g.spawn=.45
  g.heavy=4.5
  g.groundSpawn=6
}
function warnBoss() {
  g.warning=g.rush?1.65:2.25
  g.spawn=1
  g.missiles.length=0
  tone(320,720,1,.1,'triangle')
  tone(320,720,1,.1,'triangle',1.2)
}
function spawnSquad() {
  const opener=g.wave===1 && g.waveSpawn===0
  const n = opener?1:g.waveSpawn%3===2 ? (g.wave>=6?4:3) : (Math.random()<.35?2:1)
  const step = n>1 ? rand(74,Math.min(119,378/(n-1))) : 0
  const start=opener?240:rand(44,W-44-step*(n-1))
  const pool=g.wave===1 || (g.wave===2 && g.rank===0) ? [0,0,1] : [0,1,1,2]
  for(let i=0;i<n;i++){
    const type=g.wave===1 && g.waveSpawn<2 ? 0 : pick(pool)
    const e=addEnemy(type,start+i*step)
    e.y-=Math.abs(i-(n-1)*.5)*32
  }
  g.waveSpawn++
  const interval=rand(1.26,1.82)-Math.min(15,g.wave)*.046
  g.spawn+=interval/g.rules.spawnRate
}
export function updateWaves(dt) {
  g.waveTime+=dt
  if(g.cleared>0) {
    g.cleared-=dt
    if(g.cleared<=0) nextWave()
    return
  }
  if(g.warning>0) {
    g.warning-=dt
    if(g.warning<=0) addEnemy(5,240)
    return
  }
  if(g.boss) {
    const b=g.boss
    const carrier=b.chief===0 || b.chief===4
    if(g.wave>=3 && (carrier || b.health<b.max*.6) && (g.spawn-=dt)<=0 && b.y>124) {
      if(!b.pods || b.pods[0]) addEnemy(1,50)
      if(!b.pods || b.pods[1]) addEnemy(g.wave>=8?2:1,430)
      g.spawn=(carrier?5.5:7.5)/g.rules.attack
    }
    return
  }
  if(g.rush || g.waveTime>=27) return warnBoss()
  if(g.waveTime>24) return
  g.spawn-=dt
  g.heavy-=dt
  if(g.heavy<=0) {
    addEnemy(g.wave>=3 && Math.random()<g.rules.eliteChance?4:3,rand(96,384))
    g.heavy=rand(7,10)
  }
  if(g.spawn<=0) spawnSquad()
}

// Optional precision target. Staying over the marked lane commits a bomb automatically.
export function updateGround(dt) {
  if(!g.ground) {
    if(g.rush || g.warning>0 || g.cleared>0 || g.boss || g.waveTime>18 || (g.groundSpawn-=dt)>0) return
    g.groundSpawn=11
    g.ground={x:rand(120,W-120),y:-60,lock:0}
  }
  const target=g.ground
  target.y+=dt*pilotY()*.145
  if(target.launch) {
    target.launch-=dt
    if(target.launch<=0) destroyGround()
    return
  }
  if(target.y>pilotY()-90) {
    g.ground=null
    return
  }
  if(target.y<118) return
  target.lock=clamp(target.lock+dt*(Math.abs(target.x-g.x)<42?2.3:-1.5),0,1)
  if(target.lock===1) {
    target.launch=.32
    target.from=g.x
    tone(1050,180,.32,.06)
  }
}
