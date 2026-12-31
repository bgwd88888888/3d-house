import { strict as assert } from "node:assert"
import test from "node:test"
import { Group, Mesh, Texture, Vector3 } from "three"
import { fighter } from "../../lib/riftline/battle/players"
import { footstep, gait, legAngles, shin, sole, stride, thigh } from "../../lib/riftline/render/gait"
import { disposeTree, Palette } from "../../lib/riftline/render/kit"
import { leg, poseLeg } from "../../lib/riftline/render/legs"
import { operators } from "../../lib/riftline/render/operators"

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

test("男女角色斜向冲刺和侧移时，支撑靴贴地，双脚不交叉",()=>{
  const root=new Group(),palette=new Palette(),point=new Vector3()
  palette.textures.set("textile",new Texture())
  const p=fighter(1,0,true)
  for(const look of operators.slice(0,2)) for(const side of [-1,1]) {
    const part=leg(palette,look,side,root)
    for(const sprint of [false,true]) for(const dx of [-1,-.55,.55,1]) for(let i=0;i<48;i++) {
      p.sprint=sprint
      const step={...gait(1),sprint:Number(sprint),amount:1,phase:i*Math.PI/24,dx,dz:-Math.sqrt(1-dx*dx)}
      const height=.9-.073-step.sprint*.021-Math.sin(step.phase)**2*.043
      poseLeg(part,step,p,height,0)
      part.boot.updateWorldMatrix(true,true)
      let floor=Infinity,inside=Infinity
      for(const boot of part.boot.children) {
        assert.ok(boot instanceof Mesh)
        const positions=boot.geometry.getAttribute("position")
        for(let j=0;j<positions.count;j++) {
          point.fromBufferAttribute(positions,j).applyMatrix4(boot.matrixWorld)
          floor=Math.min(floor,point.y)
          inside=Math.min(inside,side*point.x)
        }
      }
      assert.ok(floor>=-.001 && inside>0)
      if(Math.abs(footstep(step,p,side,height).toe)<.001) assert.ok(floor<.003)
    }
  }
  disposeTree(root)
})
