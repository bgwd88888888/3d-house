import assert from 'node:assert/strict'
import { test } from 'node:test'
import { artwork, defaultSetup, heroes, stages } from '../../lib/zerorush/catalog'
import { newWorld, revive, waveCount } from '../../lib/zerorush/combat/campaign'
import { environment } from '../../lib/zerorush/combat/encounters'
import { opponents } from '../../lib/zerorush/combat/enemies'
import { nearest, neutral, skills, type World } from '../../lib/zerorush/combat/model'
import { available } from '../../lib/zerorush/combat/moves'
import { advance } from '../../lib/zerorush/combat/step'

const dt=1/60
function step(w:World,frame:number){
  if(w.status==='revive')revive(w)
  const p=w.player,input=neutral()
  if(nearest(w,p)){
    input.attack=true
    if(frame%80===2)input.tap=skills[[5,4,3,2,1].find(n=>available(w,p,n))??0]
  }
  advance(w,input,dt)
  w.sounds.clear()
}
test('四职业不启用辅助可从头打完八关，普通连打节奏约十分钟',()=>{
  for(const hero of heroes.keys()){
    const w=newWorld({...defaultSetup(),hero},241)
    const bosses=new Set<number>(),waves=new Set<number>()
    let i=0
    while(i<60*780 && w.status!=='victory'){
      if(w.bossWave)bosses.add(w.stage)
      else if(w.wave>0)waves.add(w.stage*10+w.wave)
      step(w,i++)
    }
    assert.equal(w.assistUsed,false)
    assert.equal(w.status,'victory',heroes[hero].name)
    assert.equal(bosses.size,8)
    assert.equal(waves.size,8*waveCount)
    assert.ok(w.elapsed>480 && w.elapsed<720)
    assert.ok(w.killed>1600 && w.best>=999)
  }
})
test('八张地图都能单独开战，场地威胁、首领和第二阶段生效',()=>{
  const patterns=new Set<string>()
  for(const stage of stages.keys()){
    const w=newWorld({...defaultSetup(),mode:'rush',single:true,stage},321)
    assert.equal(w.stage,stage)
    assert.equal(w.units.length,stage===4?3:2)
    const b=w.units[1]
    assert.equal(b.kind,artwork[stage])
    w.hazard=0;environment(w,dt)
    patterns.add(w.hits.map(h=>h.style+'-'+h.delay).join(','))
    b.hp=b.max*.29
    if(stage===4)w.units[2].hp=0
    opponents(w,b,dt)
    assert.equal(b.phase,stage===7?2:1)
    if(stage===7)assert.equal(b.skin,8)
    if(stage===2)assert.equal(w.units.filter(u=>u.skin===10).length,3)
    w.player.assist.lethal=true
    for(let i=0;i<60*18 && w.status==='play';i++)step(w,i)
    assert.equal(w.status,'victory',stages[stage].name)
    assert.equal(w.stage,stage)
  }
  assert.equal(patterns.size,8)
})
test('独立首领连战从所选首领推进，最终阶段结算',()=>{
  const setup={...defaultSetup(),stage:3,mode:'rush' as const}
  setup.assist.lethal=true
  const w=newWorld(setup,101),seen=new Set<number>()
  for(let i=0;i<60*100 && w.status==='play';i++){
    seen.add(w.stage)
    step(w,i)
  }
  assert.deepEqual([...seen],[3,4,5,6,7])
  assert.equal(w.status,'victory')
})
test('三倍怪潮跨过第六波仍能战斗，临时特效和跳字保持有界',()=>{
  const setup={...defaultSetup(),hero:3,mode:'endless' as const,density:3}
  Object.assign(setup.assist,{god:true,instant:true,infinite:true})
  const w=newWorld(setup,71)
  for(let i=0;i<60*110;i++){
    step(w,i)
    assert.ok(w.effects.length<=96 && w.pops.length<=18)
  }
  assert.equal(w.status,'play')
  assert.ok(w.wave>6 && !w.bossWave)
  assert.equal(w.player.hp,w.player.max)
})
test('普通技能即使零冷却，单次按下也只执行一次',()=>{
  for(const hero of heroes.keys()){
    const setup={...defaultSetup(),hero,mode:'practice' as const,immortal:true}
    setup.assist.instant=true
    const w=newWorld(setup,12)
    w.intro=0
    advance(w,{...neutral(),tap:'s2'},dt)
    assert.equal(w.queued,null)
    for(let i=0;i<60;i++)advance(w,neutral(),dt)
    assert.equal(w.player.action,1)
  }
})
