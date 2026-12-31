import assert from "node:assert/strict"
import test from "node:test"
import { spawn } from "../../lib/riftline/battle/players"
import { knifeTiming } from "../../lib/riftline/battle/melee"
import { axe, kukri, meleeWeapons, shovel } from "../../lib/riftline/meleeCatalog"
import { knifeFocus } from "../../lib/riftline/ui/knife"
import { touchPad } from "../../lib/riftline/ui/touch"
import { duel } from "./duel"

test("四种武器按各自动作帧判定轻重击，HUD 和触屏使用同一套名称",()=>{
  for (const melee of meleeWeapons.keys()) {
    for (const heavy of [false,true]) {
      const timing=knifeTiming(heavy,melee)
      const {game,p,q,a,step}=duel(heavy ? timing.reach-.03 : 1.56,melee)
      if (!heavy) p.pitch=a.pitch=-.27
      assert.equal(knifeFocus(game,p),timing.label)
      assert.ok(touchPad(2,melee).includes('aria-label="'+timing.label+'"'))
      if (heavy) a.altTap=true
      else a.tap=true
      step(Math.round(timing.windup*60))
      assert.equal(q.hp,100)
      step()
      assert.equal(q.hp,Math.max(0,100-timing.damage))
      assert.ok(Math.abs(p.cooldown-timing.recovery)<1e-6)
      assert.equal(game.events.find(e=>e.type==="hit")?.melee,melee)
    }
  }
})

test("尼泊尔弯刀能横扫两人，不能穿透同一方向的敌人或掩体，达到目标时停止计分",()=>{
  for (const path of ["side","line","wall","goal"]) {
    const {game,q,a,step}=duel(1.2,kukri)
    const second=game.fighters[6],third=game.fighters[7]
    Object.assign(second,{x:path==="line"?0:1.4,z:path==="line"?-2:-1.7})
    if (path==="side") Object.assign(third,{x:-1.83,z:-1.51})
    if (path==="wall") game.map.solids.push({kind:"wall",x:1,z:-1.2,w:.6,d:.3,h:3,style:0})
    if (path==="goal") game.score[0]=game.rules.goal-1
    a.altTap=true
    step(17)
    assert.equal(q.hp,0)
    assert.equal(second.hp,path==="side"?0:100)
    assert.equal(third.hp,100)
    assert.equal(game.score[0],path==="goal"?game.rules.goal:path==="side"?2:1)
  }
})

test("战斧快劈准星对头才能一击制敌，挥偏和敌人临时下蹲都只造成普通伤害",()=>{
  for (const aim of ["head","offset","crouch"]) {
    const {game,p,q,a,b,step}=duel(1.7,axe)
    assert.equal(knifeFocus(game,p),"爆头")
    a.tap=true
    step(6)
    if (aim==="offset") a.yaw=.2
    if (aim==="crouch") b.crouch=true
    step(2)
    assert.equal(q.hp,aim==="head"?0:24)
    assert.equal(p.heads,aim==="head"?1:0)
  }
})

test("工兵铲拍退受墙体阻挡，直铲距离最远但偏离轴线会打空",()=>{
  for (const wall of [false,true]) {
    const {game,q,a,step}=duel(1.8,shovel)
    if (wall) game.map.solids.push({kind:"wall",x:0,z:-2.5,w:3,d:.2,h:3,style:0})
    a.tap=true
    step(12)
    assert.equal(q.hp,48)
    assert.equal(q.z,-1.8)
    step(12)
    assert.ok(Math.abs(q.z+(wall?2.04:2.5))<.001)
  }
  for (const yaw of [0,.6]) {
    const {q,a,step}=duel(3,shovel)
    a.yaw=yaw
    a.altTap=true
    step(20)
    assert.equal(q.hp,yaw?100:0)
  }
})

test("四种重击都能正面格挡，未复活前武器与攻击时钟保持一致",()=>{
  for (const melee of meleeWeapons.keys()) {
    const {game,p,q,a,b,step}=duel(1.7,melee)
    a.altTap=true
    step(4)
    p.nextMelee=(melee+1)%4
    step(Math.round(60*knifeTiming(true,melee).windup)-4)
    b.reload=true
    step()
    assert.equal(q.hp,100)
    assert.equal(q.parries,1)
    assert.equal(p.melee,melee)
    spawn(game,p)
    assert.equal(p.melee,(melee+1)%4)
    assert.equal(p.flash,0)
  }
})
