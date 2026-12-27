import { strict as assert } from "node:assert"
import test from "node:test"
import { defaultSetup } from "../../lib/riftline/catalog"
import { createMatch } from "../../lib/riftline/battle/simulation"
import { killReplay } from "../../lib/riftline/replay"

function lethalShot() {
  const game=createMatch(defaultSetup,1,"回放")
  const watch=killReplay(0), enemy=game.fighters[5]
  const player=game.fighters[0]
  for (let i=0;i<160;i++) {
    enemy.x=i*.1
    enemy.yaw=i<120 ? 3.12 : -3.12
    game.time=i/60
    watch(game,true)
  }
  player.hp=0
  player.dead=2.6
  game.time=160/60
  game.events.push({type:"kill",from:5,target:0,head:true,weapon:0})
  assert.equal(watch(game,true),undefined)
  game.events.length=0
  return { game,watch,player,enemy }
}

test("回放冻结倒下之前的对手视角，不回滚联机数据，不重复结算",()=>{
  const { game,watch,player,enemy }=lethalShot()
  const original=enemy.clips[0]
  enemy.x=-4
  enemy.clips[0]=0
  game.time+=.32
  player.dead=2.28
  const first=watch(game,true)!
  assert.equal(first.killer,5)
  assert.equal(first.head,true)
  assert.equal(first.frame.fighters[5].clips[0],original)
  assert.ok(first.frame.fighters[5].x>4 && first.frame.fighters[5].x<7)
  let progress=0, count=0
  for (let i=135;i>=0;i--) {
    player.dead=i/60
    game.time+=1/60
    const replay=watch(game,true)!
    assert.ok(replay.progress>=progress && replay.progress<=1)
    assert.ok(Math.abs(replay.frame.fighters[5].yaw)>3)
    progress=replay.progress
    count+=replay.frame.events.filter(e=>e.type==="kill").length
  }
  assert.equal(progress,1)
  assert.equal(count,1)
  assert.equal(enemy.x,-4)
  assert.equal(enemy.clips[0],0)
  assert.equal(game.events.length,0)
  assert.deepEqual(game.score,[0,0])
  player.hp=100
  assert.equal(watch(game,true),undefined)
})

test("关闭回放时清空缓存，断帧或缺乏视角时保留常规复活界面",()=>{
  const {game,watch,player}=lethalShot()
  player.dead=2.2
  assert.ok(watch(game,true))
  assert.equal(watch(game,false),undefined)
  assert.equal(watch(game,true),undefined)
  player.hp=100
  watch(game,true)
  game.time+=3
  player.hp=0
  game.events.push({type:"kill",from:5,target:0,weapon:-1})
  assert.equal(watch(game,true),undefined)
})
