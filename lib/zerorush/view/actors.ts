import { pose } from './poses'
import { gear } from './gear'
import frames from '../art/frames.json'
import { heroes } from '../catalog'
import type { Unit, World } from '../combat/model'
import { label, light, line, oval, pic, poly, type Ctx } from './materials'

const db:Record<string,number[][]>=frames
const anchor=[
  [.51,.51,.49,.5,.51,.36,.47,.48,.5,.48,.5,.5],
  [.68,.57,.55,.54,.58,.42,.58,.44,.52,.51,.56,.55],
  [.36,.56,.5,.53,.54,.32,.39,.31,.44,.38,.42,.51],
  [.51,.58,.56,.56,.55,.46,.52,.44,.51,.45,.49,.53]
]
export const floor=(u:{y:number})=>404+u.y*.93
const sheetBoss=[0,0,0,1,1,1,4,4,4,5]
const sheetMob=[2,2,2,3,3,3,5,5]
const rowMob=[0,1,2,0,1,2,0,1]
const rowBoss=[0,1,2,0,1,2,0,1,2,2]
export const bossPic=(k:number)=>({name:'foes'+sheetBoss[k],row:rowBoss[k]*4})
function sheet(u:Unit){
  if(u.role==='hero')return {name:'hero'+u.kind,row:0}
  if(u.role==='boss')return bossPic(u.skin)
  if(u.skin===10)return bossPic(2)
  return {name:'foes'+sheetMob[u.kind],row:rowMob[u.kind]*4}
}
export function sprite(c:Ctx,u:Unit,frame:number,aspect:number){
  const {name,row}=sheet(u), list=db[name]
  const [sx,sy,width,height]=list[row+frame]
  const hero=u.role==='hero'
  const scale=u.height/list[row][3]
  const pivot=hero?anchor[u.kind][frame]:frame===3?.38:.5
  const hover=hero && u.kind===3 || (u.role==='mob' && (u.kind===3 || u.kind===4))
  const bob=hover?-10+Math.sin(u.age*4)*6:u.walk?-Math.abs(Math.sin(u.age*13))*6:0
  const breathe=(!frame && !u.stun && !u.z)?Math.sin(u.age*4+u.id)*.016:0
  const h=Math.round(scale*height*(1+breathe)),w=Math.round(scale*width*aspect)
  c.drawImage(pic(name),sx,sy,width,height,Math.round(-pivot*w),Math.round(-h+bob),w,h)
}
function targetMark(c:Ctx,u:Unit){
  const col=u.ai?'#ff5671':'#6fffee'
  c.save()
  c.translate(0,-u.height-29+Math.sin(u.age*6)*3)
  poly(c,'#0c0b23',-14,0,14,0,0,16)
  poly(c,col,-10,2,10,2,0,12)
  label(c,u.ai?'CPU':'1P',0,-10,18,col)
  c.restore()
}
function crate(c:Ctx,u:Unit){
  gear(c,u.kind,0,-42,u.kind===1?90:60,84)
}
function orbit(c:Ctx,u:Unit,t:number,color:string){
  for(let i=0;i<2;i++){
    const x=-70-i*19+Math.cos(t*3+i)*8,y=-115-i*37+Math.sin(t*3+i)*9
    gear(c,5,x,y,49,36)
    light(c,x+21,y+2,8,color,5)
  }
}
export function actor(c:Ctx,w:World,u:Unit,aspect:number,low:boolean){
  const x=Math.round(u.x), foot=floor(u),y=Math.round(foot-u.z)
  if(x<w.offset-240 || x>w.offset+1510) return
  const hero=u.role==='hero',boss=u.role==='boss'
  const color=hero?(u.ai?'#ff4d64':heroes[u.kind].color):'#ff6049'
  c.save()
  if(!u.hp) c.globalAlpha=Math.min(1,u.dead*2.6)
  oval(c,x,foot,u.height*.37,12,'#06051ba9')
  if(hero || boss){
    oval(c,x,foot,u.height*.41,13,color+'44',2)
    if(hero && !u.ai) oval(c,x,foot,u.height*.36,10,'#66fff091',2)
    if(!low){c.save();c.globalAlpha*=.44;light(c,x,y-u.height*.4,u.height*.64,color);c.restore()}
  }
  c.translate(x,y)
  c.scale(aspect,1)
  if(u.role==='prop'){crate(c,u);c.restore();return}
  if(hero && u.hp) targetMark(c,u)
  if(!hero && !boss && u.hp && (u.hp<u.max || u.elite)){
    const width=u.elite?81:55
    c.fillStyle='#070c21';c.fillRect(-width/2-2,-u.height-13,width+4,9)
    c.fillStyle=u.elite?'#ffbf3e':'#ff525e';c.fillRect(-width/2,-u.height-11,width*u.hp/u.max,5)
    if(u.elite) label(c,'◆',-width/2-9,-u.height-8,14,'#ffd274')
  }
  c.scale(u.face,1)
  if(!u.hp) c.rotate(-Math.min(1.2,(boss?1-u.dead:.45-u.dead)*2.7))
  else if(u.flash) c.translate(-6,0)
  if(hero && u.kind===2) orbit(c,u,w.clock,'#ffe576')
  const f=pose(u)
  if(u.skin===10)c.globalAlpha=.65
  if(u.invuln && !u.dash && !w.finisher) c.globalAlpha*=.87
  sprite(c,u,f,1)
  if(u.flash || u.freeze || (hero && u.invuln && !low)){
    c.save();c.globalAlpha*=u.flash?.78:.24;c.globalCompositeOperation='lighter'
    sprite(c,u,f,1);c.restore()
  }
  if(u.freeze){
    poly(c,'#78ecff89',-50,0,-71,-95,-43,-69,-38,-136,-10,-105,4,-184,21,-104,62,-157,54,0)
    line(c,'#efffff',4,-71,-95,-48,-69,-38,-136)
  }
  if(u.guarding || u.shield || (u.assist.god && hero)){
    c.save()
    c.globalAlpha*=u.shield?.51:u.guarding?.34:.19
    gear(c,7,0,-85,240,267)
    c.restore()
    oval(c,0,-85,94,106,'#8be9ff99',2)
    if(u.guarding){
      line(c,'#b8ffff',4,42,-166,83,-133,83,-61,48,-12)
      gear(c,8,76,-75,47,56)
    }
  }
  if(hero && w.combo>=100 && !u.ai){
    for(let j=0;j<7;j++){
      const t=(u.age*1.3+j*.235)%1
      c.fillStyle=w.overdrive?'#ffda42':color
      c.fillRect(-47+j*16,-180*t,4,9*(1-t))
    }
  }
  c.restore()
}
