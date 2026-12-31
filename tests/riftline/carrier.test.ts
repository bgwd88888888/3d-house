import {strict as assert} from "node:assert"
import test from "node:test"
import {Group, Mesh, MeshBasicMaterial, Texture} from "three"
import {carrier} from "../../lib/riftline/render/carrier"
import {Kit, Palette} from "../../lib/riftline/render/kit"
import {operators} from "../../lib/riftline/render/operators"

test("六款上衣贴合对应肩宽，收腰且颈部保持在下颌内",()=>{
  const palette=new Palette()
  palette.image=()=>new Texture()
  for(const look of operators) {
    const k=new Kit(palette)
    carrier(k,look)
    const parts=k.finish(new Group(),false)
    let waist=0,shoulder=0,neck=0
    for(const mesh of parts.children as Mesh[]) {
      assert.ok(!(mesh.material instanceof MeshBasicMaterial))
      const {position,normal,color}=mesh.geometry.attributes
      for(let i=0;i<position.count;i++) {
        const x=Math.abs(position.getX(i)),y=position.getY(i),z=position.getZ(i)
        assert.ok(Number.isFinite(x+y+z+color.getX(i)+color.getY(i)+color.getZ(i)))
        assert.ok(Math.hypot(normal.getX(i),normal.getY(i),normal.getZ(i))>.9)
        assert.ok(z<.16 && y>-.145)
        if(y>.12 && y<.17) waist=Math.max(waist,x)
        if(y>.4 && y<.45) shoulder=Math.max(shoulder,x)
        if(y>.545 && y<.58) neck=Math.max(neck,x)
      }
    }
    assert.ok(Math.abs(shoulder-(look.female?.168:.193))<.018)
    assert.ok(waist>.11 && waist<shoulder*.85)
    assert.ok(neck>.03 && neck<(look.female?.045:.054))
  }
})
