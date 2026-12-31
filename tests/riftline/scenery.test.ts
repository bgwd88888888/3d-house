import { strict as assert } from "node:assert"
import test from "node:test"
import { Mesh, MeshBasicMaterial, Scene, Texture, type Material } from "three"
import { buildMap } from "../../lib/riftline/battle/maps"
import { zones } from "../../lib/riftline/catalog"
import { structure } from "../../lib/riftline/render/buildings"
import { exterior } from "../../lib/riftline/render/exterior"
import { disposeTree, Kit, Palette } from "../../lib/riftline/render/kit"
import { landmarks } from "../../lib/riftline/render/landmarks"

// Exercise actual batch merging without requiring a DOM for lettering or images.
class TestPalette extends Palette {
  image() { return new Texture() }
  material(key:string,create:()=>Material) {
    return super.material(key,key.startsWith("night-") ? ()=>new MeshBasicMaterial() : create)
  }
}

test("六图场景能合批，表面属性有效且不改动战斗碰撞体",()=>{
  for(const [index,zone] of zones.entries()) {
    const map=buildMap(index), before=structuredClone(map.solids)
    const scene=new Scene(),k=new Kit(new TestPalette())
    for(const solid of map.solids)structure(k,solid,map)
    exterior(k,map)
    landmarks(k,map)
    const group=k.finish(scene)
    let triangles=0
    for(const mesh of group.children) {
      assert.ok(mesh instanceof Mesh)
      const attrs=mesh.geometry.attributes
      for(const key of ["position","color","normal","uv"]){
        assert.equal(attrs[key].count,attrs.position.count)
        assert.ok(attrs[key].array.every(Number.isFinite),zone.name+" "+key)
      }
      triangles+=mesh.geometry.index!.count/3
    }
    assert.ok(triangles>0 && triangles<150000,zone.name+" "+triangles)
    assert.ok(group.children.length<=24,zone.name)
    assert.deepEqual(map.solids,before)
    disposeTree(scene)
  }
})
