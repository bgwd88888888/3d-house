import assert from "node:assert/strict"
import test from "node:test"
import { decide } from "../../lib/riftline/battle/bots"
import { distance, inside, radius } from "../../lib/riftline/battle/geometry"
import { knifeTiming } from "../../lib/riftline/battle/melee"
import { buildNavigation } from "../../lib/riftline/battle/navigation"
import { advance, createMatch, tick } from "../../lib/riftline/battle/simulation"

function duel(level=1) {
  const game=createMatch({map:0,level,goal:20,mode:2},0,"A",()=>.8)
  const bot=game.fighters[1],enemy=game.fighters[5]
  for(const p of game.fighters) {
    p.hp=0
    p.dead=20
  }
  Object.assign(bot,{x:0,z:1,yaw:0,hp:100,shield:0,cooldown:0})
  Object.assign(enemy,{x:0,z:-1,hp:100,shield:0,human:true})
  game.inputs[enemy.id].yaw=enemy.yaw=Math.PI
  game.map.solids=[]
  return {game,bot,enemy,brain:game.brains[bot.id]}
}

test("刀战可见但无法直走时绕开矮墙，接触前不隔墙空挥",()=>{
  const {game,bot,enemy}=duel()
  const wall={kind:"barrier" as const,x:0,z:0,w:4,d:.8,h:1.1,style:0}
  game.map.solids=[wall]
  game.nav=buildNavigation(game.map)
  bot.z=4.5
  enemy.z=-4.5
  let widest=0
  for(let i=0;i<180 && enemy.hp===100;i++) {
    advance(game)
    assert.ok(!inside(bot.x,bot.z,wall,radius-.0001))
    widest=Math.max(widest,Math.abs(bot.x))
    if(game.events.some(e=>e.type==="slash")) assert.ok(bot.z<0)
  }
  assert.ok(widest>=wall.w/2+radius-.001)
  assert.ok(enemy.hp<100)
})

test("失去视线后只追踪最后出现的位置，不跟着墙后的移动转向",()=>{
  function pursuit(x:number) {
    const {game,bot,enemy,brain}=duel()
    bot.z=4
    enemy.z=-4
    decide(game,bot,tick)
    assert.equal(brain.target,enemy.id)
    game.map.solids=[{kind:"block",x:0,z:0,w:15,d:1,h:4,style:0}]
    game.nav=buildNavigation(game.map)
    enemy.x=x
    brain.sight=0
    const cmd=decide(game,bot,tick)
    assert.equal(brain.target,-1)
    assert.ok(cmd.sprint && !cmd.tap && !cmd.altTap)
    return cmd
  }
  assert.deepEqual(pursuit(-6),pursuit(6))
})

test("对手站在高箱上时从边沿跃起攻击，不在箱脚反复寻路",()=>{
  const {game,bot,enemy}=duel()
  game.map.solids=[{kind:"crate",x:0,z:0,w:2,d:2,h:2,style:0}]
  game.nav=buildNavigation(game.map)
  Object.assign(enemy,{z:0,y:2})
  bot.z=4
  let jumped=false
  for(let i=0;i<180 && enemy.hp===100;i++) {
    advance(game)
    if(!bot.grounded) jumped=true
  }
  assert.ok(jumped && enemy.hp<100)
})

test("面对近敌有反应时间，轻击后侧移拉开距离再进攻",()=>{
  const {game,bot,enemy}=duel()
  for(let i=0;i<14;i++) advance(game)
  assert.equal(enemy.hp,100)
  assert.equal(bot.flash,0)
  for(let i=0;i<45 && enemy.hp===100;i++) advance(game)
  assert.equal(enemy.hp,44)
  const gap=distance(bot,enemy)
  for(let i=0;i<12;i++) advance(game)
  assert.ok(distance(bot,enemy)>gap+.3)
  assert.ok(Math.abs(bot.x)>.1)
  assert.equal(enemy.hp,44)
})

test("高难度仅在看见重击起手后才有机会招架，每次起手只判断一次",()=>{
  for(const level of [0,2]) {
    const {game,bot,enemy,brain}=duel(level)
    game.random=()=>0
    const heavy=knifeTiming(true)
    enemy.flash=heavy.windup+heavy.recovery
    assert.equal(decide(game,bot,tick).reload,false)
    brain.reaction=0
    enemy.flash=heavy.recovery+.08
    const guard=decide(game,bot,tick)
    assert.equal(guard.reload,level===2)
    if(guard.reload) assert.ok(!guard.tap && !guard.altTap)
    assert.equal(decide(game,bot,tick).reload,false)
  }
})

test("刀战队友分担目标，优先接手尚无人追击的近敌",()=>{
  const {game,bot,enemy,brain}=duel()
  enemy.z=-5
  const other=game.fighters[6]
  Object.assign(other,{x:2,z:-5,hp:100,shield:0})
  for(const id of [2,3]) {
    game.fighters[id].hp=100
    game.brains[id].target=enemy.id
  }
  decide(game,bot,tick)
  assert.equal(brain.target,other.id)
})
