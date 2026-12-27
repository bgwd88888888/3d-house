import {strict as assert} from "node:assert"
import test from "node:test"
import {createMatch} from "../../lib/riftline/battle/simulation"
import {defaultSetup} from "../../lib/riftline/catalog"
import {announcement} from "../../lib/riftline/radio"

test("阵营语音在比分跨过阈值时触发，结算提示优先于连杀",()=>{
  const game=createMatch(defaultSetup,0,"先锋")
  assert.equal(announcement(game,5,-1),"start")
  game.time=90
  game.score=[33,35]
  assert.equal(announcement(game,5,34),"five")
  assert.equal(announcement(game,5,35),undefined)
  assert.equal(announcement(game,0,33),undefined)
  game.score=[37,39]
  assert.equal(announcement(game,5,38),"last")
  game.score[1]++
  game.fighters[5].streak=3
  game.events=[{type:"kill",from:5,target:1}]
  game.finished=true
  assert.equal(announcement(game,5,39),"won")
  assert.equal(announcement(game,0,37),"lost")
  game.score=[30,30]
  assert.equal(announcement(game,5,30),"draw")
})

test("只播报玩家自己的爆头、连杀与投掷",()=>{
  const game=createMatch(defaultSetup,0,"先锋")
  game.events=[{type:"throw",from:0}]
  assert.equal(announcement(game,0,0),"grenade")
  assert.equal(announcement(game,1,0),undefined)
  game.events=[{type:"kill",from:0,target:5,head:true}]
  const p=game.fighters[0]
  p.kills=p.streak=1
  assert.equal(announcement(game,0,0),"first")
  p.kills=6
  assert.equal(announcement(game,0,0),"precision")
  for(const [n,cue] of ["double","triple","fourth","streak"].entries()) {
    p.streak=n+2
    assert.equal(announcement(game,0,0),cue)
  }
  assert.equal(announcement(game,1,0),undefined)
})
