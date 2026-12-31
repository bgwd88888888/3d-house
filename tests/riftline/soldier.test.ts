import {strict as assert} from "node:assert"
import test from "node:test"
import {Box3, Mesh, MeshBasicMaterial, Texture, Vector3} from "three"
import {eye} from "../../lib/riftline/battle/geometry"
import {fighter} from "../../lib/riftline/battle/players"
import {weapons} from "../../lib/riftline/catalog"
import {gait, sole} from "../../lib/riftline/render/gait"
import {Palette} from "../../lib/riftline/render/kit"
import {operators} from "../../lib/riftline/render/operators"
import {pose, soldier} from "../../lib/riftline/render/soldier"

function rig(look=operators[3]) {
  const palette=new Palette()
  palette.textures.set("operators",new Texture())
  palette.textures.set("textile",new Texture())
  palette.material("shadow",()=>new MeshBasicMaterial({transparent:true}))
  return {...soldier(palette,look),step:gait(6)}
}

test("蹲走、横移与冲刺时头部保持在瞄准区域，膝盖和鞋底不穿地",()=>{
  const model=rig()
  const p=fighter(6,0,true)
  p.hp=100
  const origin=new Vector3()
  for(const action of ["walk","crouch","sprint"]) {
    p.crouch=action==="crouch"
    p.sprint=action==="sprint"
    p.speed=p.sprint ? 7.9 : p.crouch ? 2.55 : 5.45
    for(const dx of [-1,0,1]) for(let i=0;i<48;i++) {
      model.step={...gait(6),amount:1,phase:i*Math.PI/24,dx,dz:dx ? 0 : -1}
      pose(model,p,1/60)
      assert.ok(Math.abs(model.head.position.y-eye(p))<.08)
      assert.ok(Math.abs(model.head.position.z)<.2)
      for(const leg of [model.left,model.right]) {
        assert.ok(leg.bottom.getWorldPosition(origin).y>.1)
        assert.ok(leg.boot.getWorldPosition(origin).y>=sole-.001)
      }
    }
  }
})

test("大仰角端枪、俯射和换弹时枪腕连接，双臂维持骨长",()=>{
  const model=rig()
  const p=fighter(6,0,true)
  p.hp=100
  for (const pitch of [-1.47,0,1.47]) for (const gun of weapons.keys()) for (const action of ["aim","reload"]) {
    p.gun=gun
    p.slot=gun===6 ? 2 : gun===5 ? 1 : 0
    p.pitch=pitch
    p.aim=action==="aim" && p.slot!==2
    p.reload=action==="reload" ? weapons[gun].reload*.5 : 0
    model.step=gait(6)
    pose(model,p,1/60)
    for(const arm of [model.grip,model.support]) {
      assert.ok(Math.abs(arm.upper.position.distanceTo(arm.forearm.position)-.342)<.0001)
      assert.ok(Math.abs(arm.forearm.position.distanceTo(arm.glove.position)-.362)<.0001)
    }
    const hand=model.grip.glove.position.clone().sub(model.gun.position).applyQuaternion(model.gun.quaternion.clone().invert())
    const grip=p.slot===2 ? new Vector3(.035,-.088,.092) : new Vector3(.025,-.093,.053)
    assert.ok(hand.distanceTo(grip)<.001)
  }
})

test("连续切换蹲姿时头部及时对齐命中盒，落地后缓冲自动恢复",()=>{
  const model=rig()
  const p=fighter(6,0,true)
  p.hp=100
  for(const crouch of [false,true,false,true,false]) {
    p.crouch=crouch
    pose(model,p,1/120)
    assert.ok(Math.abs(model.head.position.y-eye(p))<.1)
  }
  p.grounded=false
  p.vy=-6.7
  pose(model,p,1/60)
  p.grounded=true
  p.vy=0
  pose(model,p,1/60)
  assert.ok(model.step.landing>.05)
  for(let i=0;i<20;i++) pose(model,p,1/60)
  assert.ok(model.step.landing<.001)
})

test("六个头模维持成人比例，脸部在站立和下蹲时对准同一命中高度",()=>{
  for(const look of operators) {
    const model=rig(look), p=fighter(look.team*5+look.role,1,true)
    const portrait=model.head.children.find(part=>part instanceof Mesh && part.geometry.hasAttribute("projection")) as Mesh
    assert.ok(portrait)
    const size=new Box3().setFromObject(portrait).getSize(new Vector3())
    assert.ok(size.y>.23 && size.y<.25)
    assert.ok(size.x>.135 && size.x<.16)
    const bounds=new Box3().setFromObject(model.head)
    assert.ok(bounds.max.y<1.78 && bounds.min.y>1.38)
    p.hp=100
    for(const crouch of [false,true]) {
      p.crouch=crouch
      model.step=gait(p.id)
      pose(model,p,1/60)
      assert.ok(Math.abs(model.head.position.y-eye(p))<.055)
    }
  }
})
