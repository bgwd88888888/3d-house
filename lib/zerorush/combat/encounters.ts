import { stages } from '../catalog'
import { alive, clamp, rng, strike, type Hit, type Style, type World } from './model'

export function formation(stage:number,wave:number,n:number,spread:number,row:number){
  const left=77+spread*203,right=702+spread*490
  const flank=wave===2?n%2===0:n%5===3
  const y=9+row*104
  switch(stage){
    case 1: return {x:n%4===3?left:850+spread*345, y:n%2?19+row*21:82+row*21}
    case 2: return {x:Math.floor(n/3)%2?left:right, y:20+(n%3)*42}
    case 3: return {x:(n+wave)%3===0?left:1000+spread*196, y}
    case 4: return {x:n%2?left:right, y:n%4<2?28:96}
    case 5: return {x:n%4===1?left:right, y:n%2?114:7}
    case 6: return {x:n%5===4?left:1162-(n%4)*94, y}
    case 7: return {x:flank!==!!(wave%2)?left:right, y}
    default:return {x:flank?left:right,y}
  }
}

export function environment(w:World,dt:number){
  if(w.setup.mode==='practice' || w.transition)return
  w.hazard-=dt
  if(w.hazard>0)return
  const source=w.units.find(u=>u.role==='boss' && alive(u))??w.units.find(u=>u.ai && u.role!=='prop' && alive(u))
  if(!source)return
  const {x,y}=w.player,dir=x>w.offset+640?-1:1
  const storm=w.stage===6 && source.phase>0
  w.hazard=storm?2.95:5.4+rng(w)*2
  const danger=(style:Style,dx:number,delay:number,damage:number,options:Hit={})=>{
    strike(w,source,style,damage,stages[w.stage].color,{
      x:clamp(x+dx,50,w.arena-50),y,r:96,z:23,depth:57,delay,linger:true,
      push:145,launch:221,high:false,...options
    })
  }
  switch(w.stage){
    case 0:danger('bolt',0,1.12,66,{high:true});break
    case 1:
      for(let i=0;i<3;i++)danger('flame',dir*i*172,1.03+i*.17,58,{r:82,depth:48})
      break
    case 2:
      for(let i=-1;i<=1;i++)danger('spike',i*147,1+i*.15,45,{freeze:.31,r:73,depth:48})
      break
    case 3:
      danger('bolt',0,.85,65,{high:true,r:83})
      danger('bolt',dir*201,1.22,70,{high:true,r:90})
      break
    case 4:
      for(const side of [-1,1])danger('zone',side*91,1.03,46,{r:116,y:side<0?28:96,depth:40,high:true})
      break
    case 5:
      for(let n=0;n<3;n++)danger('vortex',dir*125,.96+n*.29,24,{pull:920,launch:0,r:176,stun:.06})
      break
    case 6:
      for(let i=-1;i<=(storm?3:1);i++)danger('missile',dir*i*143,1+i*.14,55,{high:true,r:70,depth:44})
      break
    case 7:
      danger('rift',0,1.08,64,{r:124,high:true})
      danger('rift',dir*304,1.62,76,{r:117,high:true,depth:94})
      break
  }
}
