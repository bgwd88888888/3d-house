import assert from "node:assert/strict"
import test from "node:test"
import { createMatch,advance } from "../../lib/riftline/battle/simulation"
import { idle } from "../../lib/riftline/battle/types"
import { type Member,readCommand,receiveFrame,seat,snapshot } from "../../lib/riftline/net/protocol"
import { validRoster,validRules } from "../../lib/riftline/net/validation"
import { guestView } from "../../lib/riftline/net/view"
import { cleanName,updateRecord } from "../../lib/riftline/storage"

const rules = { map:0, goal:20, level:1, mode:0 }

test("客人可选择阵营，满员后自动补另一边，最多十人",()=>{
  const roster:Member[]=[{id:0,gun:1,name:"Leader"}]
  for (let i=1; i<10; i++) {
    assert.equal(seat(roster,0),i)
    roster.push({id:i,gun:0,name:"F"+i})
  }
  assert.equal(seat(roster,1),undefined)
  assert.equal(seat([],1),5)
  assert.ok(validRules(rules))
  assert.ok(!validRules({...rules,goal:23}))
  assert.ok(!validRules({...rules,map:6}))
  assert.ok(!validRules({...rules,level:-1}))
  assert.ok(!validRules({...rules,mode:3}))
})

test("连续输入保留单击、投掷与切枪，忽略异常方向和非法枪号",()=>{
  const first={...idle(),tap:true,grenade:true,slot:1}
  const cmd=readCommand({...idle(),yaw:NaN,forward:Infinity,slot:26},first)
  assert.ok(cmd.tap && cmd.grenade)
  assert.equal(cmd.slot,1)
  assert.equal(cmd.forward,0)
  assert.equal(cmd.yaw,0)
})

test("客端同步结算和位置，忽略旧帧，禁止呼号被解释为标记",()=>{
  const a=createMatch(rules,0,"A")
  const b=createMatch(rules,1,"B")
  const old=structuredClone(snapshot(a,[]))
  advance(a)
  a.finished=true
  a.score=[20,18]
  a.fighters[0].name="<A>test"
  const frame=structuredClone(snapshot(a,[{type:"shot",from:0,weapon:0,pos:{x:1,y:1,z:1}}]))
  receiveFrame(b,frame,5)
  receiveFrame(b,old,5)
  assert.ok(b.finished)
  assert.deepEqual(b.score,a.score)
  assert.equal(b.fighters[0].name,"Atest")
  assert.equal(b.events.length,1)
  assert.equal(b.fighters[4].z,a.fighters[4].z)
  assert.equal(cleanName("<>\n\t"),"先锋")
  const prev={matches:1,wins:1,kills:4,deaths:2,best:4,heads:1,hits:2,shots:5,assists:0}
  const next=updateRecord(prev,b,5)
  assert.equal(next.matches,2)
  assert.equal(next.wins,1)
  assert.equal(prev.matches,1)
})

test("拒绝异常阵容、计分和弹药，缺少爆炸位置的事件不进入渲染",()=>{
  const host={id:0,name:"A",gun:0}, peer={id:1,name:"B",gun:0}
  assert.ok(validRoster({type:"roster",id:1,rules,members:[host,peer]}))
  assert.ok(!validRoster({type:"roster",id:1,rules,members:[host,peer,peer]}))
  assert.ok(!validRoster({type:"roster",id:2,rules,members:[host,peer]}))
  const a=createMatch(rules,0,"A"), b=createMatch(rules,0,"B")
  advance(a)
  const good=snapshot(a,[{type:"blast",from:0},{type:"reload",from:3}])
  for (const bad of [{score:[-1,1]},{score:[1000,0]},{score:[0]},{time:Infinity}])
    receiveFrame(b,{...good,...bad},1)
  const invalid=structuredClone(good)
  invalid.fighters[5].kills=NaN
  invalid.fighters[1].clips=[]
  receiveFrame(b,invalid,1)
  assert.equal(b.time,0)
  receiveFrame(b,good,1)
  assert.equal(b.time,a.time)
  assert.deepEqual(b.events,[{type:"reload",from:3}])
})

for (const mode of [0,2]) test((mode===2?"刀战":"常规战")+"拒绝非法近战武器帧和事件，兼容未指定武器的旧房间",()=>{
  const knifeRules={...rules,mode}
  const host=createMatch(knifeRules,0,"A"), guest=createMatch(knifeRules,0,"B")
  advance(host)
  const player=host.fighters[5]
  player.melee=2
  player.nextMelee=3
  const frame=snapshot(host,[
    {type:"slash",from:5,heavy:true,melee:2},
    {type:"slash",from:5,heavy:true,melee:.5},
    {type:"hit",from:5,target:0,value:100,melee:-1},
    {type:"kill",from:5,target:0,weapon:player.gun,melee:4}
  ])
  for(const patch of [{melee:-1},{melee:4},{nextMelee:.5},{nextMelee:NaN}]) {
    const invalid=structuredClone(frame)
    Object.assign(invalid.fighters[5],patch)
    receiveFrame(guest,invalid,5)
    assert.equal(guest.time,0)
  }
  receiveFrame(guest,frame,5)
  assert.equal(guest.fighters[5].melee,2)
  assert.equal(guest.fighters[5].nextMelee,3)
  assert.deepEqual(guest.events,[frame.events[0]])
  delete player.melee
  delete player.nextMelee
  receiveFrame(guest,snapshot(host,[{type:"slash",from:5,heavy:false}]),5)
  assert.equal(guest.fighters[5].melee,0)
  assert.equal(guest.fighters[5].nextMelee,0)
  assert.equal(guest.events.length,2)
})

test("联机画面平滑移动，自己转身即时生效，断流不持续前进，复活直接对齐",()=>{
  const game=createMatch(rules,0,"A")
  const id=5, player=game.fighters[id], other=game.fighters[1]
  const client=guestView(game,id)
  client.update(.016)
  const {x,z}=player
  game.inputs[id].yaw=2.71
  game.inputs[id].forward=1
  const last=other.x
  other.x+=.45
  game.time=.05
  client.update(.016)
  const me=client.view.fighters[id]
  const proxy=client.view.fighters[1]
  assert.equal(me.yaw,2.71)
  assert.ok(proxy.x>last && proxy.x<other.x)
  for(let i=0;i<200;i++) client.update(.016)
  assert.ok(Math.hypot(me.x-x,me.z-z)<.5)
  assert.equal(player.x,x)
  assert.equal(player.z,z)
  assert.ok(client.view.time<=.151)
  player.x+=8
  player.deaths++
  player.hp=100
  client.update(.016)
  assert.equal(me.x,player.x)
  assert.equal(me.z,player.z)
})
