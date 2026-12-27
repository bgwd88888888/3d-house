import { artwork,stages } from '../catalog'
import type { World } from '../combat/model'
import { light, line, oval, pic, type Ctx } from './materials'

function atmosphere(c:Ctx,k:number,time:number,offset:number,low:boolean) {
  const rain=k===0, snow=k===2, petals=k===6
  const n=low?28:rain?148:75
  const col=['#9fc8ff','#ff9743','#faffff','#ff315f','#fff5cb','#fdddff','#ffb2ce','#86f9ff'][k]
  c.save()
  c.fillStyle=col
  for(let i=0;i<n;i++){
    const speed=(i%7)/7+.59
    const rx=i*739+(petals||snow?-97:13)*time*speed-offset*speed*.32
    const x=((rx%1398+1398)%1398)-40
    const ry=i*153+(rain?554:snow||petals?65:-57)*time*speed
    const y=(ry%688+688)%688-39
    c.globalAlpha=.19+i%5*.117
    if(rain) line(c,'#9bc3ff97',1.5,x,y,x-8,y+24)
    else if(k===7) oval(c,x,y,3.2*speed,3.2*speed,col,1)
    else {
      const size=i%3+1
      const drift=Math.sin(time*2+i)
      c.fillRect(Math.round(x+drift*22),Math.round(y),petals?size*3:size+1,petals?drift*6:size)
    }
  }
  if(k===0 && !low) for(let i=0;i<31;i++){
    const a=(time*1.95+i*.11)%1
    c.globalAlpha=.51*(1-a)
    oval(c,((i*613-offset)%1310+1310)%1310,425+i*97%213,a*16,3*a,'#8bb2f9',1.3)
  }
  c.restore()
}

export function backdrop(c:Ctx,w:World,low:boolean){
  const k=artwork[w.stage], img=pic('stage'+k),color=stages[w.stage].color
  const time=w.clock, offset=w.offset
  const back=offset*.139
  const edge=[.583,.635,.618,.638,.607,.61,.66,.615][k]
  const src=Math.round(img.height*edge)
  c.drawImage(img,0,0,img.width,src,-back-8,-8,1416,397)
  const roll=-(offset%1280)
  for(let i=0;i<2;i++){
    c.save()
    c.translate(roll+1280*i,388)
    if(i) {c.translate(1280,0);c.scale(-1,1)}
    c.drawImage(img,0,src,img.width,img.height-src,-1,0,1282,308)
    c.restore()
  }
  c.fillStyle='#060a253e'
  c.fillRect(-10,-10,1300,714)
  const g=c.createLinearGradient(0,0,0,640)
  g.addColorStop(0,'#010923af');g.addColorStop(.24,'#02092600');g.addColorStop(.6,'#12122a10');g.addColorStop(1,'#05061bbd')
  c.fillStyle=g;c.fillRect(0,0,1280,692)
  if(!low){
    c.save()
    c.globalCompositeOperation='lighter';c.globalAlpha=.12+.047*Math.cos(time*2.3)
    light(c,705-back,213,324,color,206)
    c.restore()
  }
  atmosphere(c,k,time,offset,low)
  if(w.finisher || w.overdrive) {
    c.fillStyle=w.finisher?'#090123aa':'#2305424a'
    c.fillRect(0,0,1280,692)
  }
  if(k===4 && w.units.some(u=>u.role==='boss' && u.phase)){
    for(let j=0;j<5;j++){
      const x=((time*335+j*361)%1520)-100,y=(time*533+j*176)%463
      line(c,'#ff8c367a',6,x-72,y-115,x,y)
      light(c,x,y,42,'#ff4218')
    }
  }
}
