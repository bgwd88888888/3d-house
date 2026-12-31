import { strict as assert } from "node:assert"
import test from "node:test"
import { defaultSetup } from "../../lib/riftline/catalog"
import { operatorFor } from "../../lib/riftline/render/operators"
import { save, settings } from "../../lib/riftline/storage"

test("角色选择独立保存，旧存档或异常角色号恢复默认角色",t=>{
  const original=Object.getOwnPropertyDescriptor(globalThis,"localStorage")
  t.after(()=>{
    if(original) Object.defineProperty(globalThis,"localStorage",original)
    else Reflect.deleteProperty(globalThis,"localStorage")
  })
  const data=new Map<string,string>()
  Object.defineProperty(globalThis,"localStorage",{configurable:true,value:{
    getItem:(key:string)=>data.get(key)??null,
    setItem:(key:string,value:string)=>data.set(key,value)
  }})
  assert.equal(settings().role,0)
  for(const role of [1,2,0]) {
    save("setup",{...defaultSetup,role})
    assert.equal(settings().role,role)
  }
  for(const role of [undefined,-1,3,1.2,"2",null,true]) {
    data.set("riftline.v1.setup",JSON.stringify({role,gun:3}))
    assert.equal(settings().role,0)
    assert.equal(settings().gun,3)
  }
})

test("每队自动分布两名女队员和三名男队员，真人选择优先于座位",()=>{
  for(const team of [0,1]) {
    const seats=Array.from({length:5},(_,i)=>team*5+i)
    assert.deepEqual(seats.map(id=>operatorFor(team,id).role),[0,1,2,0,1])
    for(const seat of seats) for(const role of [0,1,2]) {
      const look=operatorFor(team,seat,role)
      assert.equal(look.team,team)
      assert.equal(look.role,role)
      assert.equal(look.female,role===1)
    }
  }
})
