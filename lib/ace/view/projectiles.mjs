import { g, pilotY, time } from '../flight.mjs'
import { beamRadius, clamp, mod, spectrum, W } from '../rules.mjs'
import { crossing } from '../battle/hazards.mjs'
import { livery } from '../session.mjs'
import { box, ctx, glow, ink, oval, paint, place, ramp, segment, shape, sprite, stamp, star } from './canvas.mjs'

function drawLaser() {
  const r=beamRadius(g.multi), y=pilotY()-22
  place(g.x,0)
  box(-r,0,2*r,y,0,ramp(-r,0,r,0,'#13dbff05','#128bffae','#adffff','#128bffae','#13dbff05'))
  const core=5+Math.sin(time*33)*1.2
  box(-core,0,core*2,y,0,'#f3ffff','#69ffff',2)
  for(const sign of [-1,1]) {
    ctx.beginPath()
    for(let i=0;i<=y;i+=5) ctx.lineTo(sign*(r*.71+Math.sin(time*16+i*.052)*4),i)
    paint(null,'#6bffff',2.5)
  }
  for(let i=mod(time*540,95);i<y;i+=95) oval(0,y-i,r*.88,6,null,'#d6ffffb5',2)
  glow(0,y,47,'#06eaff')
  oval(0,y,12,7,'white')
  ctx.restore()
}
function drawLightning() {
  const s=g.special
  if(!s.arcs.length) return
  place(0,0)
  ctx.globalAlpha=clamp(s.cooldown*9,.24,1)
  let x=g.x,y=pilotY()-24
  for(const target of s.arcs) {
    const n=Math.ceil(Math.hypot(target.x-x,target.y-y)/18)
    ctx.beginPath()
    ctx.moveTo(x,y)
    for(let j=1;j<n;j++) {
      const t=j/n, seed=j*36.7+Math.floor(time*25)
      ctx.lineTo(x+(target.x-x)*t+Math.sin(seed)*11,y+(target.y-y)*t+Math.cos(seed*3)*9)
    }
    ctx.lineTo(target.x,target.y)
    paint(null,'#6c30ff69',16)
    paint(null,'#c189ff',6)
    paint(null,'white',2.5)
    x=target.x
    y=target.y
    glow(x,y,34,'#bf75ff')
    star(x,y,13,'#fff5ff')
  }
  ctx.restore()
}
// Keep the detailed edges of the stars without building hundreds of paths per frame.
const stars=new Map(spectrum.map(color=>[color,sprite(20,20,3,()=>{
  star(0,0,8,color,'#fffdeb',1.1)
  oval(0,0,2,2,'white')
})]))
function drawSpecialShot(s) {
  const snake=s.special==='snake'
  const vx=snake?s.vx+s.side*448*Math.cos(s.phase):s.vx
  place(s.x,s.y,1,Math.atan2(vx,-s.vy))
  shape(snake?'M-4 0 L0 27 L4 0Z':'M-5 0 L0 36 L5 0Z',s.color+'a0')
  if(snake) oval(0,0,3.5,7,'#fff6ff',s.color,2.5)
  else {
    ctx.rotate(time*8*s.side)
    stamp(stars.get(s.color) || stars.get(spectrum[0]),0,0,20)
  }
  ctx.restore()
}
const missile=sprite(44,84,2.5,()=>{
  glow(0,0,21,'#ff3000')
  shape('M-5 -7 L0 -41 L5 -7Z',ramp(0,-8,0,-41,'#fff9cb','#ff7b00','#ff420000'))
  shape('M-8 -12 L0 -8 L8 -12 L6 5 L0 13 L-6 5Z','#ff103d','#44041c',2.2)
  oval(0,0,4.7,7,'#fffce7','#ff8481',1.4)
  oval(0,3,2,3,'#ffffff')
})
function tracer(color,blade=false) {
  return sprite(28,92,3,()=>{
    glow(0,-21,14,color+'b0')
    shape('M-4 -16 L0 44 L4 -16Z',ramp(0,-18,0,45,color,color+'00'))
    if(blade) {
      shape('M0 -35L7 -13L3 -16L0 -1L-3 -16L-7 -13Z',color,'#09204175',1)
      shape('M0 -32L3 -16L0 -7L-3 -16Z','white')
      shape('M-6 -9L0 -2L6 -9L0 4Z',color)
    } else {
      box(-3.5,-31,7,20,3.5,color)
      box(-2,-30,4,15,2,'white')
    }
  })
}
const bolts=['#65caff','#33ffbd','#68f5ff','#dc88ff','#ffb849','#ffda37'].map(color=>tracer(color,true))
const wing=tracer('#37eaff'), rocket=tracer('#9b7dff'), overdrive=tracer('#78ff86',true)
export function drawShots() {
  if(g.cleared>0) return
  if(g.special.id==='laser') drawLaser()
  if(g.special.id==='chain') drawLightning()
  const main=g.boost?overdrive:bolts[livery(g)]
  for(const s of g.shots) {
    if(s.special) {
      drawSpecialShot(s)
      continue
    }
    place(s.x,s.y,1,Math.atan2(s.vx,-s.vy))
    stamp(s.rocket?rocket:s.wing?wing:main,0,21,16+s.r*3,92)
    if(s.rocket) shape('M-6 8 L-4 -4 L0 -12 L4 -4 L6 8 L0 4Z','#c2e5ff',ink,1.6)
    ctx.restore()
  }
}
export function drawBeams() {
  const y=pilotY()+40
  const lightning=g.boss?.chief===3
  for(const {x,r,delay,life} of g.beams) {
    if(delay>0) {
      ctx.fillStyle='#ff183435'
      ctx.fillRect(x-r,0,r*2,y)
      ctx.setLineDash([12,7])
      for(const side of [-1,1]) segment(x+side*r,0,x+side*r,y,'#ff7e54',2)
      ctx.setLineDash([])
      for(let i=0;i<3;i++) {
        place(x,y-87-i*20)
        shape('M-11 -7 L0 3 L11 -7',null,'#420918',7)
        shape('M-11 -7 L0 3 L11 -7',null,'#ffdf95',3)
        ctx.restore()
      }
      const inset=r*(1-delay/.94)
      segment(x-inset,y-14,x+inset,y-14,'#ffdd85',6)
    } else {
      ctx.globalAlpha=Math.min(1,life*9)
      ctx.fillStyle=lightning
        ? ramp(x-r,0,x+r,0,'#e011698a','#f232ab','#d89dff','#f232ab','#e011698a')
        : ramp(x-r,0,x+r,0,'#fb0b4180','#ff2648','#fff3b0','#ff2648','#fb0b4180')
      ctx.fillRect(x-r,0,r*2,y)
      if(lightning) {
        ctx.beginPath()
        for(let i=0;i<y;i+=10) ctx.lineTo(x+Math.sin(i*87+Math.floor(time*35))*r*.61,i)
        paint(null,'#ffe399',8)
        paint(null,'#ffffff',4)
      } else segment(x,0,x,y,'#ffffdd',7+Math.sin(time*36)*2.7)
      glow(x,y-16,45,'#ff4421')
      ctx.globalAlpha=1
    }
  }
}
export function drawMissiles() {
  const line=pilotY()
  for(const m of g.missiles) {
    const point=crossing(m,line)
    if(point.t>0 && point.t<.62 && point.x>0 && point.x<W) {
      place(point.x,line+30)
      shape('M-6 6 L0 -2 L6 6',null,ink,5)
      shape('M-6 6 L0 -2 L6 6',null,'#ff714b',2.8)
      ctx.restore()
    }
    place(m.x,m.y,1,-Math.atan2(m.vx,m.vy))
    stamp(missile,0,0,46)
    ctx.restore()
  }
}
