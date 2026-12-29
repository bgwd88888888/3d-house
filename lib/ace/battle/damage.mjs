import { g, H, pilotY } from '../flight.mjs'
import { bossWing, clearTime, comboFactor, equipment, items, pick, points, rand } from '../rules.mjs'
import { tone } from '../sound.mjs'
import { burst, label, sparks } from './effects.mjs'
import { dropSupply, loot } from './rewards.mjs'

export function charge(amount) {
  if(g.energy>=100) return
  g.energy=Math.min(100,g.energy+amount)
  if(g.energy===100) {
    label(360,pilotY()-54,'轰炸就绪','#9effea')
    tone(490,980,.25,.08,'triangle')
  }
}
export function interrupt() {
  g.beams.length=0
  g.missiles.length=0
  for(const e of g.enemies) {
    e.aim=0
    e.cooldown=Math.max(e.cooldown,1.25)
  }
}
function defeatBoss(e) {
  g.boss=null
  g.cleared=clearTime
  g.enemies.length=0
  g.shots.length=0
  g.special.arcs.length=0
  g.ground=null
  interrupt()
  g.flash=.22
  if(g.rush && g.wave<25) {
    g.life=Math.min(5,g.life+1)
    charge(50)
  }
  for(let i=1;i<=8;i++) burst(e.x+rand(-.43,.43)*e.w,e.y+rand(-.18,.18)*e.w,rand(76,147),i*.08)
  burst(e.x,e.y,e.w*1.1,.58)
}
function breakPod(e,x,amount) {
  const side=x<e.x?0:1
  if(!e.pods[side] || Math.abs(x-e.x)<e.w*.19) return 0
  e.pods[side]=Math.max(0,e.pods[side]-amount)
  if(e.pods[side]) return 0
  const px=e.x+e.w*bossWing*(side?1:-1)
  burst(px,e.y,102)
  label(px,e.y-31,'炮台击破')
  charge(14)
  return e.max*.065
}
export function damage(e,n,source='shot',x=e.x) {
  if(e.health<=0) return
  if(e.pods && source==='shot') n+=breakPod(e,x,n)
  e.health-=n
  e.flash=.063
  if(e.health>0) return
  g.kills++
  if(g.kills===1 && g.rank===0 && g.wave===1 && e.type<3) {
    dropSupply('multi',e.x,e.y,true)
  }
  g.combo++
  g.peak=Math.max(g.peak,g.combo)
  g.comboTime=3.4
  const gain=points[e.type]*comboFactor(g.combo)
  g.score+=gain
  if(source==='shot') charge([1,1.5,1.75,3.5,4.5,8.75][e.type]*g.rules.chargeScale)
  label(e.x,e.y,'+'+gain)
  if(g.combo%20===0) {
    g.boost=6
    label(240,H*.39,g.combo+' 连击 · 超频 6s','#6affed')
    tone(400,1500,.5,.08,'triangle')
  } else if(g.combo===18) label(240,H*.39,'波哥，十八连击！')
  burst(e.x,e.y,e.w*1.32)
  if(e.type>=3) loot(e)
  if(e===g.boss) defeatBoss(e)
}
function downgradeEquipment() {
  const equipped=equipment.filter(id=>g[id]>0)
  if(!equipped.length) return
  const id=pick(equipped)
  g[id]--
  label(g.x,pilotY()-56,items[id][0]+' ↓ Lv.'+g[id],'#ffaba2')
}
export function takeHit() {
  if(g.invincible>0 || g.life<=0) return
  if(g.shield) {
    g.shield--
    sparks(g.x,pilotY(),64,'#53ffff')
    tone(900,150,.18,.08,'sine')
  } else {
    g.life--
    if(!g.rush) downgradeEquipment()
    g.combo=g.comboTime=0
    g.hit=.32
    burst(g.x,pilotY(),68)
    tone(370,50,.36,.17,'triangle')
  }
  g.invincible=1.5
  g.shake=5
}
export function destroyGround() {
  if(!g.ground) return
  const {x,y}=g.ground
  g.ground=null
  g.score+=1500
  g.groundKills++
  burst(x,y,104)
  charge(22)
  label(x,y-36,'精准轰炸 +1500','#ffed8a')
}
