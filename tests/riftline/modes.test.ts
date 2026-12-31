import assert from "node:assert/strict"
import test from "node:test"
import { blade, defaultSetup, modes, zones } from "../../lib/riftline/catalog"
import { createMatch, advance } from "../../lib/riftline/battle/simulation"
import { spawn } from "../../lib/riftline/battle/players"

test("狙击战固定装备，射后拉栓再恢复瞄准，换弹保留无限备弹",()=>{
  const g=createMatch({...defaultSetup,mode:1},1,"A",()=>.1)
  const p=g.fighters[0], input=g.inputs[0]
  assert.ok(g.fighters.every(q=>q.gun===3 && !q.frag))
  p.cooldown=0
  Object.assign(input,{slot:2,grenade:true,tap:true,aim:true})
  advance(g)
  assert.equal(p.gun,3)
  assert.equal(g.frags.length,0)
  assert.equal(p.clips[0],5)
  advance(g)
  assert.ok(!p.aim)
  for (let i=0;i<64;i++) advance(g)
  assert.ok(p.aim)
  input.reload=true
  for (let i=0;i<160;i++) advance(g)
  assert.equal(p.clips[0],6)
  assert.equal(p.reserves[0],24)
  p.nextGun=4
  spawn(g,p)
  assert.equal(p.gun,3)
})

test("刀战不会被切枪或投掷输入绕过，轻击与重击可用",()=>{
  const g=createMatch({...defaultSetup,mode:2},0,"B",()=>.1)
  const p=g.fighters[0], foe=g.fighters[5], input=g.inputs[0]
  assert.ok(g.fighters.every(q=>q.gun===blade && !q.frag))
  p.cooldown=0
  for (const fighter of g.fighters) fighter.human=true
  Object.assign(foe,{z:p.z-1,shield:0})
  Object.assign(input,{slot:0,grenade:true,tap:true})
  advance(g)
  assert.equal(foe.hp,100)
  for(let i=0;i<5;i++) advance(g)
  assert.equal(foe.hp,44)
  assert.equal(g.frags.length,0)
  for(let i=0;i<15;i++) advance(g)
  input.altTap=true
  for(let i=0;i<12;i++) advance(g)
  assert.equal(foe.hp,44)
  advance(g)
  assert.equal(foe.hp,0)
  assert.equal(p.gun,blade)
  assert.equal(g.score[0],1)
})

for (const mode of [1,2]) test(modes[mode].name+"六张图都能由 AI 达到目标，武器规则贯穿复活与结算",()=>{
  for(let map=0;map<zones.length;map++) {
    let seed=276
    const g=createMatch({...defaultSetup,goal:20,map,mode},1,"A",()=>(seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
    g.fighters[0].human=false
    while (!g.finished && g.time<330) {
      advance(g)
      assert.ok(g.fighters.every(p=>p.gun===(mode===2?blade:3) && !p.frag))
      g.events.length=0
    }
    assert.equal(Math.max(...g.score),20,zones[map].name)
  }
})
