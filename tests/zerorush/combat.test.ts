import assert from 'node:assert/strict'
import { test } from 'node:test'
import { defaultSetup, heroes, ranks } from '../../lib/zerorush/catalog'
import { newWorld, startRound } from '../../lib/zerorush/combat/campaign'
import { combo, contacts } from '../../lib/zerorush/combat/damage'
import { fighter } from '../../lib/zerorush/combat/fighters'
import { neutral, skills, strike, type World } from '../../lib/zerorush/combat/model'
import { available, cast } from '../../lib/zerorush/combat/moves'
import { advance } from '../../lib/zerorush/combat/step'

const dt=1/60
const frame=(w:World,n=1)=>{for(let i=0;i<n;i++)advance(w,neutral(),dt)}
const pk=(rank=1)=>newWorld({...defaultSetup(),mode:'duel',rank},309)

test('四职业出场满血满觉醒，每套六个招式均有独立判定',()=>{
  for(const [hero,h] of heroes.entries()){
    for(const [index,move] of h.moves.entries()){
      const w=newWorld({...defaultSetup(),mode:'practice',hero,count:1,immortal:true},937)
      const p=w.player
      assert.equal(p.hp,p.max)
      assert.equal(p.meter[hero],100)
      w.intro=0
      w.units[1].x=p.x+112;w.units[1].y=p.y
      assert.equal(cast(w,p,index),true,move)
      if(index)assert.equal(available(w,p,index),false,move)
      frame(w,170)
      assert.ok(w.damage>0,move)
      assert.equal(w.units[1].hp,w.units[1].max,move)
    }
  }
})
test('训练木桩锁血保留超过生命上限的整次伤害，累计值与跳字一致',()=>{
  const w=newWorld({...defaultSetup(),mode:'practice',immortal:true,count:1},480)
  const v=w.units[1]
  strike(w,w.player,'bolt',800,'#ffc548',{x:v.x,y:v.y,high:true})
  contacts(w,dt)
  assert.equal(v.hp,v.max)
  assert.ok(w.damage>=800*12973)
  assert.equal(w.damage,Number(w.pops[0].value.replaceAll(',','')))
})
test('按下防御能完美格挡，持续防御消耗护甲，耗尽后破防',()=>{
  const w=pk(),p=w.player,cpu=w.units[1]
  const incoming=()=>{
    strike(w,cpu,'fist',95,'#f44149',{x:p.x,y:p.y})
    contacts(w,dt)
  }
  fighter(w,p,{...neutral(),tap:'guard'},dt)
  incoming()
  assert.equal(p.hp,p.max)
  assert.equal(p.armor,p.maxArmor)
  assert.ok(cpu.stun)
  p.invuln=0
  incoming()
  assert.ok(p.armor<p.maxArmor && p.hp===p.max)
  p.armor=3
  incoming()
  assert.ok(p.guardBreak && p.hp<p.max && !p.guarding)
})
test('二段跳与受击脱身消耗真实资源，决斗不可援击',()=>{
  const w=pk(),p=w.player
  const jump={...neutral(),tap:'jump' as const}
  assert.ok(fighter(w,p,jump,dt))
  assert.ok(fighter(w,p,jump,dt))
  assert.ok(!fighter(w,p,jump,dt))
  fighter(w,p,{...neutral(),swap:2},dt)
  assert.equal(p.kind,w.setup.hero)
  p.stun=.5
  assert.ok(fighter(w,p,{...neutral(),tap:'dash',x:-1},dt))
  assert.equal(p.dashes,1)
  assert.ok(p.invuln && !p.stun && p.dashX===-1)
})
test('主线换人保留各人冷却，连击超载仅对我方生效',()=>{
  const w=newWorld(defaultSetup(),1),p=w.player
  p.cooldown[1][2]=2
  assert.ok(fighter(w,p,{...neutral(),swap:0},dt))
  assert.equal(p.kind,0)
  assert.equal(p.cooldown[1][2],2)
  combo(w,999)
  assert.equal(w.overdrive,10)
  assert.equal(w.best,999)
  p.meter[0]=0
  assert.ok(available(w,p,5))
  const d=pk()
  combo(d,999)
  assert.equal(d.overdrive,0)
})
test('辅助仅影响玩家，开启无限觉醒和零冷却后仍可防反',()=>{
  const w=pk(4),p=w.player,q=w.units[1]
  Object.assign(p.assist,{god:true,infinite:true,instant:true,lethal:true})
  assert.ok(!q.assist.god && !q.assist.lethal)
  strike(w,q,'fist',999999,'#ffffff',{x:p.x,y:p.y})
  contacts(w,dt)
  assert.equal(p.hp,p.max)
  assert.ok(cast(w,p,1))
  assert.ok(available(w,p,1))
  p.cancel=0
  assert.ok(cast(w,p,5))
  assert.ok(available(w,p,5))
  q.guarding=true;q.parry=.1
  strike(w,p,'cut',1,'#ffffff',{x:q.x,y:q.y})
  contacts(w,dt)
  assert.equal(q.hp,q.max)
  q.guarding=false;q.invuln=0
  strike(w,p,'cut',1,'#ffffff',{x:q.x,y:q.y})
  contacts(w,dt)
  assert.equal(q.hp,0)
})
test('决斗平局重赛，击倒定格不重复计分，三局两胜只在两胜后结束',()=>{
  const w=pk()
  w.seconds=dt;w.intro=0
  frame(w,80)
  assert.equal(w.status,'round')
  assert.equal(w.roundWinner,0)
  for(const winner of [1,-1,1]){
    startRound(w)
    assert.equal(w.seconds,75)
    assert.equal(w.player.hp,w.player.max)
    w.intro=0
    w.units[winner===1?1:0].hp=0
    frame(w)
    assert.ok(w.roundEnd)
    frame(w,90)
    assert.equal(w.roundWinner,winner)
    assert.equal(w.status,w.wins===2?'victory':'round')
  }
  assert.equal(w.wins,2);assert.equal(w.losses,1)
  frame(w,99)
  assert.equal(w.wins,2)
})
test('五档 AI 四种职业均能完成交手，移动与伤害判定保持在场内',()=>{
  for(const rank of ranks.keys())for(const rival of heroes.keys()){
    const w=newWorld({...defaultSetup(),mode:'duel',bestOf:1,rank,rival,hero:(rival+1)%4},44)
    for(let i=0;i<60*130 && w.status==='play';i++){
      const input=neutral()
      input.attack=true
      if(i%80===0)input.tap=skills[1+(Math.floor(i/80)%5)]
      advance(w,input,dt)
      for(const u of w.units)assert.ok(u.x>=0 && u.x<=w.arena && u.hp>=0 && u.hp<=u.max)
    }
    assert.ok(w.units[1].action>0 && w.player.action>0)
    assert.ok(w.status==='victory'||w.status==='defeat')
    assert.equal(w.wins+w.losses,1)
  }
})
