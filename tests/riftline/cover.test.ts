import assert from "node:assert/strict"
import test from "node:test"
import { decide } from "../../lib/riftline/battle/bots"
import { coverForReload } from "../../lib/riftline/battle/cover"
import { distance, floorAt, origin, radius, visible } from "../../lib/riftline/battle/geometry"
import { move } from "../../lib/riftline/battle/motion"
import { advance, createMatch, tick } from "../../lib/riftline/battle/simulation"
import { idle } from "../../lib/riftline/battle/types"

function duel() {
  const game=createMatch({level:1,goal:20,map:0,mode:0},0,"A",()=>.2)
  const bot=game.fighters[1],enemy=game.fighters[5]
  for (const p of game.fighters) {
    p.human=true
    p.hp=0
    p.dead=20
  }
  Object.assign(bot,{x:0,z:0,yaw:0,hp:100,shield:0,reload:1.6,human:false})
  Object.assign(enemy,{x:0,z:-9,hp:100,shield:0})
  game.map.solids=[]
  return {game,bot,enemy}
}

test("同一位置能蹲下避开对手视线时不横穿开阔地，新兵维持原有反应",()=>{
  const {game,bot,enemy}=duel()
  game.map.solids.push({kind:"crate",style:0,x:0,z:-1,w:2,d:.9,h:1.32})
  const cover=coverForReload(bot,enemy,game.map)
  assert.ok(cover?.crouch)
  assert.equal(distance(cover.pos,bot),0)
  game.rules.level=0
  assert.equal(decide(game,bot,tick).crouch,false)
  game.rules.level=1
  advance(game)
  assert.equal(bot.crouch,true)
  assert.ok(!visible(origin(bot),origin(enemy),game.map.solids))
  for(let i=0;i<99;i++) advance(game)
  assert.equal(game.brains[bot.id].cover,undefined)
  assert.equal(bot.crouch,false)
})

test("精锐换弹会移至可达掩体，记住最后可见位置，空旷处不编造掩体",()=>{
  const {game,bot,enemy}=duel()
  assert.equal(coverForReload(bot,enemy,game.map),null)
  game.map.solids.push({kind:"block",style:0,x:2,z:-1.55,w:2.8,d:1.5,h:3})
  const known=origin(enemy)
  assert.ok(visible(origin(bot),known,game.map.solids))
  for(let i=0;i<30;i++) advance(game)
  const cover=game.brains[bot.id].cover
  assert.ok(cover)
  assert.ok(!visible(origin(bot),known,game.map.solids))
  assert.ok(bot.y>=floorAt(bot.x,bot.z,game.map.solids,radius-.001))
  enemy.x=3
  advance(game)
  assert.deepEqual(cover.watch,known)
})

test("前冲会停在敌人身前，允许侧身绕行，队友、倒下或不同楼层的对手不堵路",()=>{
  const {game,bot,enemy}=duel()
  const cmd={...idle(),forward:1,sprint:true}
  bot.reload=0
  enemy.z=-2
  for(let i=0;i<30;i++) move(bot,cmd,game.map,tick,game.fighters)
  assert.ok(Math.abs(distance(bot,enemy)-radius*2)<.0001)
  for(let i=0;i<25;i++) move(bot,{...cmd,right:1},game.map,tick,game.fighters)
  assert.ok(bot.x>1 && bot.z<enemy.z)
  for (const q of [{...enemy,team:0},{...enemy,hp:0},{...enemy,y:2}]) {
    bot.x=bot.z=0
    for(let i=0;i<30;i++) move(bot,cmd,game.map,tick,[q])
    assert.ok(bot.z<enemy.z)
  }
})
