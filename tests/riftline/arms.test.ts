import { strict as assert } from "node:assert"
import test from "node:test"
import { Vector3 } from "three"
import { elbowPoint } from "../../lib/riftline/render/arms"

test("两手从持握切换到换弹动作时肘关节跟随腕部并保持臂长",()=>{
  for(const side of [-1,1]) {
    const base=new Vector3(side*.26,.35,-.04)
    for (let i=0;i<=30;i++) {
      const hand=new Vector3(.03,.35-.17*i/30,-.55+.29*i/30)
      const elbow=elbowPoint(base,hand,side)
      assert.ok(Math.abs(elbow.distanceTo(base)-.342)<.0001)
      assert.ok(Math.abs(elbow.distanceTo(hand)-.362)<.0001)
      assert.ok(elbow.y<base.y)
    }
    for (const hand of [base,new Vector3(0,7,1)]) {
      assert.ok(elbowPoint(base,hand,side).toArray().every(Number.isFinite))
    }
  }
})
