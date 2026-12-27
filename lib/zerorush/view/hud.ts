import { heroes, modes, ranks, stages, boosted, comboRank } from '../catalog'
import { clamp, duel, type Unit, type World } from '../combat/model'
import { bossHealth, waveCount } from '../combat/campaign'
import { label, line, pic, poly, type Ctx } from './materials'

function gauge(c:Ctx,x:number,y:number,w:number,h:number,value:number,color:string,trail=0){
  c.fillStyle='#06091add';c.fillRect(x-3,y-3,w+6,h+6)
  c.fillStyle='#252343';c.fillRect(x,y,w,h)
  if(trail) {c.fillStyle='#fbecee';c.fillRect(x,y,w*clamp(trail,0,1),h)}
  const fill=w*clamp(value,0,1)
  c.fillStyle=color;c.fillRect(x,y,fill,h)
  c.fillStyle='#ffffff7a';c.fillRect(x,y,fill,Math.max(2,h*.29))
  c.fillStyle='#05091b44'
  if(h>10) for(let i=1;i<10;i++) c.fillRect(x+w*i/10,y,2,h)
}
function fighterHud(c:Ctx,w:World,u:Unit){
  const cpu=u.ai, h=heroes[u.kind], face=pic('face'+u.kind)
  const color=cpu?'#ff4968':'#33e2bb'
  c.save()
  if(cpu){c.translate(1280,0);c.scale(-1,1)}
  poly(c,'#09122dcf',14,9,468,9,434,98,14,98)
  poly(c,color,18,14,114,14,97,96,18,96)
  c.save();c.beginPath();c.moveTo(21,17);c.lineTo(110,17);c.lineTo(94,93);c.lineTo(21,93);c.clip()
  c.translate(111,0);c.scale(-1,1);c.drawImage(face,0,8,91,91);c.restore()
  gauge(c,121,47,307,18,u.hp/u.max,color,u.trailHp/u.max)
  gauge(c,117,72,246,8,u.assist.infinite || (!u.ai && w.overdrive)?1:u.meter[u.kind]/100,'#ffd641')
  gauge(c,114,87,152,5,u.armor/u.maxArmor,u.guardBreak?'#f65652':'#7da7ff')
  for(let j=0;j<3;j++) gauge(c,280+j*30,87,25,5,Math.min(1,u.dashes-j),'#d4fbff')
  c.restore()
  const mark=cpu?'CPU  /  '+ranks[w.setup.rank]:boosted(u.assist)?'辅助已开':'LV. 999'
  label(c,h.name,cpu?1157:123,30,24,'#fff',cpu?'right':'left',3)
  label(c,mark,cpu?868:409,30,19,cpu?'#ff94a5':'#ffd452',cpu?'left':'right',3)
  label(c,Math.ceil(Math.max(0,u.hp/u.max*100))+'%',cpu?906:374,80,17,'#fff',cpu?'right':'left',3)
}
function pkHud(c:Ctx,w:World){
  fighterHud(c,w,w.units[1])
  poly(c,'#060c23db',489,0,791,0,751,90,529,90)
  label(c,''+Math.ceil(w.seconds),640,39,52,w.seconds<11?'#ff6b57':'white')
  label(c,'ROUND '+w.round,640,77,17,'#ffd03c')
  for(let i=0;i<Math.ceil(w.setup.bestOf/2);i++){
    for(const d of [-1,1]){
      const x=640+d*(74+i*31)
      poly(c,(d>0?w.losses:w.wins)>i?'#ffd451':'#5f6888',x,24,x+13,37,x,50,x-13,37)
    }
  }
}
function stageHud(c:Ctx,w:World){
  const stage=stages[w.stage]
  const boss=w.units.filter(v=>v.role==='boss')
  if(w.bossWave && !boss.length){
    label(c,stage.name,1161,33,26,'#fff','right')
    label(c,'首领击破',1161,66,20,'#ffe085','right')
  }else if(w.bossWave){
    const b=boss.find(u=>u.hp>0)??boss[0],max=bossHealth[w.stage],hp=boss.reduce((z,u)=>z+u.hp,0)
    const name=w.stage===7 && b.phase?b.phase===1?'时间主宰':'世界终焉':stage.boss
    poly(c,'#0d0922d9',738,10,1178,10,1178,96,768,96)
    label(c,'BOSS',782,29,18,'#ff6d7b','left')
    label(c,name,854,29,23,'#fff','left')
    label(c,Math.ceil(hp*100/max)+'%',1162,29,19,'#ffe2d8','right')
    gauge(c,784,47,381,17,hp/max,'#fc3958',boss.reduce((z,u)=>z+u.trailHp,0)/max)
    gauge(c,793,72,372,7,b.armor/b.maxArmor,'#ffb24f')
  }else {
    const mode=w.setup.mode
    const header=mode==='story'?'0'+(w.stage+1)+'   '+stage.name:modes[mode]
    label(c,header,1161,33,26,'#fff','right')
    label(c,mode==='practice'?'总伤害  '+w.damage.toLocaleString():'第 '+w.wave+(mode==='story'?' / '+waveCount:'')+' 波    击破 '+w.killsHere,1161,66,20,'#ffe085','right')
    if(mode==='story'){
      for(let i=0;i<8;i++) line(c,i<=w.stage?stage.color:'#60587a',5,929+i*30,91,951+i*30,91)
    }
  }
}
function cutIn(c:Ctx,w:World){
  const f=w.finisher
  if(!f || f.time<.78)return
  const t=clamp((1.4-f.time)*7,0,1)*clamp((f.time-.78)*8,0,1)
  const h=heroes[f.hero],key=pic('key'+f.hero)
  c.save()
  c.globalAlpha=t
  c.translate((t-1)*285,0)
  poly(c,h.color,0,139,1280,91,1280,251,0,298)
  c.beginPath();c.moveTo(0,144);c.lineTo(1280,95);c.lineTo(1280,246);c.lineTo(0,293);c.clip()
  c.drawImage(key,0,[35,-24,42,-2][f.hero]+(1.08-f.time)*16,1280,730)
  c.transform(1,-.04,-.15,1,0,0)
  label(c,f.who.ai?'CPU  /  LIMIT BREAK':'LIMIT   BREAK',155,198,22,h.color,'left')
  label(c,h.moves[5],148,253,65,'white','left',9)
  c.restore()
}
export function hud(c:Ctx,w:World){
  fighterHud(c,w,w.player)
  if(duel(w)) pkHud(c,w)
  else stageHud(c,w)
  if(w.combo>1){
    const color=w.combo>=500?'#ff7045':w.combo>=100?'#ffd940':'#fff'
    c.save();c.translate(1144,161);c.transform(1,-.06,-.15,1,0,0)
    label(c,''+w.combo,0,0,56,color,'right',8)
    label(c,'HIT',8,8,19,color,'left')
    label(c,comboRank(w.combo),33,43,32,'#ffca35','right',6)
    gauge(c,-128,38,108,4,w.comboTime/(duel(w)?1.4:4.5),color)
    c.restore()
  }
  if(w.titleTime>0&&!w.finisher) {
    c.save();c.globalAlpha=Math.min(1,w.titleTime*4)
    label(c,w.title,640,116,27,'#fff','center',6);c.restore()
  }
  if(w.overdrive>0 || w.frenzy>0){
    label(c,(w.overdrive?'时空超载 ':'暴走 ')+Math.ceil(w.overdrive||w.frenzy)+'s',640,66,27,'#ffdf55')
  }
  if(w.bannerTime){
    const y=duel(w)?212:170
    c.save();c.globalAlpha=Math.min(1,w.bannerTime*3.6)
    c.transform(1,0,-.13,1,y*.13,0)
    if(w.subtitle)label(c,w.subtitle,640,y-43,20,'#ffdd43','center',5)
    label(c,w.banner,640,y,duel(w)?72:48,'#fff','center',10)
    c.restore()
  }
  cutIn(c,w)
}
