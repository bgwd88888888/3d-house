import assert from "node:assert/strict"
import test from "node:test"
import { Group, Texture, Vector3 } from "three"
import { fighter } from "../../lib/riftline/battle/players"
import { blade, secondary, weapons } from "../../lib/riftline/catalog"
import { arm, copyArm, poseArms } from "../../lib/riftline/render/arms"
import { gait } from "../../lib/riftline/render/gait"
import { Palette } from "../../lib/riftline/render/kit"
import { operators, type Operator } from "../../lib/riftline/render/operators"

function rig(look:Operator) {
  const template=new Group(), palette=new Palette()
  palette.textures.set("textile",new Texture())
  const left=arm(palette,look,-1,template), right=arm(palette,look,1,template)
  const body=template.clone(), gun=new Group()
  body.add(gun)
  return {body,gun,left:copyArm(left,body),right:copyArm(right,body)}
}

test("六名队员举枪、换弹、冲刺和挥刀时肩膀连身，手腕与手掌接合",()=>{
  for (const look of operators) {
    const {body,gun,left,right}=rig(look)
    const p=fighter(0,0,false), step=gait(0)
    for (const [id,w] of weapons.entries()) {
      p.gun=id
      p.slot=id===blade ? 2 : id===secondary ? 1 : 0
      for(const pitch of [-1.48,0,1.48]) {
        p.pitch=pitch
        for(let i=0;i<8;i++) {
          step.sprint=Number(i===1)
          step.aim=Number(i===2)
          p.reload=i>2 && i<7 ? w.reload*(i-2)*.2 : 0
          p.flash=i===7 ? id===blade ? .11 : .06 : 0
          body.rotation.set(.136*pitch-.066-step.sprint*.14,-.115+Math.cos(i)*.08,.063,"YXZ")
          poseArms(left,right,gun,p,0,step)
          body.updateMatrixWorld()
          for(const {side,upper,forearm,glove} of [left,right]) {
            const shoulder=new Vector3(side*(look.female?.161:.186),.412,-.01)
            assert.ok(upper.position.distanceTo(shoulder)<.001)
            const elbow=upper.localToWorld(new Vector3(0,-.342,0))
            assert.ok(elbow.distanceTo(forearm.getWorldPosition(new Vector3()))<.00001)
            const wrist=forearm.localToWorld(new Vector3(0,-.362,0))
            assert.ok(wrist.distanceTo(glove.getWorldPosition(new Vector3()))<.00001)
          }
        }
      }
    }
  }
})

test("枪托随肩窝转动，支撑手在泵动时沿护木后移",()=>{
  const {body,gun,left,right}=rig(operators[0])
  const p=fighter(0,4,true), step=gait(0)
  body.rotation.set(-.08,-.14,.016)
  const support=(elapsed:number)=>{
    p.cooldown=weapons[4].delay-elapsed
    poseArms(left,right,gun,p,0,step)
    body.updateMatrixWorld()
    const butt=body.worldToLocal(gun.localToWorld(new Vector3(0,-.057,.315)))
    assert.ok(butt.distanceTo(new Vector3(.12648,.416,-.09))<.0001)
    return gun.worldToLocal(left.glove.getWorldPosition(new Vector3()))
  }
  const rest=support(0), pump=support(.28)
  assert.ok(pump.z-rest.z>.075)
  assert.ok(Math.abs(pump.x-rest.x)+Math.abs(pump.y-rest.y)<.00001)
})
