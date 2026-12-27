import { artwork, boosted, stages, type GameSetup } from '../catalog'
import { formation } from './encounters'
import { heroHeight } from './fighters'
import { alive, banner, clamp, duel, effect, rng, unit, type World } from './model'

export const waveCount=6
export const bossHealth = [10900,12700,13800,14500,15100,16800,18500,21500]
const heights = [233,256,164,226,242,261,249,237]
const fresh = (id:number,kind:number,ai=false) => unit(id,'hero',kind,ai,ai?914:342,62,1820,heroHeight[kind])
export function newWorld(setup:GameSetup, seed=Date.now()>>>0):World {
  const player=fresh(1,setup.hero)
  const w:World={
    setup:{...setup,assist:{...setup.assist}},player,units:[player],hits:[],effects:[],pops:[],sounds:new Set(),
    clock:0,elapsed:0,stage:setup.stage,wave:0,bossWave:false,remaining:0,spawned:0,killed:0,killsHere:0,
    serial:1,next:0,hazard:5,arena:1280,offset:0,intro:0,status:'play',round:1,wins:0,losses:0,seconds:75,result:'',
    combo:0,best:0,comboTime:0,overdrive:0,frenzy:0,damage:0,shake:0,hitstop:0,slowmo:0,fade:0,intermission:0,
    roundWinner:0,banner:'',bannerTime:0,subtitle:'',title:'',titleTime:0,assistUsed:boosted(setup.assist),
    finisher:null,transition:0,revived:0,seed,queued:null,queueTime:0,roundEnd:0,
    swapRequest:-1,cueCD:0
  }
  player.assist=w.setup.assist
  if(duel(w)) startRound(w)
  else startStage(w)
  return w
}
export function startRound(w:World) {
  w.player=fresh(++w.serial,w.setup.hero)
  w.player.assist=w.setup.assist
  w.units=[w.player,fresh(++w.serial,w.setup.rival,true)]
  w.hits=[];w.effects=[];w.pops=[];w.finisher=null;w.titleTime=0;w.queued=null;w.combo=0
  w.seconds=75;w.status='play';w.roundEnd=0;w.swapRequest=-1;w.intro=1.55;w.shake=0;w.hitstop=0
  banner(w,'ROUND 0'+w.round,'决斗场',1.06)
  w.sounds.add('enter')
}
export function startStage(w:World) {
  const p=w.player,s=w.setup.mode
  w.units=[p];w.hits=[];w.effects=[];w.pops=[];w.finisher=null
  w.combo=0;w.comboTime=0;w.overdrive=0;w.frenzy=0;w.wave=0;w.killsHere=0;w.transition=0;w.arena=1280;w.offset=0;w.hazard=6
  w.bossWave=false;w.status='play';w.intro=.88;w.queued=null;w.swapRequest=-1
  p.x=334;p.y=62;p.z=0;p.vz=0;p.face=1;p.push=0;p.dashes=3;p.jumps=2;p.guarding=false
  p.stun=p.dash=p.cancel=p.freeze=p.recovery=p.swapCD=p.poseTime=p.invuln=p.shieldCD=p.guardBreak=0
  p.armor=p.maxArmor
  p.hp=p.max;p.meter.fill(100);p.cooldown.forEach(c=>c.fill(0))
  if(s==='rush') spawnBoss(w)
  else {
    nextWave(w)
    banner(w,s==='practice'?'自由训练':s==='endless'?'无限怪潮':stages[w.stage].name,s==='story'?'STAGE 0'+(w.stage+1)+'  /  08':'',1.42)
  }
  w.sounds.add('enter')
}
export function spawnMob(w:World, kind:number, x:number, y:number, elite=false) {
  const scaling=1+w.stage*.075+(w.setup.mode==='endless'?Math.min(2,w.wave*.05):0)
  const hp=(elite?1520:180)*scaling
  const m=unit(++w.serial,'mob',kind,true,clamp(x,80,w.arena-80),y,hp,(elite?161:122)+(kind===2?4:0))
  m.elite=elite;m.power=(elite?1.53:1)*scaling;m.think=.34+rng(w)*.67;m.pattern=rng(w)*6|0
  m.face=m.x>w.player.x?-1:1
  w.units.push(m)
  effect(w,'gate',m,0,stages[w.stage].color,m.height*.44,.38)
  return m
}
function spawnGroup(w:World, n:number){
  const practice=w.setup.mode==='practice'
  for(let j=0;j<n && w.remaining>0;j++){
    const pos=practice?{x:705+(j%5)*94,y:34+(j%3)*30}:formation(w.stage,w.wave,w.spawned,rng(w),rng(w))
    const kind=practice?w.setup.dummy:stages[w.stage].foes[w.wave===4?Number(w.spawned%3!==2):Number(w.spawned%4===3)]
    const entrant=spawnMob(w,kind,w.offset+pos.x,pos.y,!practice && (w.remaining===1 || (w.wave>2 && w.remaining%(w.wave===3?7:15)===6)))
    if(!practice && w.remaining===1 && (w.wave===2 || w.wave===5)){
      entrant.hp=entrant.max=entrant.trailHp=3900+300*w.stage
      entrant.height=191;entrant.power*=1.18
      banner(w,'精英突袭',stages[w.stage].area,1)
    }
    w.remaining--;w.spawned++
  }
  w.next=1.88
}
function nextWave(w:World){
  w.wave++;w.spawned=0;w.intermission=0
  const training=w.setup.mode==='practice',infinite=w.setup.mode==='endless'
  if(!training && !infinite && w.wave>waveCount){spawnBoss(w);return}
  const count=training?w.setup.count:Math.round(((infinite?Math.min(32,14+w.wave):30+w.wave*2)+w.stage%3)*w.setup.density)
  w.remaining=count
  if(!training){
    if(infinite)w.units=w.units.filter(u=>u.role!=='prop')
    else w.arena=1280+(w.wave-1)*162
    const prop=unit(++w.serial,'prop',w.stage%3,true,w.offset+510+rng(w)*360,61+rng(w)*52,45,79)
    w.units.push(prop)
  }
  spawnGroup(w,training?count:Math.min(21,7*w.setup.density))
}
function spawnBoss(w:World){
  w.bossWave=true;w.remaining=0;w.intermission=0;w.hazard=3.4
  const stage=w.stage,kind=artwork[stage],twins=kind===3
  for(let j=0;j<(twins?2:1);j++){
    const x=clamp(w.player.x+(w.player.x>w.arena-590?-1:1)*(426+j*163),144,w.arena-144)
    const b=unit(++w.serial,'boss',j?9:kind,true,x,j?24:77,bossHealth[stage]*(twins?.5:1),j?202:heights[kind])
    b.maxArmor=b.armor=760+stage*63
    b.face=b.x>w.player.x?-1:1;b.power=1+stage*.08;b.think=.72;b.pattern=0
    w.units.push(b)
    effect(w,'gate',b,0,stages[stage].color,169,.61)
  }
  w.sounds.add('warn'); banner(w,stages[stage].boss,'BOSS  /  0'+(stage+1),1.29)
}
export function revive(w:World){
  if(w.status!=='revive') return
  const p=w.player
  w.status='play';w.revived++;p.hp=p.max;p.dead=0;p.stun=0;p.freeze=0;p.vz=0;p.z=0;p.push=0;p.invuln=2.7
  p.meter.fill(100);p.dashes=3;p.cancel=0
  effect(w,'gate',p,0,'#ffcd42',191,.39)
  w.sounds.add('go')
}
export function finishRound(w:World){
  const diff=w.player.hp-w.units[1].hp
  w.roundWinner=Math.sign(diff)
  if(diff>0) w.wins++
  if(diff<0) w.losses++
  const done=Math.max(w.wins,w.losses)>w.setup.bestOf/2
  w.status=done?(diff>0?'victory':'defeat'):'round'
  w.result=diff>0?'本回合胜利':diff<0?'本回合落败':'平局 · 重赛'
  w.sounds.add(diff>0?'win':'lose')
}
export function checkProgress(w:World,dt:number){
  const mode=w.setup.mode
  if(duel(w)){
    w.seconds=Math.max(0,w.seconds-dt)
    if(!w.seconds || !alive(w.player) || !alive(w.units[1])){
      w.roundEnd=1.03
      w.finisher=null
      w.hits=[]
      w.titleTime=0
      w.shake=9
      banner(w,w.seconds?'K.O.':'TIME','',1.03)
      w.sounds.add('boom')
    }
    return
  }
  if(!alive(w.player)) {w.status='revive';w.sounds.add('lose');return}
  if(w.transition){
    w.transition=Math.max(0,w.transition-dt)
    if(!w.transition){
      if(w.stage===7 || (mode==='rush' && w.setup.single)){
        w.status='victory';w.sounds.add('win')
      }else{
        w.stage++;startStage(w)
      }
    }
    return
  }
  const mobs=w.units.filter(v=>v.role==='mob' && alive(v)).length
  if(w.bossWave){
    if(!w.units.some(u=>u.role==='boss' && alive(u))){
      w.transition=1.48;w.hits=[];w.player.invuln=2
      for(const v of w.units) if(v.ai && alive(v)){v.hp=0;v.dead=.45;v.vz=350}
      banner(w,w.stage===7?'时间重启':'首领击破',stages[w.stage].name+'  /  CLEAR',1.46)
      w.sounds.add('win')
    }
  }else if(w.remaining){
    w.next-=dt
    if((w.next<=0 || mobs<=2) && mobs<Math.min(48,w.setup.density*14)) spawnGroup(w,6*w.setup.density)
  }else if(!mobs){
    w.intermission+=dt
    if(w.intermission>.77) nextWave(w)
  }
}
