import { clean, type Assists, type GameSetup } from '../catalog'

export const clamp = (n:number, lo:number, hi:number) => Math.max(lo, Math.min(hi,n))
export type Pos = { x:number, y:number }
export type Role = 'hero' | 'mob' | 'boss' | 'prop'
export type Action = 'normal' | 's1' | 's2' | 's3' | 's4' | 'ult' | 'jump' | 'dash' | 'guard'
export const skills:Action[] = ['normal','s1','s2','s3','s4','ult']
export type Controls = {x:number, y:number, guard:boolean, attack:boolean, tap:Action|null, swap:number}
export const neutral = ():Controls => ({x:0,y:0,guard:false,attack:false,tap:null,swap:-1})
export const timers = ['stun','invuln','dash','flash','shield','shieldCD','recovery','strain','swapCD','evade','guardBreak','parry','freeze','cancel','chainTime','blink'] as const
type Timers = Record<typeof timers[number],number>
export type Unit = Timers & Pos & {
  id:number, role:Role, kind:number, ai:boolean, elite:boolean, z:number, vz:number, push:number,
  face:number, height:number, power:number, hp:number, max:number, trailHp:number,
  armor:number, maxArmor:number, walk:boolean, dashes:number, jumps:number, dashX:number, dashY:number,
  guarding:boolean, meter:number[], cooldown:number[][], chain:number, pose:number, poseTime:number, skill:number, poseDuration:number,
  dead:number, stunnedFor:number, phase:number, dx:number, dy:number, think:number,
  plan:number, pattern:number, guardTime:number, react:number, seen:number, escape:number,
  assist:Assists, action:number, age:number, exhaustion:number, auto:number, skin:number
}
export function unit(id:number, role:Role, kind:number, ai:boolean, x:number, y:number, max:number, height:number):Unit {
  const t = Object.fromEntries(timers.map(k=>[k,0])) as Timers
  return {...t,id,role,kind,ai,x,y,max,height,hp:max,trailHp:max,elite:false,z:0,vz:0,push:0,
    face:ai?-1:1,power:1,armor:100,maxArmor:100,walk:false,dashes:3,jumps:2,dashX:0,dashY:0,guarding:false,
    meter:[100,100,100,100],cooldown:Array.from({length:4},()=>Array(6).fill(0)),chain:0,pose:0,poseTime:0,skill:-1,poseDuration:0,
    dead:0,stunnedFor:0,phase:0,dx:0,dy:0,think:0,plan:0,pattern:0,guardTime:0,react:0,
    seen:0,escape:0,assist:clean(),action:0,age:0,exhaustion:0,auto:0,skin:kind}
}
export type Style = 'cut'|'cross'|'jab'|'fist'|'flame'|'upper'|'gust'|'ghost'|'wave'|'beam'|'orb'|'bullet'|'missile'|'bomb'|'drop'|'bolt'|'ice'|'vortex'|'shatter'|'star'|'charge'|'claw'|'zone'|'spike'|'sweep'|'meteor'|'rift'|'slam'|'plasma'
export type Strike = Pos & {
  id:number, owner:Unit, origin:number, kind:number, dx:number, dir:number, z:number, r:number, depth:number, style:Style, color:string,
  amount:number, delay:number, wind:number, time:number, life:number, push:number, launch:number, stun:number,
  pierce:boolean, high:boolean, tracking:boolean, target?:Unit, lock:boolean, linger:boolean, ultimate:boolean,
  freeze:number, pull:number, hit:Set<number>, extra:boolean, sequence:number
}
export type Hit = Partial<Omit<Strike,'owner'|'hit'|'id'|'style'|'color'|'time'|'wind'|'amount'>>
export type VisualType = Style|'dash'|'break'|'impact'|'parry'|'dust'|'gate'|'shadow'|'crack'|'ward'|'boom'|'decoy'
export type Vfx = Pos & {
  type:VisualType, age:number, life:number, z:number, dir:number, size:number, color:string, seed:number, unit?:Unit, frame?:number
}
export type NumberPop = Pos & {value:string, age:number, big:boolean, color:string, dx:number, z:number}
export type Cue = 'tap'|'enter'|'dodge'|'punch'|'blade'|'shot'|'magic'|'impact'|'crit'|'launch'|'boom'|'special'|'parry'|'break'|'win'|'lose'|'warn'|'swap'|'go'|'charge'
export type RoundState = 'play'|'victory'|'defeat'|'revive'|'round'|'cleared'
export type World = {
  setup:GameSetup, player:Unit, units:Unit[], hits:Strike[], effects:Vfx[], pops:NumberPop[], sounds:Set<Cue>,
  clock:number, elapsed:number, stage:number, wave:number, bossWave:boolean, remaining:number, spawned:number,
  killed:number, killsHere:number, serial:number, next:number, hazard:number, arena:number, offset:number,
  intro:number, status:RoundState, round:number, wins:number, losses:number, seconds:number, result:string,
  combo:number, best:number, comboTime:number, overdrive:number, frenzy:number, damage:number,
  shake:number, hitstop:number, slowmo:number, fade:number, intermission:number, roundWinner:number,
  banner:string, bannerTime:number, subtitle:string, title:string, titleTime:number, assistUsed:boolean,
  finisher:{who:Unit,time:number,hero:number}|null, transition:number, revived:number, seed:number,
  queued:Action|null, queueTime:number, roundEnd:number,
  swapRequest:number, cueCD:number
}
export function rng(w:World) {
  w.seed = (Math.imul(w.seed,1664525)+1013904223) >>> 0
  return w.seed/4294967296
}
export const duel = (w:World) => w.setup.mode === 'duel'
export const alive = (u:Unit) => u.hp>0
export const dist = (a:Pos,b:Pos) => Math.abs(a.x-b.x)+Math.abs(a.y-b.y)*1.3
export function nearest(w:World, u:Unit) {
  if(u.ai) return w.player
  let min=Infinity, target:Unit|undefined
  for(const v of w.units){
    if(v.ai && alive(v)){
      const d = dist(u,v) + (v.role==='prop'?200:0)
      if(d<min){min=d;target=v}
    }
  }
  return target
}
export function effect(w:World, type:VisualType, at:Pos, z:number, color:string, size:number, life:number, dir=1, unit?:Unit, frame?:number) {
  if(type==='impact' || type==='boom' || type==='gate' || type==='crack'){
    if(w.effects.some(e=>e.type===type && e.age<.105 && Math.abs(e.x-at.x)<104 && Math.abs(e.y-at.y)<61))return
    if(type==='gate' && size<100) life=.21
  }
  if(w.effects.length>=96) w.effects.shift()
  w.effects.push({x:at.x,y:at.y,type,z,color,size,life,dir,age:0,seed:++w.serial,unit,frame})
}
export function pop(w:World, at:Pos, z:number, value:string, color:string, big=false) {
  const dx=((w.serial++ * 53)%121)-60
  let x=at.x
  for(let i=0;i<5;i++){
    const collision=w.pops.some(p=>Math.abs(p.x-x)<135 && Math.abs(p.y-p.z-p.age*275-at.y+z)<33)
    if(!collision) break
    if(i===4 && /^[0-9]/.test(value)) return
    x+=i%2?44:-32;z+=33
  }
  if(w.pops.length>=18) w.pops.shift()
  w.pops.push({x,y:at.y,z,value,color,big,age:0,dx})
}
export function banner(w:World, title:string, sub='', life=1.5) {
  w.banner=title; w.subtitle=sub; w.bannerTime=life
}
export function strike(w:World, owner:Unit, style:Style, amount:number, color:string, hit:Hit={}) {
  const s:Strike={id:++w.serial,owner,origin:owner.x,kind:owner.kind,style,amount,color,x:owner.x,y:owner.y,z:owner.z+owner.height*.5,
    dx:0,dir:owner.face,r:100,depth:55,life:.16,time:0,wind:hit.delay??0,delay:0,push:0,launch:0,stun:.16,
    pierce:false,high:false,tracking:false,lock:false,linger:false,ultimate:false,freeze:0,pull:0,hit:new Set(),
    extra:false,sequence:owner.action,...hit}
  w.hits.push(s)
  return s
}
