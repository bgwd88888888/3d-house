import { strict as assert } from "node:assert"
import test from "node:test"
import { defaultSetup } from "../../lib/riftline/catalog"
import { currentMarker } from "../../lib/riftline/battle/markers"
import { advance, createMatch } from "../../lib/riftline/battle/simulation"

test("敌情标记按准星落点固定，近处两名空闲 AI 接到支援，过期清除",()=>{
  const g=createMatch(defaultSetup,0,"H"), q=g.fighters[5], p=g.fighters[0]
  Object.assign(q,{x:p.x,z:p.z-4,shield:0,human:true})
  for (const brain of g.brains) brain.sight=1
  g.inputs[0].ping=true
  advance(g)
  const mark=currentMarker(g,0)!
  assert.ok(mark.enemy)
  assert.equal(currentMarker(g,1),undefined)
  assert.ok(mark.pos.z>q.z && mark.pos.z<q.z+.5)
  assert.deepEqual(new Set(mark.helpers),new Set([3,4]))
  assert.equal(g.inputs[0].ping,false)
  assert.equal(p.shots,0)
  assert.ok(p.shield>0)
  q.z+=2
  g.inputs[0].ping=true
  advance(g)
  assert.equal(currentMarker(g,0),mark)
  assert.notEqual(mark.pos.z,q.z)
  g.time=6
  assert.equal(currentMarker(g,0),undefined)
})

test("标记无法越过掩体，瞄准天空也留在场内，阵亡不发标记",()=>{
  const g=createMatch(defaultSetup,0,"A"), p=g.fighters[0], q=g.fighters[5]
  p.x=q.x=5
  q.z=12
  q.shield=0
  g.inputs[0].ping=true
  advance(g)
  const mark=currentMarker(g,0)!
  assert.equal(mark.enemy,false)
  assert.ok(mark.pos.z>18.45 && mark.pos.z<18.65)
  g.time=2
  Object.assign(g.inputs[0],{ping:true,pitch:1.3,yaw:Math.PI})
  advance(g)
  const sky=currentMarker(g,0)!
  assert.ok(sky.pos.z<=g.map.d/2 && sky.pos.y<=3.8)
  p.hp=0
  p.dead=2
  g.time=9
  g.inputs[0].ping=true
  advance(g)
  assert.equal(currentMarker(g,0),undefined)
  assert.equal(g.inputs[0].ping,false)
})

test("交战中的队友不放弃现有目标去接标点",()=>{
  const g=createMatch(defaultSetup,0,"H")
  for (const brain of g.brains) brain.sight=1
  g.brains[3].target=5
  g.fighters[4].human=true
  g.inputs[0].ping=true
  advance(g)
  assert.deepEqual(new Set(currentMarker(g,0)!.helpers),new Set([1,2]))
  assert.equal(g.brains[3].target,5)
})
