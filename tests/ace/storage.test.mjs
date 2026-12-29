import assert from 'node:assert/strict'
import { test } from 'node:test'
import { activateSpecial } from '../../lib/ace/battle/supplies.mjs'
import { addEnemy } from '../../lib/ace/battle/waves.mjs'
import { updateShots } from '../../lib/ace/battle/weapons.mjs'
import { g, H, loadFlight, newGame, resizeFlight } from '../../lib/ace/flight.mjs'
import { specialIds } from '../../lib/ace/rules.mjs'

const memory=new Map()
Object.defineProperty(globalThis,'localStorage',{configurable:true,value:{
  setItem:(key,value)=>memory.set(key,String(value)),
  getItem:key=>memory.get(key)??null,
  removeItem:key=>memory.delete(key),
}})
const {readCheckpoint,saveCheckpoint,logs}=await import('../../lib/ace/storage.mjs')
const session=await import('../../lib/ace/session.mjs')

test('choosing any livery is free, persists, and never changes equipment or a save',()=>{
  session.startRun()
  session.pauseGame()
  session.setMode('menu')
  const before=memory.get('ace-bomber-run-easy')
  session.setMode('hangar')
  for(let i=0;i<6;i++) {
    session.chooseSkin(i)
    assert.equal(memory.get('ace-bomber-skin'),String(i))
    assert.equal(g.power,0)
    assert.equal(memory.get('ace-bomber-run-easy'),before)
  }
  session.chooseSkin(-1)
  assert.equal(memory.has('ace-bomber-skin'),false)
})

test('version 1 progress, previous weapon timing and in-flight enemies migrate',()=>{
  const old=newGame(1)
  for(const key of ['rank','rush','grazes','groundKills','ground','groundSpawn','beams','explosions','hit','boost','evolution','won']) delete old[key]
  old.score=42175
  old.wave=8
  old.rocket=3
  old.special.wait=114
  delete old.special.misses
  old.enemies.push({type:5,health:400,max:740,x:202,y:170,speed:85,w:224,t:4,aim:0,cooldown:.3,home:240,phase:1})
  memory.set('ace-bomber-run-hard',JSON.stringify({version:1,height:820,time:332,scroll:860,state:old}))
  const data=readCheckpoint(1)
  assert.equal(data.line,698)
  loadFlight(data.state,data.time,data.scroll)
  resizeFlight(1065,data.height,data.line)
  assert.deepEqual([g.score,g.wave,g.rocket,g.boss.health],[42175,8,3,400])
  assert.deepEqual([g.special.wait,g.special.misses,g.rank,g.rush],[90,0,1,false])
  assert.deepEqual(g.beams,[])
  saveCheckpoint(g,H,333,900)
  assert.equal(readCheckpoint(1).version,2)
})
test('boss weapons, remaining HP, ground lock and active specials survive a save',()=>{
  for(const weapon of specialIds) {
    loadFlight(newGame(0,true))
    const b=addEnemy(5,270)
    b.y=196
    b.pods[0]=0
    g.beams=[{x:83,r:22,delay:.57,life:.38}]
    g.ground={x:170,y:450,lock:.84}
    g.special.misses=2
    activateSpecial(weapon)
    updateShots(1/60)
    saveCheckpoint(g,H,11,47)
    const saved=readCheckpoint(0,true)
    assert.equal(saved.state.special.misses,2)
    assert.equal(saved.state.special.id,weapon)
    assert.equal(saved.state.special.remaining,15)
    assert.deepEqual(saved.state.special.arcs,g.special.arcs)
    assert.deepEqual(saved.state.shots,g.shots)
    assert.deepEqual(saved.state.ground,g.ground)
    assert.deepEqual(saved.state.beams,g.beams)
    loadFlight(saved.state)
    assert.equal(g.boss,g.enemies[0])
    assert.equal(g.boss.pods[0],0)
  }
})
test('rush, classic and ranks keep independent saves and only classic enters the leaderboard',()=>{
  session.setMode('menu')
  session.selectLevel(0)
  session.startRun()
  g.score=20503
  session.pauseGame()
  session.setMode('menu')
  session.startRun(true)
  g.score=90000
  session.pauseGame()
  session.setMode('menu')
  session.resumeOrStart(false)
  assert.equal(g.score,20503)
  session.finishRun()
  assert.equal(readCheckpoint(0),null)
  assert.equal(readCheckpoint(2),null)
  session.setMode('menu')
  session.resumeOrStart(true)
  assert.equal(g.score,90000)
  assert.equal(g.rush,true)
  session.finishRun()
  assert.equal(readCheckpoint(0,true),null)
  assert.deepEqual(logs[0].ranking.map(r=>r.score),[20503])
  assert.deepEqual(logs[0].recent.map(r=>r.score),[20503])
})
test('malformed and wrong-mode checkpoints do not replace a playable menu',()=>{
  const slot='ace-bomber-run-inferno'
  const state=newGame(2)
  for(const entry of ['{',null,{version:2,height:820,state:{},time:0,scroll:0},
    {version:2,height:820,state:{...state,rush:true},time:0,scroll:0},
    {version:2,height:820,state:{...state,beams:[null]},time:0,scroll:0},
    {version:2,height:820,state:{...state,wing:90},time:0,scroll:0},
    {version:2,height:820,state:{...state,drops:[{x:0,y:0,id:'invalid'}]},time:0,scroll:0},
  ]) {
    memory.set(slot,JSON.stringify(entry))
    assert.equal(readCheckpoint(2),null)
  }
})
