import { heroes } from '../catalog'
import { alive, banner, clamp, duel, effect, nearest, pop, rng, strike, type Strike, type Unit, type World } from './model'

const numberFmt = new Intl.NumberFormat('en-US')
export function combo(w:World,amount:number){
  const before=w.combo
  w.combo+=amount
  w.best=Math.max(w.combo,w.best)
  w.comboTime=duel(w)?1.4:4.5
  if(duel(w)) return
  if(Math.floor(w.combo/999)>Math.floor(before/999)){
    w.overdrive=10
    banner(w,'时空超载','10 秒无敌 · 无限觉醒')
    w.sounds.add('special')
  } else if(before<500 && w.combo>=500) {
    w.frenzy=14; banner(w,'暴走','伤害提升 · 攻速爆发')
  }
}
function kill(w:World,v:Unit,s:Strike) {
  const boss=v.role==='boss'
  v.hp=0; v.dead=boss?1:.44; v.vz=boss?156:413; v.push=s.dir*(boss?180:520)
  effect(w,'boom',v,v.height*.54,s.color,boss?218:86,boss?.68:.38)
  if(v.role==='prop'){
    w.sounds.add('boom')
    strike(w,w.player,'bomb',143,'#ff9131',{x:v.x,y:v.y,r:212,high:true,depth:104,launch:423,delay:.1,linger:true,extra:true})
  } else if(v.ai && !duel(w)){
    w.killed++; w.killsHere++
    if(s.kind===1) w.player.cooldown[1][1]=0
    if(boss){
      w.sounds.add('boom')
      w.shake=14; w.slowmo=.46
    }
  }
}

function block(w:World,v:Unit,s:Strike) {
  const a=s.owner
  if(!v.guarding || v.guardBreak || v.stun || (a.x-v.x)*v.face < -35) return false
  if(v.parry && !s.ultimate){
    v.invuln=.31; v.parry=0
    if(a.role==='hero'||a.role==='mob') {
      a.stun=.38; a.cancel=0; a.recovery=0; a.action++
    }
    v.meter[v.kind]=Math.min(100,v.meter[v.kind]+14)
    pop(w,v,v.height+15,'完美格挡','#6effed',true)
    w.sounds.add('parry')
    effect(w,'parry',v,84,'#77fffe',112,.36,v.face)
    w.hitstop=.047
    return true
  }
  v.armor-=s.amount*.23+2
  v.strain=1.1
  if(v.armor>0) {
    v.push=s.dir*68
    effect(w,'ward',v,69,'#64dfff',78,.18,v.face)
    w.sounds.add('parry')
    return true
  }
  v.guardBreak=1.3; v.guarding=false; v.stun=.64; v.armor=0
  w.sounds.add('break'); pop(w,v,v.height+14,'破防','#ffb731',true)
  return false
}

function impact(w:World,v:Unit,s:Strike) {
  const a=s.owner
  if(v.invuln || v.shield || v.assist.god || (!v.ai && w.overdrive>0)) {
    if(v.dash && v.evade && a.ai!==v.ai){
      v.evade=0
      pop(w,v,v.height+12,'极限闪避','#61fbed',true)
      v.meter[v.kind]=Math.min(100,v.meter[v.kind]+9)
      v.dashes=Math.min(3,v.dashes+1)
      w.sounds.add('parry')
    }
    return
  }
  if(block(w,v,s)) return
  const pk=duel(w), hero=a.role==='hero', boss=v.role==='boss'
  const crit=hero && (rng(w)<(pk?.115:.32) || (!a.ai && w.overdrive>0))
  const armored=boss && v.armor>0
  let dmg=s.amount*a.power*(crit?(pk?1.24:1.58):1)
  if(!a.ai && !pk) dmg*=(w.frenzy?1.32:1)*(w.combo>=100?1.1:1)
  if(pk) dmg*=s.ultimate?.53: s.kind>=2?.32:.37
  if(armored) dmg*=.83
  if(boss && !armored) dmg*=1.32
  if(a.assist.lethal) dmg=v.hp
  const locked=w.setup.mode==='practice' && w.setup.immortal && v.ai
  const dealt=locked?dmg:Math.min(dmg,v.hp)
  const displayed=Math.round(pk?dealt:dealt*(v.ai?12973:1543))
  if(!locked) v.hp-=dealt
  if(v.role==='hero'){
    v.meter[v.kind]=Math.min(100,v.meter[v.kind]+dmg*.036)
    if(v.kind===3 && !v.shieldCD) {v.shield=.34; v.shieldCD=pk?9:5}
    if(v.stunnedFor>.89 && !v.invuln){
      v.stun=0; v.freeze=0; v.invuln=.32; v.stunnedFor=0; v.vz=0
      pop(w,v,v.height,'脱身','#7bffd8')
    }
  }
  if(hero && !s.ultimate && !s.extra) a.meter[s.kind]=Math.min(100,a.meter[s.kind]+Math.min(pk?4:2.6,dmg*(pk?.047:.019)+.34))
  if(!a.ai){
    w.damage+=displayed
    if(v.role!=='prop') combo(w,!pk && s.style==='jab'?3:1)
    if(!pk) a.hp=Math.min(a.max,a.hp+dealt*(s.kind===0?.031:.009))
    if(!s.extra && !s.ultimate && ((s.kind===1 && crit)||(!pk && w.combo>=300 && w.combo%5===0))){
      strike(w,a,'cut',28,heroes[s.kind].color,{x:v.x,y:v.y,r:92,delay:.12,extra:true,linger:true,stun:.05})
      effect(w,'shadow',{x:v.x-s.dir*86,y:v.y},v.z,s.color,1,.24,s.dir,a,7)
    }
  }
  if(armored){
    v.armor=Math.max(0,v.armor-s.amount)
    if(v.armor===0) {
      v.guardBreak=3.1; v.stun=1.35; v.action++; v.recovery=0
      effect(w,'break',v,94,'#ffcb54',172,.48)
      pop(w,v,v.height,'破甲！','#ffcc52',true)
      w.sounds.add('break')
    }
  }
  const heavy=s.amount>=85 || s.launch>=300
  const tough=armored || (v.role==='hero' && v.kind===0 && v.recovery>0 && !heavy)
  if(!tough && v.role!=='prop' && !v.invuln){
    v.stun=Math.max(v.stun,s.stun)
    v.freeze=Math.max(v.freeze,s.freeze)
    v.guarding=false
    if((v.role==='mob' || heavy) && !v.guardBreak){v.action++;v.cancel=0;v.recovery=Math.min(v.recovery,.19)}
    if(s.launch && v.z<122) v.vz=Math.max(v.vz,s.launch*(pk?.77:1))
    if(s.pull){
      v.push=clamp((s.x-v.x)*7,-s.pull,s.pull)
      v.y+=(s.y-v.y)*.34
    } else if(s.push) v.push=s.dir*s.push
  }
  v.flash=.075
  const z=v.z+v.height*(.45+rng(w)*.32)
  if(w.effects.length<38 || v.role!=='mob') effect(w,'impact',v,z,crit?'#ffe786':s.color,heavy?79:crit?55:40,.21,s.dir)
  if(w.pops.length<9 || (crit && w.pops.length<14) || !v.ai){
    const elevation=!pk && v.role==='mob'?Math.max(v.z+v.height+10,z+26):z+26
    pop(w,v,elevation,numberFmt.format(displayed),v.ai?crit?'#ffda45':'#fff': '#ff6879',crit)
  }
  if(!v.ai || heavy || crit) w.shake=Math.max(w.shake,heavy?6:2.7)
  if(!w.cueCD && (hero || !v.ai)){
    w.cueCD=.059
    w.sounds.add(heavy || crit?'crit':'impact')
    if(!s.extra && !s.ultimate && s.amount>30) w.hitstop=heavy?.045:.018
  }
  if(v.hp<=0) kill(w,v,s)
}

function fire(w:World,s:Strike) {
  const u=s.owner
  if(s.lock) {s.x+=u.x-s.origin;s.y=u.y;s.z=u.z+72}
  if(s.tracking && (!s.target || !alive(s.target))) s.target=nearest(w,u)
  if(s.tracking && s.target){
    if(s.dx) {
      const dir=Math.sign(s.target.x-s.x)||s.dir
      s.dx=dir*Math.abs(s.dx)
      if(s.style==='plasma'){
        const turret=w.effects.find(e=>e.type==='decoy' && e.unit===u && e.x===s.x)
        if(turret)turret.dir=dir
      }
    }else {s.x=s.target.x;s.y=s.target.y}
  }
  if(s.style==='charge') {u.push=s.dir*2080;u.pose=3;u.poseTime=.41}
  if(u.role==='boss'||u.role==='mob'){u.pose=3;u.poseTime=.29}
  if(s.dx) return
  const size=s.ultimate?(s.r>=640?740:154):s.style==='vortex'?231:Math.min(s.r,650)
  if(s.style==='ghost') effect(w,'shadow',{x:s.x-s.dir*88,y:s.y},0,s.color,1,.23,s.dir,u,7)
  effect(w,s.style,s,s.z,s.color,size,s.ultimate?.4:.29,s.dir)
  if(s.style==='slam' || s.style==='meteor' || s.style==='flame' || s.style==='bomb'){
    effect(w,'crack',s,0,'#ffa04b',Math.min(s.r,204),1.2)
    w.sounds.add('boom')
  }
  if(s.ultimate && s.r>640){w.shake=13;w.sounds.add('boom');w.fade=.12}
}
export function contacts(w:World,dt:number) {
  const n=w.hits.length
  for(let i=0;i<n;i++){
    const s=w.hits[i],a=s.owner
    if(!s.linger && (a.hp<=0 || (s.delay>0 && s.sequence!==a.action && ((a.ai && !duel(w)) || a.stun>0)))) {s.life=0;continue}
    s.delay-=dt
    if(s.delay>0) continue
    if(!s.time) fire(w,s)
    s.time+=dt
    if(s.dx){
      if(s.tracking && s.target && alive(s.target)){
        const speed=Math.abs(s.dx)
        s.y+=clamp(s.target.y-s.y,-dt*420,dt*420)
        s.z+=clamp(s.target.z+s.target.height*.49-s.z,-dt*560,dt*560)
        s.dx=(Math.sign(s.target.x-s.x)||s.dir)*speed
      }
      s.x+=s.dx*dt
    }
    for(const v of w.units){
      if(v.ai===a.ai || !alive(v) || s.hit.has(v.id)) continue
      if(Math.abs(v.x-s.x)>s.r+v.height*.2 || Math.abs(v.y-s.y)>s.depth) continue
      if(!s.high && (v.z>s.z+35 || v.z+v.height<s.z-30)) continue
      s.hit.add(v.id)
      impact(w,v,s)
      if(s.dx && !s.pierce) {s.life=0;break}
    }
  }
  w.hits=w.hits.filter(s=>s.time<s.life)
}
