import { time } from '../flight.mjs'
import { mod, TAU } from '../rules.mjs'
import { art } from './art.mjs'
import { ctx, glow, gold, paint, place, ramp, reduced, segment, shape } from './canvas.mjs'

// UV bounds, engine offsets and crystal locations in a 100-unit wingspan.
const models=[
  [2,8,508,446,8.4,36,-16],
  [516,9,506,460,8.2,36,-16],
  [0,480,512,436,8.4,36,-16],
  [515,480,506,437,8.4,36,-16],
  [5,953,500,488,8.5,33,-7],
  [508,960,516,576,7.7,20,-19],
]
export const aura=['#4aafff','#19ffc0','#33e1ff','#ce58ff','#ff9023','#ff4a19']
const glints=[[-41,-9],[-36,6],[-41,4],[-35,-1],[-30,-10],[-40,-16]]

export function hull(tier,x,y,w) {
  const [sx,sy,sw,sh]=models[tier]
  const height=w*Math.min(.96,sh/sw)
  ctx.drawImage(art.royal,sx,sy,sw,sh,x-w/2,y-height/2,w,height)
}
function jewel(x,y,r,color) {
  place(x,y,r)
  glow(0,0,1.9,color)
  shape('M-1.6 0L-.18 -.13L0 -1L.18 -.13L1.6 0L.18 .13L0 1L-.18 .13Z','#fffff3')
  ctx.restore()
}
function jet(x,y,scale,color,t,bank) {
  place(x,y,scale)
  const len=37+5*Math.cos(t*28+x*7)
  ctx.globalCompositeOperation='lighter'
  glow(0,5,16,color+'d6')
  ctx.transform(1,0,-bank*.22,1,0,0)
  ctx.scale(1,len)
  shape('M-6 0Q-5 .41 0 1Q5 .41 6 0Z',ramp(0,0,0,1,'#f0ffff',color,color+'65',color+'00'))
  shape('M-3 0L0 .48L3 0Z','#dfffffd5')
  for(let i=0;i<3;i++) {
    const p=mod(t*1.8+i*.34,1)
    segment(-2+i*2,p*.5,-2+i*2,p*.86,'#fff7be98',.58)
  }
  ctx.restore()
}
function halo(t,color,boost) {
  ctx.globalCompositeOperation='lighter'
  glow(0,0,65,color+(boost?'9a':'54'))
  const radius=39+Math.sin(t*3)*2
  ctx.beginPath()
  for(let i=0;i<6;i++) {
    const a=t*.96+i*TAU/6
    ctx.moveTo(Math.cos(a)*radius,Math.sin(a)*radius)
    ctx.arc(0,0,radius,a,a+.64)
  }
  paint(null,color+'ac',1.25)
  ctx.globalCompositeOperation='source-over'
}
function feather(x,y,k,color,angle) {
  place(x,y,k,angle)
  shape('M0 -15L3 0L0 10L-3 3Z','#ffcc41','#703a13',.52)
  shape('M0 -15L0 10L-3 3Z','#fff7ba')
  shape('M0 -9L2 0L0 6L-2 2Z',color,'#152346',.55)
  segment(0,-4,0,2,'white',.8)
  ctx.restore()
}
function wings(t,tier,color,boost) {
  const spread=(boost?7:0)+Math.sin(t*3)*2
  for(const sign of [-1,1]) {
    place(0,0,sign,0,1)
    const x=48+spread
    const y=Math.sin(t*4)*3
    const heat=tier===5?'#ffeb55':color
    const count=boost || tier===5 ? 3 : 1
    for(let i=0;i<count;i++) {
      const fx=x-i*3, fy=y+10+i*8
      const len=34+Math.sin(t*3+i)*6
      ctx.beginPath()
      ctx.moveTo(fx-4,fy)
      ctx.quadraticCurveTo(fx+11,fy-8,fx+len*.4,fy-len)
      ctx.quadraticCurveTo(fx+12,fy-3,fx+2,fy+6)
      paint(ramp(fx,fy+6,fx+len*.4,fy-len,heat+'00',heat+'ce',heat+'00'))
      feather(fx,fy,.87-i*.12,heat,.44+i*.17)
    }
    for(let i=0;i<5;i++) {
      const p=mod(t*.77+i*.21,1)
      const dx=x+6*Math.sin(p*7+i)
      segment(dx,5+p*41,dx-1,7+p*41,'#ffda80',1-p*.8)
    }
    ctx.restore()
  }
}
export function drawHero(x,y,w,bank,tier,boost) {
  const t=reduced?0:time
  const color=aura[tier]
  const [,,,,dx,dy,gem]=models[tier]
  place(x,y,w/100,bank*.12)
  halo(t,color,boost)
  for(const sign of [-1,1]) {
    jet(sign*dx,dy,boost?1.25:1,color,t,bank)
    if(tier===5) jet(sign*16.4,dy,.83,'#ffbd2e',t,bank)
  }
  wings(t,tier,color,boost)
  hull(tier,0,0,100)
  ctx.globalCompositeOperation='lighter'
  jewel(0,gem,5.7+1.8*Math.sin(t*5),color)
  const [xx,yy]=glints[tier]
  for(const sign of [-1,1]) {
    const k=Math.pow(Math.max(0,Math.cos(t*3+sign)),6)
    if(k>.07) jewel(xx*sign,yy,k*7,gold)
  }
  ctx.restore()
}
