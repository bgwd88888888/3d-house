import assert from "node:assert/strict"
import test from "node:test"
import {Line3, MeshBasicMaterial, Texture, Vector3} from "three"
import {guardWindow, knifeTiming} from "../../lib/riftline/battle/melee"
import {fighter} from "../../lib/riftline/battle/players"
import {blade,equipped} from "../../lib/riftline/catalog"
import {gait} from "../../lib/riftline/render/gait"
import {fieldWeapons} from "../../lib/riftline/render/guns"
import {disposeTree, Palette, type Vec} from "../../lib/riftline/render/kit"
import {handleCenter} from "../../lib/riftline/render/knifeSteel"
import {meleeEdge} from "../../lib/riftline/render/meleeSteel"
import {meleeWeapons} from "../../lib/riftline/meleeCatalog"
import {operators} from "../../lib/riftline/render/operators"
import {pose, soldier} from "../../lib/riftline/render/soldier"

function setup(id=0) {
  const palette=new Palette()
  palette.image=()=>new Texture()
  palette.material("shadow",()=>new MeshBasicMaterial({transparent:true}))
  const model={...soldier(palette,operators[id]),step:gait(id)}
  const p=fighter(id,0,false)
  p.hp=100
  p.grounded=true
  p.gun=blade
  p.slot=2
  const point=(v:Vec)=>model.gun.localToWorld(new Vector3(...v))
  function sample(flash:number) {
    p.flash=flash
    pose(model,p,0)
    const {edge,tip}=meleeEdge(p.melee??0)
    return {handle:point(handleCenter),edge:point(edge),tip:point(tip)}
  }
  return {model,p,sample,palette}
}

test("常规战角色来回切换主副武器和近战槽，回放按记录的近战武器显示",()=>{
  const {model,p,palette}=setup()
  const tools=fieldWeapons(palette)
  assert.equal(tools.length,blade+meleeWeapons.length)
  model.gun.add(...tools)
  const recorded={...p,melee:1}
  for (const melee of meleeWeapons.keys()) {
    p.melee=melee
    for (const slot of [0,2,1,2,0]) {
      p.slot=slot
      p.gun=equipped(slot,3)
      pose(model,p,1/60)
      const index=slot===2 ? blade+melee : p.gun
      assert.deepEqual(tools.filter(tool=>tool.visible),[tools[index]])
    }
    pose(model,recorded,1/60)
    assert.deepEqual(tools.filter(tool=>tool.visible),[tools[blade+recorded.melee]])
  }
  disposeTree(model.root)
})

test("轻斩左右交替，重刺明显抬手，命中时刀刃与刀尖对齐准线",()=>{
  const {p,sample}=setup()
  const rest=sample(0)
  for(const side of [-1,1]) {
    p.knifeSide=side
    const {windup,recovery}=knifeTiming(false)
    const before=sample(recovery+windup*.52)
    const contact=sample(recovery)
    const after=sample(recovery*.73)
    assert.ok(before.edge.x*side>.21 && after.edge.x*side<-.21)
    assert.ok(Math.abs(contact.edge.x)<.015)
    assert.ok(contact.edge.z<before.edge.z && contact.edge.z<after.edge.z)
  }
  p.knifeHeavy=true
  const {windup,recovery}=knifeTiming(true)
  const prep=sample(recovery+windup*.42)
  const strike=sample(recovery)
  assert.ok(prep.handle.y>rest.handle.y+.22 && prep.tip.y>1.8)
  assert.ok(Math.abs(strike.tip.x)<.015 && strike.tip.z< -1)
  assert.ok(sample(0).tip.distanceTo(rest.tip)<1e-6)
})

test("格挡时刀身横过胸前，左掌收回刀刃之后",()=>{
  const {p,sample,model}=setup(1)
  p.guard=guardWindow*.5
  const {handle,tip}=sample(0)
  const support=model.support.glove.getWorldPosition(new Vector3())
  assert.ok(handle.x>.15 && tip.x<-.15)
  assert.ok(Math.abs(tip.y-handle.y)<.08)
  assert.ok(support.z>tip.z+.08)
})

test("大俯仰角斩击时刀柄不脱手，肩部不拉长，左手避开刀锋",()=>{
  for(const id of [0,1]) {
    const {model,p,sample}=setup(id)
    for(const melee of meleeWeapons.keys()) for(const pitch of [-1.47,-.7,0,1.47]) for(const kind of [-1,1,2]) {
      p.melee=melee
      p.pitch=pitch
      p.knifeSide=kind<0 ? -1 : 1
      p.knifeHeavy=kind===2
      const {windup,recovery}=knifeTiming(p.knifeHeavy,p.melee)
      const contact=sample(recovery)
      if (pitch===0) assert.ok(Math.abs((p.knifeHeavy?contact.tip:contact.edge).x)<.015)
      for(let i=0;i<=40;i++) {
        const {handle,tip}=sample((windup+recovery)*(1-i/40))
        const palm=model.grip.glove.children[0].getWorldPosition(new Vector3())
        assert.ok(palm.distanceTo(handle)<1e-5)
        const support=model.support.glove.getWorldPosition(new Vector3())
        const nearest=new Line3(handle,tip).closestPointToPoint(support,true,new Vector3())
        assert.ok(nearest.distanceTo(support)>.125)
        for(const arm of [model.grip,model.support]) {
          const shoulder=new Vector3(arm.side*arm.shoulder,.412,-.01)
          assert.ok(arm.upper.position.distanceTo(shoulder)<1e-6)
        }
      }
    }
  }
})
