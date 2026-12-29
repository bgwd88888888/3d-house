import { g, pilotY, time } from '../flight.mjs'
import { bossWing, equipmentScore, stageIndex, TAU, tierOf, tiers, wingX } from '../rules.mjs'
import { livery } from '../session.mjs'
import { art, tile } from './art.mjs'
import { drawHero } from './hero.mjs'
import { box, ctx, cyan, glow, gold, ink, oval, paint, place, ramp, segment, shape, stamp, text } from './canvas.mjs'

const nozzles=[
  [.108,.334],[.099,.332],[.113,.325],[.115,.324],[.102,.18,.363,.135],[.11,.145,.243,.136]
]
const exhaust=['#39caff','#2dffdd','#41a3ff','#d579ff','#3cffee','#ffb12b']
function plume(x,y,size,color,boost) {
  place(x,y,size)
  const length=(boost?70:41)+4*Math.sin(time*31+x)
  ctx.globalCompositeOperation='lighter'
  glow(0,3,18,color+'b8')
  ctx.scale(1,length)
  shape('M-6 0 L-3 .59 L0 1 L3 .59 L6 0Z',ramp(0,0,0,1,'#ffffff',color,color+'00'))
  shape('M-3 0 L0 .57 L3 0Z','#fffbefea')
  ctx.restore()
}
export function bomber(x,y,w,bank,tier,boost=false) {
  place(x,y,w/100,bank*.12)
  ctx.scale(1-Math.abs(bank)*.13,1)
  const [dx,dy,ox,oy]=nozzles[tier]
  for(const side of [-1,1]) {
    plume(dx*side*100,dy*100,1,exhaust[tier],boost)
    if(ox) plume(ox*side*100,oy*100,.65,exhaust[tier],boost)
  }
  tile(art.jets,tier,2,3,0,0,100,100)
  ctx.restore()
}
function shield(y) {
  const r=48+Math.sin(time*5)*1.4
  const bubble=ctx.createRadialGradient(g.x,y,14,g.x,y,r)
  bubble.addColorStop(0,'#3ddffe00')
  bubble.addColorStop(.81,'#26dfff1a')
  bubble.addColorStop(1,'#55faff76')
  oval(g.x,y,r,r,bubble,'#a4ffff',1.5)
  for(let i=0;i<g.shield;i++) {
    const angle=i*TAU/g.shield+time*1.7
    ctx.beginPath()
    ctx.arc(g.x,y,r+3,angle,angle+1)
    paint(null,'#6dffff',2.7)
  }
}
export function drawPlayer() {
  const y=pilotY(), tier=tierOf(g)
  oval(g.x+4,y+21,37,18,'#00173455')
  if(g.shield) shield(y)
  if(g.evolution>0 || g.boost>0) {
    glow(g.x,y,95,g.boost>0?'#57ffff88':'#ffe98a99')
    if(g.evolution>.8) {
      const p=(1.3-g.evolution)*2
      oval(g.x,y,42+65*p,42+65*p,null,gold,4*(1-p))
    }
  }
  for(let i=0;i<g.wing;i++) bomber(wingX(g.x,i),y+21,36,g.bank,1,g.boost>0)
  if(g.invincible>0 && Math.floor(time*12)%2) ctx.globalAlpha=.54
  drawHero(g.x,y,103,g.bank,livery(g),g.boost>0 || g.evolution>0 || !!g.special.id)
  ctx.globalAlpha=1
  if(g.life===1) {
    for(let i=0;i<4;i++) {
      const p=(time*2+i*.25)%1
      ctx.globalAlpha=.68*(1-p)
      tile(art.blast,5+Math.floor(p*2),4,2,g.x+8+Math.sin(i*6+time*24)*5,y+27+p*52,23,23)
    }
    ctx.globalAlpha=1
  }
  const pins=equipmentScore(g)-tiers[tier]
  for(let i=0;i<pins;i++) {
    const x=g.x+(i-(pins-1)*.5)*6
    box(x-1.8,y+43,3.6,4,1,gold,ink)
  }
  oval(g.x,y,5,5,ink,'#ffffff',1.25)
  oval(g.x,y,2.8,2.8,g.boost>0?gold:cyan)
}
function health(x,y,w,fraction,color) {
  box(x-w/2-1,y-1,w+2,6,3,ink)
  box(x-w/2,y,w*fraction,4,2,color)
}
function gunPort(e,side) {
  const x=e.w*bossWing*(side?1:-1)
  const hp=e.pods[side]
  if(!hp) {
    oval(x,0,16,13,'#100e1cd4')
    ctx.globalAlpha=.69
    tile(art.blast,4+Math.floor(time*9)%2,4,2,x,-6,32,33)
    ctx.globalAlpha=1
    return
  }
  health(x,-e.w*.15,43,hp/e.podMax,gold)
  const angle=time*1.7
  for(let i=0;i<4;i++) {
    const a=angle+i*TAU/4
    ctx.beginPath()
    ctx.arc(x,0,16,a,a+.82)
    paint(null,'#ffcf54',2)
  }
  if(e.aim>0) glow(x,0,24,'#ff4635')
}
export function drawEnemy(e) {
  const {x,y,w,type}=e
  const image=e.pods?art.chiefs[e.chief]:art.foes[type]
  const h=e.pods?w*image.height/image.width:w*(type===5 ? .76 : .74)
  place(x,y,1,e.tilt)
  oval(4,h*.2,w*.39,h*.22,'#00112f53')
  if(!e.pods) {
    for(const side of [-1,1]) {
      place(w*.092*side,-h*.34,w/100)
      shape('M-5 2 L0 -32 L5 2Z',ramp(0,2,0,-32,'#fff7c8','#ff6b15','#ff2b0400'))
      ctx.restore()
    }
  }
  stamp(image,0,0,w,h)
  if(e.flash>0) {
    ctx.globalCompositeOperation='lighter'
    ctx.globalAlpha=e.flash*7
    stamp(image,0,0,w,h)
    ctx.globalCompositeOperation='source-over'
    ctx.globalAlpha=1
  }
  if(e.pods) {
    gunPort(e,0)
    gunPort(e,1)
    glow(0,0,32+Math.sin(time*8)*6,e.health<e.max*.4?'#ff1e07bd':'#ff332390')
  }
  if(e.aim>0) {
    const yy=e.pods?w*.095:w*.29
    glow(0,yy,19+7*Math.sin(time*32),'#ff122b')
    oval(0,yy,5,5,'#fffbde','#ff2544',2)
    oval(0,yy,6+e.aim*18,6+e.aim*18,null,'#ff8f65',2)
  }
  ctx.restore()
  if(type<5 && (type>=3 || e.health<e.max)) {
    health(x,y-h*.52,type>=3?65:32,e.health/e.max,'#ff6342')
  }
}
export function drawGround() {
  const t=g.ground
  if(!t) return
  const {x,y,lock}=t
  place(x,y)
  const stage=stageIndex(g.wave)
  stamp(art.targets[stage],0,stage===0?9:0,[45,68,58,72,66][stage])
  oval(0,0,41,41,'#0e1a3226',ink,4)
  ctx.beginPath()
  ctx.arc(0,0,41,-Math.PI/2,TAU*lock-Math.PI/2)
  paint(null,gold,4)
  for(let i=0;i<4;i++) {
    shape('M-11 -38 L0 -28 L11 -38Z',gold,ink,1.5)
    ctx.rotate(Math.PI/2)
  }
  if(y>108 && g.groundKills===0 && !t.launch) text('对准投弹',0,69,16,gold,900,'center',ink,4)
  ctx.restore()
  if(t.launch) {
    const a=t.launch/.32
    const xx=x+(t.from-x)*a, yy=y+(pilotY()-y)*a
    segment(x,y,xx,yy,'#ffd44780',2)
    glow(xx,yy,27,'#ffb51d')
    oval(xx,yy,6,12,'#fff8de',gold,2)
  } else if(lock>0) {
    ctx.setLineDash([5,10])
    segment(x,y+45,g.x,pilotY()-44,'#ffd745a6',1.8)
    ctx.setLineDash([])
  }
}
