import assert from "node:assert/strict"
import test from "node:test"
import { Texture, Vector3 } from "three"
import { knifeTiming } from "../../lib/riftline/battle/melee"
import { fighter } from "../../lib/riftline/battle/players"
import { heldBlade } from "../../lib/riftline/render/blade"
import { disposeTree, Palette } from "../../lib/riftline/render/kit"
import { meleeEdge } from "../../lib/riftline/render/meleeSteel"
import { axe, kukri, meleeWeapons, shovel } from "../../lib/riftline/meleeCatalog"

function rig() {
  const palette=new Palette()
  palette.textures.set("textile",new Texture())
  const knife=heldBlade(palette)
  const point=(heavy:boolean,id=0)=>{
    const {tip,edge}=meleeEdge(id)
    return knife.root.children[0].localToWorld(new Vector3(...(heavy ? tip : edge)))
  }
  return {knife,point}
}

test("轻斩交替穿过准星，重刺在判定帧刀尖到达准星，收势回到持刀姿态",()=>{
  const {knife,point}=rig()
  knife.pose(.15,0,.52,.38,0)
  const rest=point(true)
  for (const [heavy,side] of [[false,1],[false,-1],[true,1]] as const) {
    knife.strike(heavy)
    const {windup,recovery}=knifeTiming(heavy)
    knife.pose(.15,windup-.006,.52,.38,0)
    const before=point(heavy)
    knife.pose(.15,.006,.52,.38,0)
    const hit=point(heavy)
    assert.ok(Math.hypot(hit.x,hit.y)<1e-6)
    knife.pose(.15,.006,.52,.38,0)
    const after=point(heavy)
    if (heavy) assert.ok(before.z>hit.z && hit.z>after.z)
    else assert.ok(side*before.x>0 && side*after.x<0)
    knife.pose(.15,recovery-.006,.52,.38,0)
    assert.ok(rest.distanceTo(point(true))<1e-6)
  }
  disposeTree(knife.root)
})

test("回放中途切入与低帧率直接跟随战斗倒计时，格挡中断时不会续播",()=>{
  const {knife,point}=rig()
  const p=fighter(0,0,true)
  knife.pose(.11,0,0,0,0)
  const rest=point(true)
  for (const side of [-1,1]) for (const heavy of [false,true]) {
    p.knifeHeavy=heavy
    p.knifeSide=side
    p.flash=knifeTiming(heavy).recovery
    for(const dt of [0,1/120,1/20,.31]) {
      knife.pose(.11,dt,0,0,0,0,p)
      const hit=point(heavy)
      assert.ok(Math.hypot(hit.x,hit.y)<1e-6)
    }
    p.flash=0
    knife.pose(.11,1/60,0,0,0,0,p)
    assert.ok(rest.distanceTo(point(true))<1e-6)
  }
  knife.pose(.11,0,0,0,0,1,p)
  const guard=point(true)
  assert.ok(guard.x<0 && guard.y<-.05)
  disposeTree(knife.root)
})

test("切换近战只显示选中模型，每个轻重击的接触点按本武器节奏穿过准星",()=>{
  const {knife,point}=rig()
  const p=fighter(0,0,true)
  const models=knife.root.children[0].children.slice(0,meleeWeapons.length)
  for (const melee of [axe,kukri,shovel,0]) for (const side of [1,-1,2]) {
    const heavy=side===2
    Object.assign(p,{melee,knifeHeavy:heavy,knifeSide:side<0?-1:1})
    const {recovery}=knifeTiming(heavy,melee)
    function sample(offset:number) {
      p.flash=recovery-offset
      knife.pose(.18,1/25,.71,.48,0,0,p)
      return point(heavy,melee)
    }
    const hit=sample(0)
    assert.deepEqual(models.map(m=>m.visible),models.map((_,id)=>id===melee))
    assert.ok(Math.hypot(hit.x,hit.y)<1e-6)
    const travel=sample(.016).sub(sample(-.016))
    if (!heavy) assert.ok(travel.x*side<-.1)
    else if (melee===kukri) assert.ok(travel.x<-.13 && travel.y<-.05)
    else if (melee===axe) assert.ok(travel.y<-.15 && Math.abs(travel.x)<.08)
    else if (melee===shovel) assert.ok(travel.z<-.06 && hit.z< -1.25)
  }
  disposeTree(knife.root)
})
