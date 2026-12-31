import assert from "node:assert/strict"
import test from "node:test"
import { guardPose } from "../../lib/riftline/battle/melee"
import { spawn } from "../../lib/riftline/battle/players"
import { receiveFrame,snapshot } from "../../lib/riftline/net/protocol"
import { guestView } from "../../lib/riftline/net/view"
import { knifeFocus } from "../../lib/riftline/ui/knife"
import { duel } from "./duel"
import { touchPad } from "../../lib/riftline/ui/touch"

test("重刺预备期可以后撤躲开，挥空也要收刀",()=>{
  const {game,p,q,a,b,step}=duel(2.32)
  assert.equal(knifeFocus(game,p),"重刺")
  a.altTap=true
  step(4)
  assert.equal(q.hp,100)
  b.forward=-1
  step(9)
  assert.equal(knifeFocus(game,p),"")
  assert.equal(q.hp,100)
  assert.ok(p.cooldown>.5)
  a.altTap=true
  step(20)
  assert.equal(game.events.length,1)
})

test("前进重刺能跨步追上敌人，墙体同时阻挡脚步与刀尖",()=>{
  const dash=duel(4.15),walk=duel(4.15),wall=duel(2)
  wall.game.map.solids.push({kind:"wall",x:0,z:-1,w:3,d:.2,h:3,style:0})
  for (const d of [dash,walk,wall]) {
    d.a.forward=1
    d.a.altTap=d!==walk
    d.step(13)
  }
  assert.ok(dash.p.z<walk.p.z-.45)
  assert.equal(dash.q.hp,0)
  assert.ok(wall.p.z>-.7)
  assert.equal(wall.q.hp,100)
  assert.equal(knifeFocus(wall.game,wall.p),"")
})

test("刀锋到位的当帧正面格挡可拦下重刺，硬直内可以反击",()=>{
  const {game,p,q,a,b,step}=duel()
  a.altTap=true
  step(12)
  b.reload=true
  step()
  assert.equal(q.hp,100)
  assert.equal(q.guard,0)
  assert.equal(q.parries,1)
  assert.equal(guardPose(q),1)
  assert.ok(p.cooldown>.5)
  assert.equal(p.flash,0)
  assert.equal(game.events.at(-1)?.type,"parry")
  b.altTap=true
  a.shoot=true
  step(15)
  assert.equal(p.hp,0)
  assert.equal(q.hp,100)
  assert.equal(game.score[1],1)
  assert.equal(game.events.filter(e=>e.type==="slash").length,2)
})

test("格挡仅覆盖短暂正面窗口，空挡有冷却，侧后方仍可背刺",()=>{
  const {p,q,a,b,step}=duel()
  b.reload=true
  step(16)
  assert.equal(q.guard,0)
  assert.ok(q.guardCooldown!>1)
  a.tap=true
  step(6)
  assert.equal(q.hp,44)
  step(15)
  b.reload=true
  step()
  assert.equal(q.guard,0)
  assert.equal(p.hp,100)
  const rear=duel()
  rear.b.yaw=0
  rear.b.reload=true
  rear.step()
  assert.equal(knifeFocus(rear.game,rear.p),"背刺")
  rear.a.tap=true
  rear.step(6)
  assert.equal(rear.q.hp,0)
  assert.equal(rear.p.backstabs,1)
  assert.equal(rear.game.events.at(-1)?.backstab,true)
})

test("轻斩命中蹲姿，收刀末尾的单点只续一次并左右交替，复活清空预输入",()=>{
  const {game,p,q,a,b,step}=duel()
  b.crouch=true
  a.tap=true
  step(14)
  assert.equal(q.hp,44)
  a.tap=true
  step(23)
  assert.equal(q.hp,0)
  assert.deepEqual(game.events.filter(e=>e.type==="slash").map(e=>e.side),[1,-1])
  a.altTap=true
  step()
  assert.equal(game.knifeQueue[p.id],"heavy")
  spawn(game,p)
  step(20)
  assert.equal(p.flash,0)
  assert.equal(game.knifeQueue[p.id],undefined)
  assert.equal(game.events.filter(e=>e.type==="slash").length,2)
})

test("收刀末尾可以预按格挡一次，按住轻斩也能接上，正面进攻者看到预警",()=>{
  const {game,p,q,a,step}=duel()
  a.shoot=true
  step(15)
  a.reload=true
  step(6)
  assert.ok(p.guard)
  assert.equal(game.knifeQueue[p.id],undefined)
  assert.equal(knifeFocus(game,q),"对方格挡")
  step(16)
  assert.equal(p.guard,0)
  assert.equal(game.events.filter(e=>e.type==="slash").length,1)
})

test("房主同步重刺和格挡，客机动画平滑推进但不修改权威帧",()=>{
  const {game,p,a,b,step}=duel()
  const remote=duel().game
  a.altTap=true
  step(7)
  b.reload=true
  step()
  receiveFrame(remote,structuredClone(snapshot(game,game.events)),5)
  const {view,update}=guestView(remote,5)
  update(.016)
  update(.016)
  assert.ok(view.fighters[0].knifeHeavy)
  assert.ok(view.fighters[0].flash<p.flash)
  assert.equal(remote.fighters[0].flash,p.flash)
  assert.ok(view.fighters[5].guard!<remote.fighters[5].guard!)
  game.events.length=0
  step(5)
  receiveFrame(remote,structuredClone(snapshot(game,game.events)),5)
  assert.equal(remote.fighters[5].parries,1)
  assert.equal(remote.events.at(-1)?.type,"parry")
  assert.equal(remote.fighters[0].flash,0)
})

test("触屏刀战有独立轻斩、重刺和格挡按钮，其他模式保留换弹",()=>{
  const keys=touchPad(2)
  for (const label of ["轻斩","重刺","格挡"]) assert.ok(keys.includes('aria-label="'+label+'"'))
  assert.doesNotMatch(keys,/手雷|切换武器|换弹/)
  for(const mode of [0,1]) {
    assert.match(touchPad(mode),/换弹/)
    assert.doesNotMatch(touchPad(mode),/格挡/)
  }
})
