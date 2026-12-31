import {strict as assert} from "node:assert"
import test from "node:test"
import {Group, Mesh, MeshBasicMaterial, MeshStandardMaterial} from "three"
import {fieldFrost, frostRifle} from "../../lib/riftline/render/frost"
import {Kit, Palette} from "../../lib/riftline/render/kit"

function model(field=false) {
  const kit=new Kit(new Palette())
  const pulse=field ? fieldFrost(kit) : frostRifle(kit)
  const meshes=kit.finish(new Group(),false).children as Mesh[]
  const count=meshes.reduce((n,m)=>n+m.geometry.index!.count/3,0)
  return {pulse,meshes,count,steel:kit.palette.finish("steel")}
}

test("霜狼装饰避让瞄准镜两端、枪身编号和枪口",()=>{
  const {meshes,count}=model()
  assert.equal(meshes.length,2)
  assert.ok(count<7500)
  let rings=0
  for(const mesh of meshes) {
    const points=mesh.geometry.getAttribute("position")
    const normals=mesh.geometry.getAttribute("normal")
    for(let i=0;i<points.count;i++) {
      const x=points.getX(i), y=points.getY(i), z=points.getZ(i)
      assert.ok(Number.isFinite(x+y+z))
      assert.ok(Number.isFinite(normals.getX(i)+normals.getY(i)+normals.getZ(i)))
      assert.ok(z>-.92)
      assert.ok(Math.abs(z)>.055 || y>.017)
      if(Math.abs(z)>.198 && Math.abs(z)<.216 && y>.05) {
        assert.ok(Math.hypot(x,y-.115)>.056)
        rings|=z<0 ? 1 : 2
      }
    }
  }
  assert.equal(rings,3)
})

test("发射和开镜时仅改变冷光，枪身金属与几何体保持不变",()=>{
  const {pulse,meshes,steel}=model()
  const glow=meshes.find(mesh=>mesh.material instanceof MeshBasicMaterial)
  assert.ok(glow && glow.material instanceof MeshBasicMaterial && pulse)
  assert.ok(steel instanceof MeshStandardMaterial)
  const shape=glow.geometry
  const cold=glow.material.color
  const metal=steel.color.clone()
  pulse(0)
  const idle=cold.clone()
  pulse(0,0,.08)
  assert.ok(cold.g>idle.g && cold.b>idle.b)
  pulse(0,0,0,0,1)
  assert.ok(cold.b<idle.b)
  pulse(0)
  assert.ok(cold.equals(idle))
  assert.ok(steel.color.equals(metal))
  assert.equal(glow.geometry,shape)
})

test("远景狼头、狼耳和冰晶与枪身合为一次绘制",()=>{
  const {meshes,count,steel}=model(true)
  assert.equal(meshes.length,1)
  assert.equal(meshes[0].material,steel)
  assert.ok(count<300)
  const body=meshes[0].geometry
  body.computeBoundingBox()
  assert.ok(body.boundingBox && body.boundingBox.max.y>.16 && body.boundingBox.min.z<-.8)
})
