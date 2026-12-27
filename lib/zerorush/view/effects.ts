import { gear } from './gear'
import { spell } from './spells'
import type { Strike, Vfx, World } from '../combat/model'
import { floor, sprite } from './actors'
import { light, line, oval, poly, tau, type Ctx } from './materials'

function scatter(c:Ctx,seed:number,n:number,r:number,t:number,color:string){
  for(let i=0;i<n;i++){
    const a=seed*.32+i*2.39,l=r*(.46+(i*13%9)*.07)
    const x=Math.cos(a)*l,y=Math.sin(a)*l
    line(c,i%3?color:'#fffbd8',2+i%4,x*t,y*t+24*t*t,x*(t+.19),y*(t+.19)+24*t*t)
  }
}
function blade(c:Ctx,r:number,t:number,color:string,ang:number){
  c.save()
  c.rotate(ang)
  const dx=r*(.44+t*.31),width=r*.21*(1-t)
  c.beginPath();c.moveTo(-r,-r*.18)
  c.bezierCurveTo(-dx,r*.42,dx,r*.51,r,-r*.34)
  c.bezierCurveTo(dx,r*.47+width,-dx,r*.54+width,-r,-r*.18)
  c.fillStyle=color;c.fill()
  c.strokeStyle='#fff';c.lineWidth=2+t*2;c.stroke()
  line(c,'#ffffffaa',3,-r*.55,r*.36,r*.11,r*.47,dx,r*.34)
  c.restore()
}
function lightning(c:Ctx,height:number,seed:number,color:string){
  const coords=[0,0]
  for(let i=1;i<14;i++)coords.push((i%2?-1:1)*(6+(i*37+seed)%42),-i*height/13)
  line(c,color+'74',22,...coords)
  line(c,color,12,...coords);line(c,'#efffff',4,...coords)
}
function impact(c:Ctx,r:number,color:string,t:number){
  c.rotate(t*.42)
  for(let i=0;i<7;i++){
    c.rotate(tau/7)
    const l=r*(i%2===0?1.05:.48)*(1-t*.71)
    poly(c,color,-5,0,0,-l,8,0,0,l*.28)
  }
  light(c,0,0,r*.77,color)
  poly(c,'#fffef6',-r*.58,0,-6,-4,3,-r*.47,5,-6,r*.9,0,6,5,0,r*.42,-4,4)
}
export function paintHit(c:Ctx,s:Strike){
  const x=s.x,y=floor(s),color=s.color
  if(s.delay>0){
    const progress=1-s.delay/s.wind
    if(s.owner.ai && s.delay<1.05 && (!s.ultimate || s.wind>1.2)){
      const radius=Math.min(s.r,640),h=13+s.depth*.25
      oval(c,x,y,radius,h,'#f32a4544')
      oval(c,x,y,radius,h,'#ff5556',2)
      oval(c,x,y,radius*progress,h*progress,'#ff445272')
      if(s.r<276 && s.owner.role!=='mob'){
        poly(c,'#ff4548',x-14,y-68,x+14,y-68,x,y-51)
        line(c,'#fff',3,x-8,y-66,x,y-56,x+8,y-66)
      }
    }
    const incoming=['bomb','missile','meteor','star','drop'].includes(s.style)
    if(incoming && s.delay<.36){
      const py=y-s.delay*1480
      const px=x+(s.style==='meteor'?s.delay*640:s.style==='bomb'?-s.dir*s.delay*510:0)
      line(c,color+'9b',15,px,py,px+(px-x)*.42,py-133)
      light(c,px,py,52,color)
      if(s.style==='missile'){
        c.save();c.translate(px,py);c.rotate(Math.PI/2)
        gear(c,6,0,0,92,40)
        c.restore()
      }else oval(c,px,py,10,20,'#fff')
    }
    return
  }
  if(!s.dx) return
  c.save();c.translate(x,y-s.z);c.scale(Math.sign(s.dx),1)
  if(s.style==='wave'){
    light(c,0,0,79,color,147)
    blade(c,s.r*1.11,.23,color,-1.53)
    line(c,'#fff',6,-105,0,40,0)
  }else if(s.style==='bullet'){
    poly(c,color,-78,-2,8,-6,33,0,9,4,-65,1)
    line(c,'#fff8db',3,-50,0,23,0)
  }else{
    light(c,0,0,57,color,37);oval(c,0,0,14,12,'#fff')
    for(let j=0;j<3;j++)line(c,color,2,-60,Math.sin(12*s.time+j*2)*18,-21,5,5,0)
  }
  c.restore()
}

export function paintEffect(c:Ctx,e:Vfx,aspect:number,low:boolean){
  const t=e.age/e.life, u=1-t, r=e.size, color=e.color
  const type=e.type
  c.save()
  c.translate(e.x,floor(e)-e.z)
  c.scale(e.dir,1)
  c.globalAlpha=Math.min(1,u*1.62)
  if(['jab','beam','gust','vortex','ghost','cut','missile'].includes(type)) c.globalAlpha*=.68
  if(type==='shadow' && e.unit){
    c.globalAlpha=.55*u
    sprite(c,e.unit,e.frame??7,aspect)
    c.globalCompositeOperation='lighter'
    light(c,0,-78,95,e.color)
  }else if(type==='decoy'){
    const firing=e.age>=.12 && (e.age-.12)%.57<.124
    c.scale(aspect,1)
    oval(c,0,-6,52,10,'#090820a6')
    gear(c,firing?4:3,firing?7:0,-41,firing?125:111,88)
    if(firing) light(c,62,-45,34,'#ffb53d')
  }else if(type==='crack'){
    for(let i=0;i<10;i++){
      const a=i*.628,dx=Math.cos(a)*r,dy=Math.sin(a)*r*.27
      line(c,color+'94',3,0,0,dx*.28,dy*.45,dx*.59,dy*.42,dx,dy)
    }
  }else if(type==='dust'){
    for(let i=-2;i<3;i++)oval(c,i*r*t*.76,-i*i*t*6,14*u,9*u,'#ddf2ff88')
  }else {
    c.globalCompositeOperation='lighter'
    if(!low && spell(c,e,t)){
      c.restore()
      return
    }
    switch(type){
      case 'impact':
        c.globalAlpha*=.64;impact(c,r,color,t)
        if(!low)scatter(c,e.seed,6,r*1.34,t,color)
        break
      case 'cut': case 'claw': case 'cross': case 'ghost': case 'sweep':
        blade(c,r*1.05,t,color,(e.seed%2?-.51:.38)-.8*t)
        if(type!=='cut')blade(c,r*1.2,t,color,.56+.21*t)
        if(type==='claw')blade(c,r*.94,t,color,-.27)
        light(c,0,0,r*.87,color,28)
        break
      case 'fist': case 'jab': case 'charge': case 'dash': case 'rift':
        if(type==='jab')c.translate((e.seed%5)*13-33,(e.seed%8)*9-40)
        if(type==='rift')c.rotate((e.seed%5-2)*.2)
        for(let i=0;i<6;i++){
          const yy=i*9-23
          poly(c,i===2?'#ffffff':color+'ac',-r*(.4+(i*13%7)*.18),yy, r*(.62+t*.27),yy-6, r,yy-3,r*.68,yy+4)
        }
        light(c,r*.44,0,r*.71,color,42)
        if(type==='fist'||type==='charge') oval(c,r*.33,0,31+t*33,45+60*t,color,9*u)
        break
      case 'upper': case 'gust': case 'vortex':
        c.translate(0,-34)
        if(type==='vortex'){c.globalCompositeOperation='source-over';oval(c,0,0,68,68,'#090022');c.globalCompositeOperation='lighter'}
        c.rotate(e.age*13)
        for(let i=0;i<4;i++){
          c.rotate(tau/4)
          const size=r*(.58+t*.31)
          blade(c,size,t,color,i*.16)
        }
        if(!low)scatter(c,e.seed,10,r,.9-t*.8,color)
        break
      case 'bolt':case 'beam':case 'drop':case 'gate':
        if(type==='bolt'){lightning(c,620,e.seed,color);light(c,0,0,95,color,35)}
        else if(type==='beam'){
          light(c,0,0,r,color,90)
          line(c,color+'7a',92*u,-r,0,r,0);line(c,color,55*u,-r,0,r,0);line(c,'#fff',26*u,-r,0,r,0)
        }else{
          const h=type==='gate'?Math.min(237,r*1.5):660
          if(type==='gate') c.globalAlpha*=.48
          line(c,color+'72',109*u,0,0,0,-h)
          line(c,color,45*u,0,0,0,-h)
          line(c,'#fff',23*u,0,0,0,-h)
          oval(c,0,0,r*(.36+t*.64),r*.24,color,4)
        }
        break
      case 'ice':case 'shatter':case 'spike':case 'flame':
        c.translate(0,e.z)
        for(let i=0;i<9;i++){
          const x=r*(i-4)*.205, h=(124+(i*71)%119)*(1-t*.67)
          poly(c,color+'9c',x-43,0,x-20,-h*.48,x+x*.18,-h,x+34,0)
          line(c,'#ffffffb1',4,x-20,-4,x-15,-h*.53,x+x*.18,-h)
        }
        light(c,0,0,r,color,69)
        break
      case 'parry':case 'ward':
        oval(c,47,0,r*.35,r,color,4);scatter(c,e.seed,12,r,t,color)
        break
      default:{
        const a=(.38+Math.sin(t*1.7)*.65)*r
        if(type==='star' || type==='meteor'){
          oval(c,0,-94*u,a*.49,a*.49,color+'76',11)
          light(c,0,-94*u,a*.66,'#a7ebff')
        }
        light(c,0,0,r*.9,color,r*.64)
        oval(c,0,e.z*.63,a,a*.26,color,9*u)
        scatter(c,e.seed,low?8:19,a*1.48,t,color)
        if(type==='boom'||type==='missile'||type==='bomb') impact(c,r*.8,'#ffa946',t)
      }
    }
  }
  c.restore()
}

export function numbers(c:Ctx,w:World,aspect:number){
  c.save()
  const zoom=Math.min(1.48,aspect)
  c.scale(zoom,1)
  c.textAlign='center';c.textBaseline='middle';c.lineJoin='round'
  const placed:{x:number,y:number,half:number}[]=[]
  for(const n of w.pops){
    const t=n.age/.63,x=(n.x+n.dx*(.31+t))/zoom,y=Math.max(148,floor(n)-n.z-72*Math.sin(t*2)-29*t)
    const size=Math.round((n.big?31:23)*(1+.27*Math.sin(Math.min(1,t*5)*Math.PI)))
    const half=n.value.length*size*.275
    if(/^[0-9]/.test(n.value) && placed.some(p=>Math.abs(x-p.x)<half+p.half && Math.abs(y-p.y)<size*.83))continue
    placed.push({x,y,half})
    c.font='italic 1000 '+size+'px Arial, "PingFang SC", sans-serif'
    c.globalAlpha=Math.min(1,(1-t)*3)
    c.strokeStyle='#1c1028';c.lineWidth=n.big?6:4;c.strokeText(n.value,x,y)
    c.fillStyle=n.color;c.fillText(n.value,x,y)
  }
  c.restore()
}
