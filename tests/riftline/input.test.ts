import assert from "node:assert/strict"
import test from "node:test"
import { blade, secondary } from "../../lib/riftline/catalog"
import { axe, kukri, meleeWeapons, shovel } from "../../lib/riftline/meleeCatalog"
import { floorAt,radius } from "../../lib/riftline/battle/geometry"
import { move } from "../../lib/riftline/battle/motion"
import { advance,createMatch,tick } from "../../lib/riftline/battle/simulation"
import { idle } from "../../lib/riftline/battle/types"
import { applyHit } from "../../lib/riftline/battle/weapons"

function range(map=0,melee=0) {
  const game=createMatch({map,level:1,goal:20,mode:0,melee},0,"A",()=>.1)
  for (const p of game.fighters) {
    p.shield=0
    p.human=true
    p.cooldown=0
  }
  return game
}
test("快速点击只触发一枪，命中头部并正常结算",()=>{
  const g=range(), p=g.fighters[0]
  g.fighters[5].z=p.z-4
  g.score[0]=19
  g.inputs[0].tap=true
  advance(g)
  assert.equal(p.clips[0],29)
  assert.equal(p.shots,1)
  assert.equal(p.heads,1)
  assert.equal(p.hits,1)
  assert.equal(p.kills,1)
  assert.ok(g.finished)
  assert.ok(!g.inputs[0].tap)
})

test("短时间内命中计入助攻，长时间未受击自动回复",()=>{
  const g=range(), p=g.fighters[0], foe=g.fighters[5]
  applyHit(g,p,foe,40,false,foe,0)
  applyHit(g,g.fighters[1],foe,61,false,foe,1)
  assert.equal(p.assists,1)
  applyHit(g,g.fighters[6],p,56,false,p,0)
  for(let i=0;i<290;i++) advance(g)
  assert.equal(p.hp,44)
  for(let i=0;i<80;i++) advance(g)
  assert.ok(p.hp>57 && p.hp<65)
})

test("冲刺不能穿墙，跳跃越过矮掩体，楼梯可以双向通行",()=>{
  const g=range(), p=g.fighters[0], cmd={...idle(),forward:1,sprint:true}
  p.x=5
  for(let j=0;j<150;j++) move(p,cmd,g.map,tick)
  assert.ok(p.z>=17+2.9/2+radius-.0001)
  p.x=-4
  p.z=20.4
  for(let j=0;j<20;j++) move(p,cmd,g.map,tick)
  assert.ok(p.z>19)
  cmd.jump=true
  let onTop=false
  for(let j=0;j<55;j++) {
    move(p,cmd,g.map,tick)
    cmd.jump=false
    if (Math.abs(p.z-19)<.3 && p.y>=1) onTop=true
  }
  assert.ok(onTop && p.z<18 && p.y===0)
  p.x=-17
  p.z=14
  p.y=p.vy=0
  for(let j=0;j<57;j++) move(p,cmd,g.map,tick)
  assert.equal(p.y,1.7)
  cmd.yaw=Math.PI
  for(let j=0;j<84;j++) move(p,cmd,g.map,tick)
  assert.equal(p.y,0)
})

test("六图随机移动不越界、不穿透高墙",()=>{
  for(let k=0;k<6;k++) {
    const g=range(k), p=g.fighters[0]
    let seed=51742
    const rand=()=> (seed = Math.imul(1664525,seed)+1013904223>>>0)/4294967296
    const cmd={...idle(),forward:1,sprint:true}
    for(let j=0;j<10000;j++) {
      if (!(j%45)) cmd.yaw=rand()*Math.PI*2
      cmd.jump=rand()<.009
      const {x,z}=p
      move(p,cmd,g.map,tick)
      assert.ok(Math.hypot(p.x-x,p.z-z)<.16)
      assert.ok(Math.abs(p.x)<g.map.w/2 && Math.abs(p.z)<g.map.d/2)
      assert.ok(p.y>=floorAt(p.x,p.z,g.map.solids,radius-.001))
    }
  }
})

test("常规战第三槽使用各自装备的近战武器，切回枪械保留弹量与手雷",()=>{
  for (const [melee,weapon] of meleeWeapons.entries()) {
    const g=range(0,melee), p=g.fighters[0], q=g.fighters[5], cmd=g.inputs[0]
    p.clips=[17,5]
    q.z=p.z-1.7
    cmd.pitch=-.28
    cmd.slot=2
    for (let i=0;i<17;i++) advance(g)
    assert.equal(p.gun,blade)
    assert.equal(p.melee,melee)
    cmd.tap=true
    advance(g)
    assert.equal(q.hp,100)
    for (let i=0;i<Math.round(weapon.light.windup*60);i++) advance(g)
    assert.equal(q.hp,100-weapon.light.damage)
    assert.equal(g.events.at(-1)?.melee,melee)
    cmd.slot=1
    advance(g)
    assert.equal(p.gun,secondary)
    cmd.slot=0
    advance(g)
    assert.equal(p.gun,p.primary)
    assert.deepEqual(p.clips,[17,5])
    assert.equal(p.frag,true)
  }
})

test("常规战换刀无需复活，已出手的重击仍按原武器判定",()=>{
  const g=range(0,kukri), p=g.fighters[0], q=g.fighters[5], cmd=g.inputs[0]
  p.nextMelee=shovel
  q.z=p.z-3
  cmd.slot=2
  for (let i=0;i<17;i++) advance(g)
  assert.equal(p.melee,shovel)
  cmd.altTap=true
  advance(g)
  p.nextMelee=axe
  for (let i=0;i<19;i++) advance(g)
  assert.equal(q.hp,0)
  assert.equal(g.events.at(-1)?.melee,shovel)
  assert.equal(p.melee,shovel)
  for (let i=0;i<40;i++) advance(g)
  assert.equal(p.melee,axe)
  assert.equal(p.slot,2)
  assert.equal(g.events.filter(e=>e.type==="swap").length,2)
  assert.equal(p.deaths,0)
})

test("战术刀只击中面前最近的敌人，轻重击有冷却，切回主武器保留弹量",()=>{
  const g=range(), p=g.fighters[0], q=g.fighters[5], b=g.fighters[6], c=g.inputs[0]
  Object.assign(q,{x:p.x,z:p.z-1.4})
  Object.assign(b,{x:p.x,z:p.z-2})
  c.slot=2
  for(let i=0;i<17;i++) advance(g)
  assert.equal(p.gun,blade)
  c.tap=true
  advance(g)
  assert.equal(q.hp,100)
  for(let i=0;i<5;i++) advance(g)
  assert.equal(q.hp,44)
  assert.equal(b.hp,100)
  c.altTap=true
  advance(g)
  assert.equal(q.hp,44)
  for(let i=0;i<27;i++) advance(g)
  q.z=p.z+.8
  c.altTap=true
  for(let i=0;i<13;i++) advance(g)
  assert.equal(q.hp,44)
  assert.equal(b.hp,0)
  assert.equal(p.kills,1)
  assert.equal(p.shots,0)
  c.slot=0
  advance(g)
  assert.equal(p.clips[0],30)
  assert.equal(p.gun,p.primary)
})

test("近战不能穿过掩体，也不能攻击超出距离的单位",()=>{
  const g=range(), p=g.fighters[0], q=g.fighters[5], c=g.inputs[0]
  c.slot=2
  for(let i=0;i<17;i++) advance(g)
  Object.assign(q,{x:p.x,z:p.z-3})
  c.altTap=true
  for(let i=0;i<13;i++) advance(g)
  assert.equal(q.hp,100)
  for(let i=0;i<60;i++) advance(g)
  q.z=p.z-1.7
  g.map.solids.push({kind:"wall",x:0,z:p.z-.8,w:3,d:.2,h:3,style:0})
  c.altTap=true
  for(let i=0;i<13;i++) advance(g)
  assert.equal(q.hp,100)
  assert.equal(g.events.filter(e=>e.type==="slash").length,2)
})

test("回放期间的单次操作不会带到复活后，按住的移动键仍然有效",()=>{
  const game=range(), player=game.fighters[0], cmd=game.inputs[0]
  applyHit(game,game.fighters[5],player,100,false,player,0)
  Object.assign(cmd,{tap:true,altTap:true,jump:true,grenade:true,slot:2,reload:true,forward:1})
  while (!player.hp) advance(game)
  const z=player.z
  advance(game)
  assert.equal(player.slot,0)
  assert.equal(player.grounded,true)
  assert.equal(player.frag,true)
  assert.equal(player.clips[0],30)
  assert.ok(player.z<z)
  assert.ok(player.shield>0)
  assert.equal(game.frags.length,0)
})
