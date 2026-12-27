import { strict as assert } from "node:assert"
import test from "node:test"
import { fighter } from "../../lib/riftline/battle/players"
import { footstep, gait, legAngles, shin, sole, stride, thigh } from "../../lib/riftline/render/gait"

test("站立、前进、横移和蹲下时支撑脚贴地，膝关节始终有限",()=>{
  const p=fighter(3,0,true)
  for (const crouch of [false,true]) for (const side of [-1,1]) for (const amount of [0,.5,1]) {
    p.crouch=crouch
    for (let i=0;i<64;i++) {
      const step={...gait(3),phase:i*Math.PI/32,amount,dx:Math.sin(i),dz:Math.cos(i)}
      const height=.81-Number(crouch)*.41-amount*(.062+.038*Math.cos(step.phase)**2)
      const {hip,knee,side:tilt,toe}=footstep(step,p,side,height)
      const ground=height-(thigh*Math.cos(hip)+shin*Math.cos(hip+knee))*Math.cos(tilt)-sole
      assert.ok(ground>=-.001)
      if (Math.abs(toe)<.001) assert.ok(ground<.003)
    }
  }
  for(const height of [0,.0001,1.6]) assert.ok(Object.values(legAngles(0,height,0)).every(Number.isFinite))
})

test("按实际移动距离控制步长，停步、复活跳点和腾空时不原地走动",()=>{
  const p=fighter(1,0,true), start=gait(1)
  assert.equal(stride(start,p,.02).phase,start.phase)
  p.x=.08
  const next=stride(start,p,.02)
  assert.ok(next.dx>0 && next.phase>start.phase)
  p.x=5
  assert.equal(stride(next,p,.02).phase,next.phase)
  p.x=.16
  p.grounded=false
  assert.equal(stride(next,p,.02).phase,next.phase)
})
