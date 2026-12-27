import { heroes } from '../catalog'
import { clamp, duel, effect, nearest, strike, type Hit, type Style, type Unit, type World } from './model'

export const skillCooldown = [
  [0,1.5,2.5,4,5.5], [0,1.3,2.8,4.2,5.4], [0,1.8,2.7,4.6,6], [0,2,3,4.5,5.5]
]
const basicTime = [.205,.176,.113,.245]
export function costFree(w:World, u:Unit){
  return u.assist.instant || (!u.ai && w.overdrive>0)
}
export function awakened(w:World,u:Unit){
  return u.meter[u.kind]>=100 || u.assist.infinite || (!u.ai && w.overdrive>0)
}
export function available(w:World,u:Unit,i:number) {
  if(i===5) return awakened(w,u)
  return i===0 || costFree(w,u) || u.cooldown[u.kind][i]<=0
}
const normalColor = ['#ff6c21','#c27bff','#ffde59','#62edff']
export function cast(w:World,u:Unit,i:number):boolean {
  if(!available(w,u,i) || u.stun || u.freeze || u.dash || u.cancel || (!i && u.recovery)) return false
  const k=u.kind, target=nearest(w,u)
  const x=u.x, y=u.y
  if(target && Math.abs(target.x-x)>3) u.face=Math.sign(target.x-x)
  const dir=u.face
  const range=target?Math.abs(target.x-x):500
  const px=target?.x??clamp(x+dir*230,40,w.arena-40), py=target?.y??y
  const color=normalColor[k]
  const speed=u.assist.speed*(!u.ai && w.combo>=50 && !duel(w)?1.2:1)
  const multi=(style:Style,n:number,gap:number,power:number,data:Hit,delay=0)=>{
    for(let j=0;j<n;j++) strike(w,u,style,power,color,{...data,delay:delay+j*gap})
  }
  u.action++
  u.guarding=false
  u.recovery=(i===5?1.22:i?.48:basicTime[k])/speed
  u.cancel=(i===5?.95:i?.17:.05)/speed
  u.skill=i
  u.poseDuration=u.poseTime=u.recovery
  u.pose= i===5?11:u.z>10?9:[5,7,6,5,7][i]
  if(i && i<5) u.cooldown[k][i]=costFree(w,u)?0:skillCooldown[k][i]*(duel(w)?1.45:1)
  if(i>0 && !u.ai){
    w.title=heroes[k].moves[i]
    w.titleTime=.85
  }
  if(i===5) {
    if(!u.assist.infinite && !(w.overdrive && !u.ai)) u.meter[k]=0
    u.invuln=1.38
    w.sounds.add('special')
    w.finisher={who:u,time:1.4,hero:k}
    w.shake=8
    const type:Style=(['fist','cross','drop','star'] as const)[k]
    for(let j=0;j<12;j++){
      const tx=w.offset+90+((j*397)%1100)
      strike(w,u,type,duel(w)?21:46,color,{x:tx,y:60,r:duel(w)?230:480,depth:200,high:true,launch:j%4===0?270:0,stun:.14,
        z:100,delay:.3+j*.079,ultimate:true,linger:true,life:.125})
    }
    strike(w,u,(['slam','rift','beam','star'] as const)[k],
      duel(w)?145:320,color,{x:w.offset+640,y:65,r:duel(w)?670:1500,z:100,depth:200,high:true,delay:1.28,launch:495,push:400,stun:.42,ultimate:true,linger:true})
    return true
  }
  w.sounds.add(i?'launch':(['punch','blade','shot','magic'] as const)[k])
  if(!i){
    const count=[7,9,5,4][k]
    u.chain=(u.chainTime?u.chain:0)%count+1; u.chainTime=.68
    const end=u.chain===count
    if(!u.z) u.pose=end?7:k<2?5+u.chain%2:5
    if(k<2){
      if(range>84) u.push=dir*Math.min((range-80)*6,405)
      const style=k===0?(end?'fist':'jab'):(end?'cross':'cut')
      strike(w,u,style,end?91:k===0?40:31,color,{x:x+dir*92,r:k===0?102:127,depth:62,delay:.038/speed,launch:end?348:0,push:end?445:44,stun:end?.3:.125})
      if(k===1 && end) strike(w,u,'wave',47,color,{x:x+dir*75,dx:dir*1040,life:.75,pierce:true,depth:64,r:53})
    } else {
      const shot=k===2
      strike(w,u,shot?'bullet':'orb',end?shot?29:62:shot?17:42,color,{x:x+dir*58,r:shot?32:48,depth:shot?37:52,
        dx:dir*(shot?1430:830),target,tracking:!shot,pierce:shot||end,life:1.42,push:end?160:12,stun:.073})
      if(shot && u.chain%2===0) strike(w,u,'bullet',8,'#73eaff',{x:x-dir*50,z:135,dx:dir*1280,r:32,depth:43,life:1.24,stun:.045,extra:true,target,tracking:true})
    }
    return true
  }
  const splash={r:176,depth:96,high:true}
  const focus={x:px,y:py,z:52,...splash}
  if(k===0){
    if(i===1){
      u.push=dir*1740; u.invuln=.19
      multi('fist',3,.068,52,{x:x+dir*90,lock:true,r:150,depth:78,launch:157,push:605})
    } else if(i===2){
      strike(w,u,'slam',94,color,{...splash,r:245,launch:380,push:160,delay:.13})
      for(const s of [-1,1]) for(let j=1;j<=3;j++) strike(w,u,'flame',62,color,{x:x+s*j*140,r:110,z:10,high:true,depth:96,delay:.14+j*.085,launch:284})
    } else if(i===3){
      u.poseDuration=u.poseTime=u.recovery=.82/speed
      multi('jab',14,.047,21,{x:x+dir*125,r:168,depth:89,lock:true,push:25,stun:.11,high:true})
      strike(w,u,'fist',76,color,{...splash,x:x+dir*136,lock:true,push:550,launch:280,delay:.68})
    } else {
      u.vz=635; u.invuln=.36
      multi('upper',4,.105,79,{...splash,launch:556,lock:true,push:45})
    }
  }
  if(k===1){
    if(i===1){
      const d=clamp(range+85,230,435), to=clamp(x+dir*d,48,w.arena-48)
      effect(w,'shadow',u,u.z,color,1,.25,dir,u,7)
      u.x=to; u.invuln=.23; u.blink=.23
      const h={x:(x+to)*.5,r:d/2+62,depth:93,push:60,linger:true}
      strike(w,u,'rift',65,color,h)
      strike(w,u,'cross',75,'#e6a5ff',{...h,delay:.245,launch:251})
      if(target) u.face=Math.sign(px-to)||dir
    } else if(i===2){
      multi('gust',7,.089,34,{...splash,r:260,depth:120,pull:715,launch:212,lock:true})
    } else if(i===3){
      for(let j=0;j<6;j++) strike(w,u,'ghost',48,color,{...focus,x:px+(j%2?54:-54),dir:j%2?-1:1,target,tracking:true,delay:.085*j,launch:156,linger:true})
    } else {
      u.pose=4; u.invuln=.21
      strike(w,u,'wave',313,color,{x:x+dir*50,r:157,dx:dir*1980,life:.86,high:true,depth:132,delay:.235,pierce:true,push:490,launch:385})
    }
  }
  if(k===2){
    if(i===1){
      for(let j=-1;j<=1;j++) strike(w,u,'bomb',72,color,{...focus,x:px+j*135,delay:.24+.065*j,push:210,launch:315,linger:true})
    } else if(i===2){
      multi('beam',6,.061,45,{x:x+dir*590,r:650,depth:70,push:61,high:true},.16)
    } else if(i===3){
      const enemies=w.units.filter(v=>v.hp>0 && v.ai!==u.ai && v.role!=='prop')
      for(let j=0;j<10;j++){
        const mark=enemies[j%enemies.length]||target
        strike(w,u,'missile',38,color,{...focus,x:mark?.x??px,y:mark?.y??py,target:mark,tracking:true,linger:true,delay:.32+j*.094,push:68,launch:142})
      }
    } else {
      w.effects=w.effects.filter(e=>e.type!=='decoy' || e.unit!==u)
      w.hits=w.hits.filter(s=>s.owner!==u || s.style!=='plasma' || s.time>0)
      for(const s of [-1,1]){
        const pad=clamp(x+s*150,55,w.arena-55)
        effect(w,'decoy',{x:pad,y},0,color,1,7,dir,u)
        multi('plasma',12,.57,25,{x:pad,y,z:84,r:30,depth:49,life:1.38,dx:dir*1000,tracking:true,linger:true,extra:true,stun:.05},.12)
      }
    }
  }
  if(k===3){
    if(i===1){
      strike(w,u,'ice',90,color,{...splash,r:318,depth:138,freeze:duel(w)?.44:1.2})
      strike(w,u,'shatter',99,color,{...splash,r:327,depth:138,delay:.46,launch:225,linger:true})
    } else if(i===2){
      multi('vortex',10,.104,19,{...focus,r:duel(w)?295:815,depth:160,pull:duel(w)?470:1610,stun:.073,linger:true})
    } else if(i===3){
      multi('bolt',6,.155,47,{...focus,tracking:true,target,linger:true,launch:178},.14)
    } else {
      for(let j=0;j<5;j++) strike(w,u,'meteor',86,'#82cfff',{...focus,x:px+([0,-175,152,-75,90][j]),delay:.37+j*.11,launch:359,push:114,linger:true})
    }
    strike(w,u,'orb',29,'#b7fff4',{dx:dir*810,r:51,depth:62,target,tracking:true,life:1.25,delay:.22,linger:true,extra:true})
  }
  return true
}
