import { g, H, scroll, time } from '../flight.mjs'
import { mod, stageIndex, W } from '../rules.mjs'
import { art, selectTerrain, tile } from './art.mjs'
import { ctx, glow, ink, paint, place, ramp, reduced, segment, stamp, text, viewport } from './canvas.mjs'

function vapor(x,y,i,w,alpha) {
  ctx.globalAlpha=alpha
  tile(art.clouds,i,2,2,x,y,w,w*.65)
  ctx.globalAlpha=1
}
function sideBands() {
  if(!viewport.margin) return
  const {margin,above,below}=viewport
  for(const sign of [-1,1]) {
    place(sign<0?0:W,0,sign,0,1)
    ctx.fillStyle=ramp(0,0,Math.max(160,margin),0,'#0313308f','#031127df','#030d21fa')
    ctx.fillRect(0,-above,margin+2,H+above+below)
    segment(0,-above,0,H+below,'#9feeff5e')
    ctx.restore()
  }
}
export function coverScene() {
  const {margin,above,below}=viewport
  const width=W+2*margin,height=H+above+below
  if(margin>0) {
    const w=Math.max(width,height*.57)
    stamp(art.cover,240,H*.52,w)
    sideBands()
  }
  const w=W
  const h=w*art.cover.height/art.cover.width
  const top=Math.max(-35,H-258-h*.865)
  ctx.save()
  ctx.beginPath()
  ctx.rect(0,-above,W,height)
  ctx.clip()
  ctx.fillStyle=ramp(0,0,0,H,'#032e7a','#033989','#021533')
  ctx.fillRect(0,-above,W,height)
  stamp(art.cover,240,top+h*.5,w,h)
  if(top>0) {
    ctx.fillStyle=ramp(0,top,0,top+80,'#032f80','#032f8000')
    ctx.fillRect(0,top-2,W,82)
  }
  ctx.fillStyle=ramp(0,-above,0,H*.265,'#010e25f7','#03183969','#00235e00')
  ctx.fillRect(0,-above,W,H*.265+above)
  ctx.fillStyle=ramp(0,H-318,0,H-4,'#00193600','#001843c2','#02132bee','#010c20')
  ctx.fillRect(0,H-318,W,318+below)
  if(!reduced) {
    const y=top+h*.42
    vapor(10+Math.sin(time*.36)*41,y+174,1,292,.27)
    vapor(480+Math.sin(time*.4)*47,y-77,2,212,.24)
    glow(21,y,96+14*Math.sin(time*3),'#ffc76484')
    for(let i=0;i<19;i++) {
      const t=mod(i*1.417+time*.42,1)
      const x=mod(547*i-t*870,593)-30
      const py=y-235+mod(i*141+t*500,475)
      const length=i%4===0?32:6
      segment(x,py,x+length,py-length*.59,i%4?'#ffe4ae99':'#fff4d3ec',i%4?1:1.7)
    }
  }
  ctx.restore()
}
function convoy() {
  const y=mod(scroll*.89+600,1730)-250
  if(y>H+135 || y<-240) return
  place(171+Math.sin(time*.4)*7,y,.91,.11)
  const foam=ramp(0,-54,0,185,'#c3fcff20','#a5f8ff9e','#dcffff00')
  for(const sign of [-1,1]) {
    ctx.beginPath()
    for(let i=0;i<76;i++) {
      const dy=i*3+mod(scroll*.42,3)
      const x=sign*(8+Math.sqrt(dy)*2+dy*.095)
      const drift=Math.sin(i*17-scroll*.03)*4
      ctx.moveTo(x+drift,dy-54)
      ctx.lineTo(x+drift-sign*(2+i%6),dy-43)
    }
    paint(null,foam,1.6)
  }
  ctx.globalAlpha=.75
  stamp(art.targets[5],0,0,67)
  ctx.globalAlpha=1
  for(const [i,char] of ['波','哥','号'].entries()) text(char,-7,-10+i*15,13,'#e1f5fe',800,'center',ink,3)
  ctx.restore()
}
function sunGlints() {
  ctx.beginPath()
  for(let i=0;i<70;i++) {
    const y=mod(i*89+scroll,1430)-100
    const x=240+Math.sin(i*1349)*119
    const span=1.5*Math.sin(i*137+time*3.7)
    if(span<.65) continue
    ctx.moveTo(x-span,y)
    ctx.lineTo(x+span*1.5,y-1.3)
  }
  paint(null,'#a3efff66',1)
}
function weather(stage) {
  if(reduced) return
  if(stage===3) {
    const phase=mod(time,5)
    if(phase<.46) {
      ctx.globalAlpha=.29+.22*Math.cos(phase*39)
      glow(Math.floor(time/5)%2?W:0,H*.34,354,'#bda1ff')
      ctx.globalAlpha=1
    }
    ctx.beginPath()
    for(let i=0;i<62;i++) {
      const x=mod(i*157+time*49,W),y=mod(i*317+time*790,H)
      ctx.moveTo(x,y)
      ctx.lineTo(x-3,y-16)
    }
    paint(null,'#c5edff55',1.1)
  }
  for(let i=0;i<7;i++) {
    const y=mod(i*251+scroll*(i%2?1.68:2.2),1770)-270
    if(y<-178 || y>H+178) continue
    const x=(i%2?6:474)+Math.sin(time*.25+i*7)*54
    vapor(x,y,i%4,175+i%3*70,stage===3?.19:stage===4?.13:.36)
  }
}
export function scenery() {
  const stage=stageIndex(g.wave)
  selectTerrain(stage)
  const {above,below,margin}=viewport
  const w=498, h=w*art.land.height/art.land.width
  const offset=scroll+h*.77
  const first=Math.floor((offset+above)/h)
  for(let i=first;offset-(i+1)*h<H+below;i--) {
    const y=offset-i*h
    for(let col=-Math.ceil(margin/w);col<=Math.ceil(margin/w);col++) {
      place(240+col*w,y-h,col%2?-1:1,0,1)
      ctx.drawImage(art.land,-w/2,0,w+.6,h+.7)
      ctx.restore()
    }
  }
  sideBands()
  if(stage<2 && !reduced) sunGlints()
  if(stage<2 && !g.rush && !g.boss) convoy()
  weather(stage)
  if(g.waveTime<.72 && g.wave>1 && !reduced) {
    const opacity=(1-g.waveTime/.72)*.93
    vapor(150,H*.25+g.waveTime*H,0,930,opacity)
    vapor(385,H*.06+g.waveTime*H,3,696,opacity)
  }
}
