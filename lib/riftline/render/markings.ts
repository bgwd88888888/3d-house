import type { Arena } from "../battle/maps"
import { half, pi, seeded } from "./kit"

type Brush=CanvasRenderingContext2D

function mosaic(c:Brush,x:number,z:number,r:number,accent:string) {
  c.save()
  c.translate(x,z)
  c.scale(r,r)
  c.fillStyle=accent
  c.strokeStyle="#f9dc96bb"
  c.lineWidth=.032
  c.beginPath()
  c.arc(0,0,1,0,2*pi)
  c.fill()
  c.stroke()
  for(let i=0;i<8;i++) {
    c.rotate(pi/4)
    c.beginPath()
    c.moveTo(0,.101)
    c.lineTo(-.152,.393)
    c.lineTo(0,.82)
    c.lineTo(.152,.393)
    c.closePath()
    c.stroke()
    c.fillStyle=i%2?"#cb864741":"#ffebcb6e"
    c.fill()
    c.save()
    c.translate(0,.904)
    c.rotate(pi/4)
    c.fillRect(-.056,-.056,.112,.112)
    c.restore()
  }
  c.restore()
}

function plum(c:Brush,z:number) {
  c.save()
  c.translate(0,z)
  c.fillStyle="#7b281e77"
  c.lineWidth=.044
  c.strokeStyle="#efc779ad"
  for(let i=0;i<5;i++) {
    c.rotate(pi*.4)
    c.beginPath()
    c.ellipse(0,.651,.397,.541,0,0,pi*2)
    c.fill()
    c.stroke()
    c.fillRect(-.026,.293,.052,.197)
  }
  c.restore()
}

function boardwalk(c:Brush,length:number) {
  const x=9.6
  c.fillStyle="#5d321b8b"
  c.fillRect(x-1.52,-1.44,3.04,length+1.44)
  for(let k=-20;k<length/.071;k++) {
    c.fillStyle=k%3?"#24180f67":"#c2987049"
    c.fillRect(x-1.52,k*.071,3.04,.023)
  }
  c.fillStyle="#fdc174d1"
  c.fillRect(x-1.543,-1.44,.04,length+1.44)
  c.fillRect(x+1.503,-1.44,.04,length+1.44)
}

function paths(c:Brush,map:Arena) {
  const style=map.index
  const color=style===1?"#0d716db8":style===4?"#5a2c2094":"#3639389c"
  for(const s of [-1,1]) {
    c.save()
    if(s<0)c.rotate(pi)
    const length=map.d/2
    for(const x of [-2.32,2.32]) {
      c.fillStyle=color
      c.fillRect(x-.074,0,.148,length)
      c.fillStyle="#f2cf8fa0"
      c.fillRect(x-.116,0,.043,length)
      c.fillRect(x+.073,0,.043,length)
      if (style!==5) for(let i=.196;i<length;i+=.41)c.fillRect(x-.037,i,.074,.087)
    }
    if(style===1) {
      mosaic(c,0,length-5.68,1.412,color)
      mosaic(c,-7.4,9,1.7,color)
    } else if(style===4) {
      plum(c,length-5.68)
      c.fillStyle="#e7b88a74"
      for(let j=0;j<13;j++)c.fillRect(-2.2,j*.588+3.66,4.4,.047)
    } else boardwalk(c,length)
    c.restore()
  }
}

function drain(c:Brush,x:number,z:number) {
  c.save()
  c.translate(x,z)
  c.fillStyle="#161c29bf"
  c.beginPath()
  c.arc(0,0,.46,0,2*pi)
  c.fill()
  c.strokeStyle="#6b7b848e"
  c.lineWidth=.031
  for(const r of [.42,.366,.162]) {
    c.beginPath()
    c.arc(0,0,r,0,2*pi)
    c.stroke()
  }
  for(let i=0;i<16;i++) {
    c.rotate(pi/8)
    c.fillStyle="#5865759d"
    c.fillRect(-.033,.21,.067,.109)
  }
  c.restore()
}

function snowTracks(c:Brush,d:number) {
  const random=seeded(438)
  for(const x of [-1.01,1.01]) {
    for(let r=0;r<d/2;r+=.172) {
      c.save()
      c.translate(x-8.1+Math.sin(r*.103)*1.82,d/2-r)
      c.rotate(.187*Math.cos(r*.103))
      if(r>6.4&&r<10.7)c.globalAlpha=Math.max(0,Math.abs(r-8.5)-1)
      c.fillStyle="#7d96b532"
      c.fillRect(-.253,0,.506,.174)
      c.fillStyle=random()>.5 ? "#39507447" : "#4e668037"
      for(const s of [-1,1]) {
        c.save()
        c.rotate(s*.329)
        c.fillRect(s===1?0:-.22,0,.224,.073)
        c.restore()
      }
      c.restore()
    }
  }
}

function stackLines(c:Brush,map:Arena) {
  for(const b of map.solids) {
    if(b.kind!=="block")continue
    c.save()
    c.translate(b.x,b.z)
    if(b.w<b.d)c.rotate(half)
    const w=Math.max(b.w,b.d),d=Math.min(b.w,b.d)
    for(const s of [-1,1]) {
      c.fillStyle="#f7b549bf"
      c.fillRect(-w/2-.278,s*(d/2+.43),w+.557,.077)
      for(let i=0;i<8;i++){
        c.save()
        c.translate((w/2+.075)*s,-1.3+i*.366)
        c.rotate(-.58)
        c.fillRect(s===1?.12:-.862,0,.742,.172)
        c.restore()
      }
    }
    c.restore()
  }
}

export function markings(c:Brush,map:Arena) {
  const {index,d}=map
  if(index===1 || index>=4)return paths(c,map)
  if(index===0)stackLines(c,map)
  if(index===2)snowTracks(c,d)
  if(index===3) {
    for(const s of [-1,1]) {
      for(let i=-3;i<=3;i++)drain(c,2.12*s,(i*6+.755)*s)
      c.fillStyle="#131722ac"
      c.fillRect(s*4.52,-d/2,.29,d)
      c.fillStyle="#798a9e80"
      for(let j=-d/2;j<d/2;j+=.117)c.fillRect(s*4.52,j,.29,.052)
    }
  }
}
