import assert from "node:assert/strict"
import test from "node:test"
import { Mesh, Vector3 } from "three"
import { meleeWeapons } from "../../lib/riftline/meleeCatalog"
import { disposeTree, Palette } from "../../lib/riftline/render/kit"
import { meleeEdge, meleeSteel } from "../../lib/riftline/render/meleeSteel"

test("每件近战武器两个视角的实际刃口均经过动作接触点",()=>{
  for(const [id,weapon] of meleeWeapons.entries()) for(const field of [false,true]) {
    const model=meleeSteel(new Palette(),id,field)
    const marks=Object.values(meleeEdge(id)).map(p=>new Vector3(...p))
    const vertex=new Vector3()
    model.traverse(mesh=>{
      if (!(mesh instanceof Mesh)) return
      const pos=mesh.geometry.getAttribute("position")
      for(let i=0;i<pos.count;i++) {
        vertex.fromBufferAttribute(pos,i)
        const match=marks.findIndex(p=>p.distanceToSquared(vertex)<1e-12)
        if (match>=0) marks.splice(match,1)
        if (!marks.length) break
      }
    })
    assert.equal(marks.length,0,weapon.name+(field?" 持械角色":" 第一人称"))
    if (field) assert.equal(model.children.length,1)
    disposeTree(model)
  }
})
