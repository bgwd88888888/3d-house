import { canStrike } from '../battle/weapons.mjs'
import { g, H } from '../flight.mjs'
import { bossName, clearTime, comboFactor, difficulties, frames, items, loadout, pad, specialDuration, specials, stageIndex, stages, tierOf, W } from '../rules.mjs'
import { ui } from '../session.mjs'
import { box, coarse, ctx, cyan, glow, gold, ink, numeral, place, ramp, segment, shape, slab, text, viewport } from '../view/canvas.mjs'
import { drawSpecialMark } from '../view/battle.mjs'
import { heart, icon } from '../view/symbols.mjs'
import { squareButton } from './buttons.mjs'
import { strikeBox } from './layout.mjs'

function status() {
  const {above}=viewport
  ctx.fillStyle=ramp(0,0,0,124,'#010e25f5','#021438c2','#02133600')
  ctx.fillRect(0,-above,W,124+above)
  const hearts=Math.max(3,g.life)
  for(let i=0;i<hearts;i++) heart(27+i*26,33,26,i<g.life?'#ff4263':'#587089')
  const d=difficulties[g.rank]
  text(d.name,18,66,16,d.color,900,'left',ink)
  text(g.rush?'连战 '+g.wave/5+'/5':'第 '+pad(g.wave)+' 波',60,66,16,'white',800,'left',ink)
  numeral(String(g.score).padStart(7,'0'),240,35,g.score>=100000000?26:31)
  squareButton('audio',373,42)
  squareButton('pause',437,42)
  if(g.combo>=3) {
    text(g.combo+' 连击  ×'+comboFactor(g.combo),240,67,17,gold,900,'center',ink)
    box(190,80,Math.max(1,100*g.comboTime/3.4),3,1,gold)
  }
  if(g.boss) {
    const b=g.boss, hp=Math.max(0,b.health/b.max)
    slab(59,91,362,33,'#090d22e5','#ff977d9c')
    text(bossName(g.wave),77,104,16,'#ffe3bc',900,'left')
    numeral(Math.ceil(b.health)+' / '+b.max,404,104,16,'white','right')
    const fill=ramp(76,0,404,0,'#ff205a','#ff6329','#ffbf56')
    box(75,116,330,5,2,'#69314b')
    box(75,116,330*hp,5,2,fill)
    for(let i=1;i<10;i++) segment(75+i*33,116,75+i*33,121,ink,1.6)
  }
}
function announcement() {
  const warning=g.warning>0, clear=g.cleared>clearTime-1.9
  const intro=!g.rush && g.waveTime<1.85 && !g.boss
  if(!warning && !clear && !intro) return
  const title=warning || clear?bossName(g.wave)+(clear?'  ·  击破':'  ·  来袭'):stages[stageIndex(g.wave)]
  const subtitle=warning?'W A R N I N G':clear?'S T A G E   C L E A R':'W A V E    '+pad(g.wave)
  const color=warning?'#ff704a':clear?gold:cyan
  place(240,H*.332)
  ctx.globalAlpha=warning?Math.min(1,g.warning*4):clear?Math.min(1,(g.cleared-clearTime+1.9)*4):Math.min(1,(1.85-g.waveTime)*4)
  const dark=warning?'#640522ec':'#011b36dd'
  ctx.fillStyle=ramp(-240,0,240,0,'#01162700',dark,dark,'#01162700')
  ctx.fillRect(-240,-48,480,96)
  for(const sign of [-1,1]) {
    segment(sign*80,-21,sign*132,-21,color,1.5)
    for(let i=0;i<3;i++) {
      place(sign*(155+i*13),9,sign,0,1)
      shape('M3 -12 L-4 0 L3 12',null,color,4)
      ctx.restore()
    }
  }
  numeral(subtitle,0,-21,15,color)
  text(title,0,13,28,'white',900,'center',ink,4)
  ctx.restore()
}
function strike() {
  const [x,y]=strikeBox()
  const ready=canStrike()
  if(ready) glow(x,y,94,'#ffb81cce')
  place(x,y)
  const body=ready?ramp(0,-35,0,34,'#fffab7','#ffce35','#ff9115'):'#051830ec'
  slab(-66,-35,132,70,body,ready?'#fff5ac':'#74d7fdc2',1.8,13)
  icon('bomb',-43,-6,27,ready?ink:gold)
  if(ready) text(coarse?'上划轰炸':'空格',15,-6,coarse?19:24,ink,900)
  else if(g.energy>=100) text('已蓄满',15,-6,19,gold)
  else numeral(Math.floor(g.energy)+'%',14,-5,24)
  box(-51,17,102,6,3,ready?'#d98a00':'#274763')
  if(g.energy) box(-51,17,g.energy*1.02,6,3,ready?ink:gold)
  ctx.restore()
}
function equipment() {
  ctx.fillStyle=ramp(0,H-129,0,H,'#02153700','#010c22de','#010c21')
  ctx.fillRect(0,H-129,W,130+viewport.below)
  slab(12,H-87,307,68,'#04152deb','#70b6eb6b',1.3,13)
  loadout.forEach((id,i)=>{
    const x=41+i*50
    const value=g[id]
    icon(id,x,H-63,24,value?items[id][1]:'#7a90aa')
    numeral(value===items[id][2]?'MAX':value,x,H-36,value===items[id][2]?13:18,value?value===items[id][2]?gold:'white':'#8296af')
    if(i<loadout.length-1) segment(x+25,H-69,x+25,H-32,'#74d8ff33')
  })
  strike()
}
function buffs() {
  const active=g.special.id
  const y=H-105
  if(g.magnet>0) {
    icon('magnet',24,y,21,items.magnet[1])
    text(Math.ceil(g.magnet)+'s',41,y,16,'white',800,'left',ink)
  }
  if(active) {
    const weapon=specials[active]
    const {name,color}=weapon
    const remaining=g.special.remaining
    slab(84,y-15,235,30,'#06132aea',color,1)
    drawSpecialMark(weapon,102,y,17)
    text(name,117,y,16,color,900,'left')
    box(204,y-3,66,6,3,'#31516d')
    box(204,y-3,66*remaining/specialDuration,6,3,color)
    text(Math.ceil(remaining)+'s',309,y,16,remaining<=3?'#ff9474':'white',900,'right')
  } else if(g.evolution>0) {
    const upgrade=ui.skin<0?frames[tierOf(g)]+' · 机体进化':'装备强化 · 火力提升'
    text(upgrade,190,y,18,gold,900,'center',ink,4)
  } else if(g.elapsed<4 && !g.rush) {
    text(coarse?'按住横滑  ·  自动开火':'鼠标或 A / D 移动  ·  自动开火',178,y,17,'white',800,'center',ink,4)
  }
  if(g.boost>0) text('超频 '+Math.ceil(g.boost)+'s',400,y,17,cyan,900,'center',ink,4)
}
export function drawHud() {
  status()
  announcement()
  equipment()
  buffs()
  if(ui.countdown>0) {
    const y=H*.47
    slab(122,y-57,236,117,'#00152fdc','#6ecede')
    numeral(Math.ceil(ui.countdown),240,y-15,56,gold)
    text(coarse?'触摸立即继续':'移动或按键立即继续',240,y+29,17)
  }
}
