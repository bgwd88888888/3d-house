import { strict as assert } from "node:assert"
import test from "node:test"
import { finishProgress, newFinishes } from "../../lib/riftline/progress"
import { career } from "../../lib/riftline/storage"

test("base finishes are available and career unlocks only announce once",()=>{
  const first=career(), near={...first,best:3,heads:5,matches:4}
  const won={...near,wins:1,heads:6}, streak={...won,best:5}
  assert.deepEqual([0,1,2,3,4].map(id=>finishProgress(id,first).unlocked),[true,true,false,false,false])
  assert.deepEqual(newFinishes(first,near),[])
  assert.deepEqual(newFinishes(near,won),["赤枫","极光"])
  assert.deepEqual(newFinishes(won,streak),["曜金"])
  assert.deepEqual(newFinishes(streak,streak),[])
})
