import assert from "node:assert/strict"
import test from "node:test"
import { matchMvp,rankTeam } from "../../lib/riftline/battle/ranking"
import { zones } from "../../lib/riftline/catalog"
import { createMatch, advance } from "../../lib/riftline/battle/simulation"
import { direction, floorAt, origin, radius, trace } from "../../lib/riftline/battle/geometry"
import { applyHit } from "../../lib/riftline/battle/weapons"

function make(map = 0, goal = 20) {
  let seed = 78
  return createMatch({ map, goal, level: 1, mode: 0 }, 0, "TEST", () =>
    (seed = Math.imul(1664525,seed) + 1013904223 >>> 0) / 4294967296)
}

test("掩体遮挡、爆头、队友免伤和出生保护", () => {
  const g = make()
  const p = g.fighters[0], q = g.fighters[5]
  const v = direction(0,0), a = origin(p)
  assert.equal(trace(a,v,0,g.fighters,g.map.solids).victim, undefined)
  assert.equal(trace(a,v,0,g.fighters,[]).victim, q)
  assert.ok(trace(a,v,0,g.fighters,[]).head)
  applyHit(g,p,q,150,true,q,0)
  assert.equal(q.hp,100)
  q.shield = 0
  applyHit(g,p,q,150,true,q,0)
  assert.equal(q.hp,0)
  assert.equal(p.heads,1)
  assert.equal(g.score[0],1)
  for (let i=0; i<160; i++) advance(g)
  assert.ok(q.hp && q.shield)
})

test("切枪能中断装填，换弹保留备弹，每条命一枚手雷", () => {
  const g = make()
  const p = g.fighters[0], c = g.inputs[0]
  p.clips[0] = 7
  c.reload = true
  advance(g)
  assert.ok(p.reload)
  c.slot = 1
  advance(g)
  assert.equal(p.reload,0)
  assert.equal(p.gun,5)
  c.slot = 0
  c.reload = true
  for (let i=0; i<120; i++) advance(g)
  assert.equal(p.clips[0],30)
  assert.equal(p.reserves[0],97)
  c.grenade = true
  advance(g)
  assert.equal(p.frag,false)
  assert.equal(g.frags.filter(f=>f.owner===p.id).length,1)
  for (let i=0; i<120; i++) advance(g)
  assert.equal(g.frags.filter(f=>f.owner===p.id).length,0)
  assert.ok(g.events.some(e=>e.type==="blast" && e.from===p.id))
  assert.ok(g.events.some(e=>e.type==="bounce" && e.from===p.id))
})

zones.forEach((zone, index) => {
  test(zone.name + " 出生点安全，全 AI 对抗可达目标，结算后冻结", () => {
    const g = make(index)
    for (const p of g.fighters) {
      p.human = false
      assert.equal(floorAt(p.x,p.z,g.map.solids,radius),0)
    }
    let firstKill = 0
    while (!g.finished && g.time <= 360) {
      advance(g)
      if (!firstKill && g.score.some(Boolean)) firstKill = Math.ceil(g.time)
      g.events.length = 0
      for (const p of g.fighters) {
        assert.ok(Math.abs(p.x) < zone.w/2 && Math.abs(p.z) < zone.d/2)
        assert.ok(Number.isFinite(p.y) && p.y >= 0 && p.y < 3)
      }
    }
    const t = g.time
    console.log(zone.name, Math.ceil(t), g.score, "first", firstKill, g.fighters.map(p=>p.kills+"/"+p.deaths).join(" "))
    assert.ok(t < 360 && g.finished)
    assert.equal(Math.max(...g.score),20)
    assert.ok(firstKill > 0 && firstKill < 25)
    advance(g)
    assert.equal(g.time,t)
  })
})

test("优胜方按击杀、助攻、阵亡依次评选 MVP，排名不改变成员顺序",()=>{
  const game=make()
  assert.equal(matchMvp(game),null)
  game.score=[20,18]
  Object.assign(game.fighters[0],{kills:8,deaths:3,assists:4})
  Object.assign(game.fighters[1],{kills:8,deaths:2,assists:4})
  game.fighters[5].kills=14
  assert.equal(matchMvp(game)?.id,1)
  assert.equal(rankTeam(game,0)[0].id,1)
  assert.equal(game.fighters[0].id,0)
})
