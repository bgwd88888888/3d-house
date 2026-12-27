import { strict as assert } from "node:assert"
import test from "node:test"
import { buildMap } from "../../lib/riftline/battle/maps"
import { contact } from "../../lib/riftline/render/impact"

test("bullet holes face out on cover and ground without floating in the air",()=>{
  const map=buildMap(0), block=map.solids[0]
  const {x,z,h,w,d}=block
  assert.equal(contact(map,{x:x-w/2,y:1,z})?.x,-1)
  assert.equal(contact(map,{x,y:1,z:z+d/2})?.z,1)
  assert.equal(contact(map,{x,y:h,z})?.y,1)
  assert.equal(contact(map,{x,y:h+.05,z}),undefined)
  assert.equal(contact(map,{x:0,y:0,z:0})?.y,1)
})
