import assert from 'node:assert/strict'
import { test } from 'node:test'
import { charge, damage, takeHit } from '../../lib/ace/battle/damage.mjs'
import { crossing, updateHazards } from '../../lib/ace/battle/hazards.mjs'
import { step } from '../../lib/ace/battle/step.mjs'
import { activateSpecial, updateSpecial } from '../../lib/ace/battle/supplies.mjs'
import { addEnemy, updateGround } from '../../lib/ace/battle/waves.mjs'
import { airstrike, canStrike, updateShots, updateStrike } from '../../lib/ace/battle/weapons.mjs'
import { g, loadFlight, newGame, pilotY, resizeFlight } from '../../lib/ace/flight.mjs'
import { bossY, equipment, items, stageIndex, tierOf, waveRules } from '../../lib/ace/rules.mjs'

function start(rush=false,height=820,rank=0) {
  loadFlight(newGame(rank,rush))
  resizeFlight(height)
}
function bossAt(wave) {
  g.wave=wave
  g.rules=waveRules(wave,g.rank,g.rush)
  const boss=addEnemy(5,240)
  boss.y=bossY
  return boss
}

test('easy opens with a centered target and an auto-collected double shot',()=>{
  start(false,1039)
  assert.equal(g.life,3)
  for(let i=0;i<3*60;i++) step(1/60)
  assert.equal(g.multi,1)
  assert.equal(tierOf(g),1)
})
test('holding position over a ground target launches one bomb and awards once',()=>{
  start()
  g.ground={x:310,y:207,lock:0}
  updateGround(.5)
  assert.equal(g.ground.lock,0)
  g.x=310
  updateGround(.46)
  g.x=120
  updateGround(.33)
  updateGround(.01)
  assert.equal(g.ground,null)
  assert.deepEqual([g.groundKills,g.score,g.energy],[1,1500,22])
})
test('a bomb already released completes its flight when its target leaves the lock area',()=>{
  start()
  g.ground={x:g.x,y:pilotY()-94,lock:.99}
  updateGround(1/60)
  assert.ok(g.ground.launch>0)
  for(let i=0;i<20;i++) updateGround(1/60)
  assert.equal(g.groundKills,1)
  assert.equal(g.ground,null)
})
test('manual strike clears both threats, interrupts aim and damages a boss once',()=>{
  start()
  const e=bossAt(20)
  e.aim=.33
  g.beams=[{x:200,r:22,delay:.1,life:.4}]
  g.missiles=[{x:10,y:20,vx:0,vy:150}]
  charge(100)
  airstrike()
  assert.equal(e.aim,0)
  assert.ok(e.cooldown>=1)
  assert.deepEqual([g.beams.length,g.missiles.length,g.energy],[0,0,0])
  for(let f=0;f<90;f++) updateStrike(1/60)
  assert.equal(e.health,e.max-85-Math.ceil(e.max*.08))
  assert.equal(g.strike,0)
})
test('boss rush reserves the starting charge until there is a target',()=>{
  start(true)
  airstrike()
  assert.equal(g.energy,100)
  for(let f=0;f<160;f++) step(1/60)
  assert.equal(canStrike(),false)
  for(let f=0;f<60;f++) step(1/60)
  assert.equal(canStrike(),true)
  airstrike()
  assert.equal(g.energy,0)
  assert.equal(canStrike(),false)
})
test('a graze counts after passing the pilot, never after a hit or during invulnerability',()=>{
  start()
  const missile=dx=>({x:g.x+dx,y:pilotY()+17,vx:0,vy:240})
  g.missiles=[missile(26)]
  updateHazards(1/60)
  updateHazards(1/60)
  assert.deepEqual([g.grazes,g.life,g.energy],[1,3,6])
  g.missiles=[{...missile(0),y:pilotY()},missile(-32)]
  updateHazards(1/60)
  assert.deepEqual([g.grazes,g.life,g.energy],[1,2,6])
})
test('tall phones have the same direct shot time, and resizing preserves missile intercepts',()=>{
  const times=[820,1039,1065,1152].map(h=>{
    start(false,h)
    const e=bossAt(1)
    for(let f=1;f<=90;f++) {
      updateShots(1/60)
      if(e.health<e.max) return f
    }
    assert.fail('direct shot missed')
  })
  assert.ok(Math.max(...times)-Math.min(...times)<=1)
  const m={x:58,y:260,vx:112,vy:316}
  g.missiles=[m]
  const before=crossing(m,pilotY())
  resizeFlight(820)
  const after=crossing(m,pilotY())
  assert.ok(Math.abs(before.x-after.x)<1e-6 && Math.abs(before.t-after.t)<1e-6)
})
test('boss rewards arrive before the next wave without draining timed power-ups',()=>{
  start(false,1100)
  const e=bossAt(5)
  activateSpecial('snake')
  g.magnet=15
  g.boost=6
  g.shots.push({x:45,y:150})
  damage(e,e.max)
  assert.equal(g.shots.length,0)
  assert.equal(g.drops.length,3)
  for(let f=0;f<182;f++) step(1/60)
  assert.equal(g.drops.length,0)
  assert.ok(tierOf(g)>0)
  assert.deepEqual([g.special.remaining,g.magnet,g.boost],[15,15,6])
})
test('special rolls retain the initial window, 90s delay and third eligible guarantee',t=>{
  start()
  assert.ok(g.special.wait>=16 && g.special.wait<=21)
  t.mock.method(Math,'random',()=>.7)
  updateSpecial(21)
  assert.deepEqual([g.special.wait,g.special.misses],[90,1])
  updateSpecial(89.9)
  assert.equal(g.special.misses,1)
  updateSpecial(.1)
  assert.equal(g.special.misses,2)
  g.warning=1
  updateSpecial(91)
  assert.equal(g.drops.length,0)
  g.warning=0
  updateSpecial(.1)
  assert.deepEqual([g.special.wait,g.special.misses,g.drops.length],[90,0,1])
})
test('breaking a pod grants energy, a telegraphed column only hurts when active',()=>{
  start(true)
  const e=bossAt(20)
  damage(e,e.podMax,'shot',e.x-e.w*.32)
  assert.deepEqual(e.pods,[0,e.podMax])
  e.aim=.001
  e.target=g.x
  updateHazards(1/60)
  assert.equal(g.beams.length,2)
  assert.equal(g.shield,1)
  for(let i=0;i<60;i++) updateHazards(1/60)
  assert.equal(g.shield,0)
  assert.equal(g.life,5)
})
test('all five rush bosses can be defeated by the actual weapons at all three ranks',()=>{
  for(const rank of [0,1,2]) {
    start(true,rank===0?820:1040,rank)
    assert.equal(tierOf(g),5)
    assert.ok(equipment.every(id=>g[id]===items[id][2]))
    g.shield=0
    takeHit()
    assert.equal(tierOf(g),5)
    const encountered=new Set()
    g.invincible=300
    for(let f=0;f<60*240 && !g.won;f++) {
      if(g.boss) {
        encountered.add(g.boss.chief)
        g.target=g.boss.x
        if(g.boss.y>=bossY) airstrike()
      }
      step(1/60)
      assert.ok(g.shots.length<500 && g.sparks.length<=210)
    }
    assert.deepEqual([...encountered],[0,1,2,3,4])
    assert.equal(g.won,true)
  }
})
test('classic continues after the last map without ending the run',()=>{
  start()
  g.multi=1
  const e=bossAt(25)
  damage(e,e.max)
  for(let f=0;f<200;f++) step(1/60)
  assert.deepEqual([g.wave,stageIndex(g.wave),g.won],[26,0,false])
})
