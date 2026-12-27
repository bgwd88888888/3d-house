import { stages } from '../catalog'
import { spawnMob } from './campaign'
import { alive, banner, clamp, effect, rng, strike, type Hit, type Style, type Unit, type World } from './model'

function approach(w:World,u:Unit,dt:number,reach:number,speed:number){
  const p=w.player,dx=p.x-u.x,dy=p.y-u.y
  u.face=Math.sign(dx)||u.face
  const sway=u.role==='mob'?Math.sin(u.id*2.1)*19:0
  if(Math.abs(dy+sway)>8) u.y+=clamp(dy+sway,-dt*128,dt*128)
  if(Math.abs(dx)>reach || Math.abs(dy)>46) {
    if(Math.abs(dx)>reach*.78) u.x+=u.face*speed*dt
    u.walk=true
    return false
  }
  return true
}
function mobStrike(w:World,u:Unit) {
  const k=u.kind, bolt=k===1 || k===4, sorcery=k===3
  const speed=u.elite?.78:1
  const h:Hit={x:u.x+u.face*65,delay:(u.elite?.36:.5),depth:38,stun:.135,push:99}
  u.action++
  if(bolt){
    strike(w,u,'plasma',36,'#ff7136',{...h,r:29,dx:u.face*(k===1?576:768),life:1.55})
  }else if(sorcery){
    strike(w,u,'zone',48,'#f86afb',{...h,x:w.player.x,y:w.player.y,r:103,z:25,delay:.84,depth:53,launch:180})
  }else {
    const type:Style=k===2?'claw':k===5 || k===6?'cut':k===7?'slam':'jab'
    strike(w,u,type,44,'#ff6545',{...h,r:k===7?135:91,delay:(k===5?.27:.48)*speed,launch:u.elite?255:0})
  }
  u.pose=2;u.poseTime=sorcery?.81:h.delay!
  u.recovery=(1.35+rng(w)*.78)*speed
}
function phase(w:World,u:Unit){
  const fraction=u.hp/u.max,k=u.kind
  const twin=k===3 || k===9
  const step=k===5?(fraction<.33?2:fraction<.68?1:0):twin?Number(!w.units.some(v=>v!==u && v.role==='boss' && alive(v))):Number(fraction<.5)
  if(step<=u.phase) return
  u.phase=step
  u.power*=1.21
  w.shake=10;w.sounds.add('warn')
  effect(w,'break',u,117,stages[w.stage].color,182,.53)
  if(k===2){
    for(const d of [-1,1,2]){
      const m=spawnMob(w,2,u.x+d*165,39+rng(w)*63)
      m.skin=10;m.height=114
    }
  }
  if(k===5){
    if(step===2){u.skin=8;u.height=315}
    else u.height=284
  }
  banner(w,k===5?(step===1?'时间主宰':'世界终焉'):twin?'吞噬同源':k===4?'甲板崩解':k===2?'幻影分裂':k===1?'核心过载':'狂暴', 'PHASE 0'+(step+1),1.1)
}
const danger='#ff5149'
function bossStrike(w:World,u:Unit){
  const p=w.player,dir=u.face,k=u.kind,n=u.pattern++%3,angry=u.phase>0
  const wind=angry?.49:.69
  u.action++
  u.pose=2;u.poseTime=wind
  u.recovery=wind+(angry?1.02:1.31)
  const add=(type:Style,power:number,options:Hit={},color=danger)=>strike(w,u,type,power,color,{
    delay:wind,r:147,z:80,depth:72,stun:.24,push:290,...options
  })
  const row=(type:Style,count:number,space:number,damage:number,high=false)=>{
    for(let j=0;j<count;j++){
      add(type,damage,{x:p.x+(j-(count-1)*.5)*space,y:p.y,z:20,r:80,depth:64,delay:wind+.121*j,launch:241,high})
    }
  }
  const rush=(reps:number)=>{
    for(let j=0;j<reps;j++){
      const side=dir*(j%2===0?1:-1)
      add('charge',125,{x:u.x+dir*205,r:294,dir:side,push:545,launch:365,delay:wind+j*.46,depth:50})
    }
    u.recovery+=.41*(reps-1)
  }
  if(k===0){
    if(n===0) rush(1)
    if(n===1) for(let i=0;i<4;i++) add('sweep',64,{r:258,depth:91,delay:wind+i*.16})
    if(n===2) add('slam',182,{r:248,x:u.x+dir*125,launch:482})
  }else if(k===1){
    if(n===0) row('flame',5,169,113)
    else if(n===1) add('beam',178,{r:544,x:u.x+dir*503,depth:42})
    else for(const d of [-1,1]) add('slam',162,{x:u.x+d*171,launch:447,r:208})
  }else if(k===2){
    if(n===1) row('spike',5,130,93)
    else if(n===0) rush(angry?3:2)
    else add('ice',127,{x:u.x+dir*149,r:251,freeze:.68})
  }else if(k===3){
    if(n===1) rush(1)
    else add('cut',169,{x:u.x+dir*141,r:233,high:true,launch:358})
  }else if(k===9){
    if(n===2) add('vortex',93,{x:p.x,y:p.y,pull:962,r:274})
    else row('rift',3,201,87,true)
  }else if(k===4){
    if(n===0) add('wave',174,{x:u.x+dir*70,dx:dir*960,life:1.4,r:94,depth:78})
    if(n===1) row('missile',6,124,103,true)
    if(n===2) add('sweep',168,{r:343,launch:436})
  }else if(k===5){
    if(n===0) row('rift',5,218,101,true)
    if(n===1) add('sweep',192,{x:u.x+dir*130,r:322,depth:97})
    if(n===2){
      const style:Style=(['fist','cross','missile','bolt'] as const)[p.kind]
      for(let i=0;i<(angry?4:2);i++){
        add(style,95,{x:p.x+(i%2===0?-60:60),y:p.y,r:126,high:true,delay:wind+i*.215})
      }
      effect(w,'shadow',{x:p.x+154,y:p.y},0,'#fc65fa',1,wind+.45,-1,p,7)
    }
  }else if(k===6){
    if(n===1) row('bolt',3,229,153,true)
    else {
      add('slam',171,{x:u.x+dir*120,r:178,launch:420})
      for(const side of [-1,1]) add('wave',98,{r:58,z:6,dx:side*726,dir:side,depth:126,life:1.55,delay:wind+.2})
    }
  }else{
    if(n===1) rush(1)
    else {
      add('vortex',59,{x:u.x,y:u.y,r:468,depth:119,pull:1200})
      add('upper',181,{x:u.x+dir*133,r:176,delay:wind+.45,launch:516})
    }
  }
}
export function opponents(w:World,u:Unit,dt:number){
  const boss=u.role==='boss'
  if(boss) phase(w,u)
  if((w.setup.mode==='practice' && w.setup.passive) || u.stun || u.freeze || u.recovery) return
  u.think-=dt
  const dist=boss?(u.kind===9?559:u.pattern%3===0?386:217):[116,530,125,611,470,137,142,132][u.kind]
  const speed=boss?(u.phase?238:182):139+(u.id%6)*20
  if(!approach(w,u,dt,dist,speed) || u.think>0) return
  if(boss) bossStrike(w,u)
  else mobStrike(w,u)
}
