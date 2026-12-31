import assert from "node:assert/strict"
import test from "node:test"
import { buildMap } from "../../lib/riftline/battle/maps"
import { fighter } from "../../lib/riftline/battle/players"
import { blade, secondary } from "../../lib/riftline/catalog"
import { cycleAction, handling } from "../../lib/riftline/render/handling"
import { reloadPose } from "../../lib/riftline/render/reload"
import { sunExposure } from "../../lib/riftline/render/weaponLight"

test("检视不修改人物，瞄准、冲刺、换弹、射击、切刀和阵亡会立即收起",()=>{
  const p={...fighter(0,0,true),hp:100}
  const frozen=structuredClone(p)
  let pose=handling(undefined,p,.016,true)
  for(let i=0;i<60;i++) pose=handling(pose,p,1/60,true)
  assert.deepEqual(p,frozen)
  assert.ok(pose.inspect>.999)
  for(const state of [{aim:true},{sprint:true},{reload:.8},{cooldown:.07},{slot:2},{hp:0}])
    assert.equal(handling(pose,{...p,...state},1/60,true).inspect,0)
  for(let i=0;i<24;i++) pose=handling(pose,p,1/60,false)
  assert.ok(pose.inspect<.001)
})

test("跑步周期与刷新率无关，空中不会迈步，落地后迅速回稳",()=>{
  const p={...fighter(0,1,true),hp:100,speed:7.9,sprint:true}
  const cycle=(rate:number)=>{
    let pose=handling(undefined,p,0,false)
    for(let i=0;i<rate;i++) pose=handling(pose,p,1/rate,false)
    return pose
  }
  const slow=cycle(30),fast=cycle(144)
  assert.ok(Math.abs(slow.phase-fast.phase)<.00001)
  const airborne=handling(slow,{...p,grounded:false,vy:-6},.016,false)
  assert.equal(airborne.phase,slow.phase)
  let landed=handling(airborne,p,.016,false)
  assert.equal(landed.landing,1)
  for(let i=0;i<30;i++) landed=handling(landed,p,1/60,false)
  assert.ok(landed.landing<.001)
})

test("大幅转向时惯性有界，跨过正负半圈时不甩枪",()=>{
  const p={...fighter(0,0,true),hp:100,yaw:Math.PI-.01}
  const last=handling(undefined,p,.016,false)
  const crossing=handling(last,{...p,yaw:-Math.PI+.01},.016,false)
  assert.ok(crossing.turn>0 && crossing.turn<.002)
  const snap=handling(crossing,{...p,yaw:0,pitch:1.45},.016,false)
  assert.ok(Math.abs(snap.turn)<=.028 && Math.abs(snap.rise)<=.022)
})

test("手部从直射阳光进入半遮挡及阴影，跑到箱顶能重新见光",()=>{
  const map=buildMap(0)
  map.solids=[{kind:"block",x:-2,z:0,w:2,d:2,h:3,style:0}]
  const sun={x:-33,y:25,z:0}
  const p=fighter(0,0,true)
  assert.equal(sunExposure(p,map,sun),0)
  assert.equal(sunExposure({...p,z:1.1},map,sun),1/3)
  assert.equal(sunExposure({...p,z:1.5},map,sun),1)
  assert.equal(sunExposure({...p,x:-2,y:3},map,sun),1)
})

test("六种枪械换弹时手掌随弹匣抽出并回装，完成后准确回到握持位置",()=>{
  for(let id=0;id<blade;id++) {
    const rest=reloadPose(id,0,0)
    assert.deepEqual(reloadPose(id,1,0),rest)
    const grip=reloadPose(id,.18,0)
    const contact=Math.hypot(grip.handY-grip.magY,grip.handZ-grip.magZ-.019)
    assert.ok(reloadPose(id,.45,0).magY<rest.magY-.24)
    for(let step=18;step<=79;step++) {
      const pose=reloadPose(id,step/100,0)
      assert.ok(pose.handX===pose.magX)
      assert.ok(Math.abs(Math.hypot(pose.handY-pose.magY,pose.handZ-pose.magZ-.019)-contact)<1e-6)
      assert.equal(pose.handPitch,Math.PI/2+pose.pitch)
    }
  }
})

test("空仓手枪锁住滑套，狙击枪提栓后抽壳，泵动护木与左手同步",()=>{
  assert.equal(cycleAction(secondary,0,0,false).z,0)
  assert.ok(cycleAction(secondary,0,0,true).z>0)
  const lifted=cycleAction(3,.19,0,false)
  assert.ok(lifted.rotation>.7 && !lifted.z && lifted.reach===1)
  const pulled=cycleAction(3,.45,0,false)
  assert.ok(pulled.z>.103 && pulled.reach===1)
  assert.equal(cycleAction(3,1,0,false).reach,0)
  const pump=cycleAction(4,.28,0,false)
  assert.ok(pump.z>.075)
  const still=reloadPose(4,0,0),moving=reloadPose(4,0,pump.z)
  assert.ok(Math.abs(moving.handZ-still.handZ-pump.z)<1e-6)
})
