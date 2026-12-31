import { strict as assert } from "node:assert"
import test from "node:test"
import { Mesh, MeshBasicMaterial, Vector3 } from "three"
import { fragModel } from "../../lib/riftline/render/frag"
import { disposeTree, Palette } from "../../lib/riftline/render/kit"

test("投掷物旋转时仍在原可视半径内，复制时共享弹体和识别带",()=>{
  const model=fragModel(new Palette()),copy=model.clone()
  const p=new Vector3()
  let triangles=0,reach=0
  assert.equal(model.parent,null)
  assert.equal(model.children.length,2)
  assert.ok(model.children.some(mesh=>mesh instanceof Mesh && mesh.material instanceof MeshBasicMaterial))
  for(const [i,mesh] of model.children.entries()){
    const clone=copy.children[i]
    assert.ok(mesh instanceof Mesh && clone instanceof Mesh)
    assert.equal(mesh.geometry,clone.geometry)
    assert.equal(mesh.material,clone.material)
    const positions=mesh.geometry.getAttribute("position")
    triangles+=mesh.geometry.index!.count/3
    for(let j=0;j<positions.count;j++) reach=Math.max(reach,p.fromBufferAttribute(positions,j).length())
  }
  assert.ok(reach>.108 && reach<=.13, String(reach))
  assert.ok(triangles<1100, String(triangles))
  disposeTree(model)
})
