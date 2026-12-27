import { currentMarker } from "../battle/markers"
import type { Fighter, Match, Marker, Point } from "../battle/types"

export const colors = ["#54cdff","#ff624f"]
const yellow="#ffe76d"
const signalColor=(m:Marker)=>m.enemy ? "#ff804d" : "#71ffce"

function arrow(c:CanvasRenderingContext2D) {
  c.beginPath()
  c.moveTo(0,-9)
  c.lineTo(6,6)
  c.lineTo(0,3)
  c.lineTo(-6,6)
  c.closePath()
  c.strokeStyle="#101f30"
  c.lineWidth=2
  c.stroke()
  c.fillStyle = yellow
  c.fill()
}

function diamond(c:CanvasRenderingContext2D,x:number,y:number,r:number,mark:Marker) {
  c.save()
  c.translate(x,y)
  c.rotate(Math.PI/4)
  c.strokeStyle=signalColor(mark)
  c.fillStyle="#091a2bc9"
  c.lineWidth=r*.31
  c.fillRect(-r,-r,r*2,r*2)
  c.strokeRect(-r,-r,r*2,r*2)
  c.fillStyle=c.strokeStyle
  c.fillRect(-r*.28,-r*.28,r*.56,r*.56)
  c.restore()
}

function plot(c: CanvasRenderingContext2D, game: Match, p: Fighter, shots:number[], scale:number, full:boolean) {
  const spot=(q:Point)=>{
    const r=full?1:Math.min(1,22/Math.hypot(q.x-p.x,q.z-p.z))
    return {x:p.x+(q.x-p.x)*r,z:p.z+(q.z-p.z)*r}
  }
  for(const b of game.map.solids) {
    if (full && b.kind==="wall") continue
    c.fillStyle = b.h>1.5 ? "#92adc970" : "#a3bdc93a"
    c.fillRect(b.x-b.w/2,b.z-b.d/2,b.w,b.d)
    if(full && b.kind!=="step") {
      c.lineWidth=1/scale
      c.strokeStyle="#dbebff77"
      c.strokeRect(b.x-b.w/2,b.z-b.d/2,b.w,b.d)
    }
  }
  for(const q of game.fighters) {
    if (!q.hp || q.id===p.id || (q.team!==p.team && shots[q.id]<game.time)) continue
    const pos=spot(q)
    c.beginPath()
    c.fillStyle = colors[q.team]
    c.arc(pos.x,pos.z,full ? 4.7/scale : 1.13,0,Math.PI*2)
    c.fill()
  }
  const mark=currentMarker(game,p.team)
  if (mark) {
    const pos=spot(mark.pos)
    diamond(c,pos.x,pos.z,(full?8:4.7)/scale,mark)
  }
}

export function radar(c: CanvasRenderingContext2D, game: Match, p: Fighter, shots: number[], size: number) {
  c.save()
  c.translate(size*.5+17,size*.5+17)
  const r = size/2
  c.fillStyle = "#071422ce"
  c.strokeStyle = "#e4f4ff9c"
  c.lineWidth = 1.2
  c.beginPath()
  c.arc(0,0,r,0,Math.PI*2)
  c.fill()
  c.stroke()
  c.clip()
  c.fillStyle = "#cbf4ff21"
  c.beginPath()
  c.moveTo(0,0)
  c.arc(0,0,r,-2.27,-.88)
  c.fill()
  const scale = size/49
  c.save()
  c.rotate(-p.yaw)
  c.scale(scale,scale)
  c.translate(-p.x,-p.z)
  plot(c,game,p,shots,scale,false)
  c.restore()
  arrow(c)
  c.restore()
}

export function overview(c: CanvasRenderingContext2D, game:Match, p:Fighter, shots:number[], w:number,h:number) {
  const map=game.map
  const scale=Math.min((w-58)/map.w,(h-115)/map.d,13)
  const x=map.w/2*scale,y=map.d/2*scale
  c.save()
  c.translate(w/2,h/2+10)
  const edge=Math.max(x+19,149)
  c.fillStyle="#061728f0"
  c.fillRect(-edge,-y-40,edge*2,y*2+79)
  c.font="bold 14px system-ui"
  c.textAlign="center"
  c.fillStyle="#f6f7fb"
  c.fillText(map.zone.name+"　/　"+map.zone.code,0,-y-15)
  c.font="bold 12px system-ui"
  const labels=["▲ 自己","● 队友","● 敌方枪声","◇ 标点"]
  const tints=[yellow,colors[p.team],colors[1-p.team],"#71ffce"]
  for (let i=0;i<labels.length;i++) {
    c.fillStyle=tints[i]
    c.fillText(labels[i],[-103,-42,29,102][i],y+25)
  }
  c.strokeStyle="#9cb8ca88"
  c.lineWidth=1
  c.strokeRect(-x,-y,2*x,2*y)
  c.save()
  c.scale(scale,scale)
  for(const s of [-1,1]) {
    c.fillStyle=colors[s>0?0:1]+"3a"
    c.fillRect(-map.w/2,s*map.d/2,map.w,-4*s)
  }
  c.strokeStyle="#92cae328"
  c.lineWidth=1/scale
  c.beginPath()
  for(let i=-32;i<=32;i+=4) {
    if (Math.abs(i)<map.w/2) { c.moveTo(i,-map.d/2);c.lineTo(i,map.d/2) }
    if (Math.abs(i)<map.d/2) { c.moveTo(-map.w/2,i);c.lineTo(map.w/2,i) }
  }
  c.stroke()
  plot(c,game,p,shots,scale,true)
  c.restore()
  c.translate(p.x*scale,p.z*scale)
  c.rotate(p.yaw)
  arrow(c)
  c.restore()
}

export function markerFlag(c:CanvasRenderingContext2D,m:Marker,x:number,y:number,label:string) {
  c.save()
  c.textAlign="center"
  c.font="bold 12px Arial, sans-serif"
  const w=c.measureText(label).width+16
  c.fillStyle="#041621cc"
  c.fillRect(x-w/2,y-49,w,20)
  c.fillStyle=signalColor(m)
  c.fillText(label,x,y-35)
  c.fillRect(x-1,y-12,2,11)
  diamond(c,x,y-19,5.4,m)
  c.restore()
}
