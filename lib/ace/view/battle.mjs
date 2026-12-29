import { g, H, pilotY, time } from '../flight.mjs'
import { clearTime, TAU, items, specials, W } from '../rules.mjs'
import { art, tile } from './art.mjs'
import { ctx, glow, gold, ink, oval, place, ramp, reduced, segment, shape, star, text } from './canvas.mjs'
import { bomber, drawEnemy, drawGround, drawPlayer } from './fleet.mjs'
import { drawBeams, drawMissiles, drawShots } from './projectiles.mjs'
import { icon } from './symbols.mjs'

export function drawSpecialMark(weapon,x,y,size) {
  if(weapon.mark) text(weapon.mark,x,y,size,weapon.color,900)
  else icon('speed',x,y,size,weapon.color)
}
function drawDrop(d) {
  const weapon=specials[d.id]
  const color=weapon?weapon.color:items[d.id][1]
  place(d.x,d.y,1,Math.sin(time*3+d.phase)*.1)
  shape('M-19 -28 L-8 -10 H8 L19 -28 M-8 -28 L0 -9 L8 -28',null,'white',1.6)
  shape('M-20 -28 A20 17 0 0 1 20 -28 L10 -30 L0 -27 L-10 -30Z',weapon?gold:'#fff9db',ink,1.3)
  shape('M-11 -30 Q-9 -45 0 -45 Q9 -45 11 -30 L0 -27Z',weapon?'#904cff':'#ff7343')
  glow(0,0,31,color)
  if(weapon) {
    const radius=25+Math.sin(time*7)*2
    oval(0,0,21,21,'#1c1550',gold,3)
    for(let i=0;i<4;i++) {
      const a=time*2+i*TAU/4
      star(Math.cos(a)*radius,Math.sin(a)*radius,5,color,'white',1)
    }
    drawSpecialMark(weapon,0,0,25)
    text(weapon.name,0,40,16,color,900,'center',ink,4)
  } else {
    oval(0,0,18,18,ink,'white',2)
    icon(d.id,0,0,26,color)
  }
  ctx.restore()
}
function drawEffects() {
  for(const e of g.explosions) {
    if(e.age<0) continue
    const t=e.age/e.duration
    const size=e.size*(.75+.55*t)
    place(e.x,e.y,1,e.angle)
    if(t<.49) {
      const fade=1-t/.49
      ctx.globalAlpha=fade
      glow(0,0,e.size*.71,'#ff8729d9')
      const r=e.size*(.18+t*1.18)
      oval(0,0,r,r,null,'#ffdc77',1+2*fade)
    }
    ctx.globalAlpha=Math.min(1,(1-t)*2)
    tile(art.blast,Math.min(7,Math.floor(t*8)),4,2,0,0,size,size)
    ctx.restore()
  }
  for(const p of g.sparks) {
    const k=p.t/p.duration
    ctx.globalAlpha=k
    segment(p.x,p.y,p.x+p.vx*.036*k,p.y+p.vy*.036*k,p.color,2.3*k)
  }
  for(const l of g.labels) {
    ctx.globalAlpha=Math.min(1,l.t*3)
    const n=Math.min(88,l.text.length*8)
    text(l.text,Math.min(W-n,Math.max(n,l.x)),l.y,17,l.color,900,'center',ink,4)
  }
  ctx.globalAlpha=1
}
function airCover() {
  if(g.strike>0) {
    const y=(pilotY()+162)*g.strike/1.15-100
    for(const x of [81,240,399]) {
      const yy=y+(x===240?-60:0)
      ctx.fillStyle=ramp(x,yy,x,yy+194,'#c3fcffaa','#78dfff00')
      ctx.fillRect(x-18,yy,36,194)
      bomber(x,yy,134,0,2,true)
    }
  } else if(g.cleared>0) {
    const p=1-g.cleared/clearTime
    if(p<.17 || p>.93) return
    const y=H*(1.4-1.82*p)
    for(const side of [-1,1]) bomber(240+side*(60+p*96),y+48,67,side*.5,1,true)
    bomber(240,y,82,0,2,true)
  }
}
export function drawBattle(playing) {
  ctx.save()
  ctx.beginPath()
  ctx.rect(0,0,W,H)
  ctx.clip()
  if(playing && g.shake && !reduced) ctx.translate(Math.sin(time*136)*g.shake,Math.cos(time*192)*g.shake)
  drawGround()
  drawShots()
  for(const e of g.enemies) if(e.health>0) drawEnemy(e)
  airCover()
  drawEffects()
  for(const d of g.drops) drawDrop(d)
  drawBeams()
  drawPlayer()
  drawMissiles()
  if(g.hit>0 || g.flash>0) {
    if(g.hit>0) {
      const a=ctx.createRadialGradient(240,H*.68,120,240,H*.68,H*.55)
      a.addColorStop(0,'#ff340000')
      a.addColorStop(1,'#ff1300')
      ctx.fillStyle=a
    } else ctx.fillStyle='#ffefc7'
    ctx.globalAlpha=g.hit>0?g.hit*1.9:reduced?0:g.flash
    ctx.fillRect(0,0,W,H)
  }
  ctx.restore()
}
