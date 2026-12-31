import { strict as assert } from "node:assert"
import test from "node:test"
import { InstancedBufferGeometry, Mesh, Scene, ShaderMaterial, Texture, Vector3 } from "three"
import { buildMap } from "../../lib/riftline/battle/maps"
import { contact } from "../../lib/riftline/render/impact"
import { particles, sparkPosition } from "../../lib/riftline/render/particles"
import { impactMaterial, sparkVelocity } from "../../lib/riftline/render/ricochet"

test("bullet holes face out on cover and ground without floating in the air",()=>{
  const map=buildMap(0), block=map.solids[0]
  const {x,z,h,w,d}=block
  assert.equal(contact(map,{x:x-w/2,y:1,z})?.x,-1)
  assert.equal(contact(map,{x,y:1,z:z+d/2})?.z,1)
  assert.equal(contact(map,{x,y:h,z})?.y,1)
  assert.equal(contact(map,{x,y:h+.05,z}),undefined)
  assert.equal(contact(map,{x:0,y:0,z:0})?.y,1)
})

test("同一碰撞面分别识别木箱、铁皮、雪地和石墙",()=>{
  const map=buildMap(0)
  for(const [item,expected] of [[0,"metal"],[5,"wood"],[6,"metal"],[9,"stone"]] as const){
    const solid=map.solids[item]
    const face=contact(map,{x:solid.x,y:.5,z:solid.z+solid.d/2})
    assert.equal(face?.solid,solid)
    assert.equal(impactMaterial(map,face?.solid),expected)
  }
  assert.equal(impactMaterial(buildMap(2)),"snow")
  assert.equal(impactMaterial(buildMap(1)),"stone")
})

test("金属火花从受击面外侧弹出，轨迹受重力与阻力影响",()=>{
  for(const face of [new Vector3(1,0,0),new Vector3(-1,0,0),new Vector3(0,0,1),new Vector3(0,0,-1),new Vector3(0,1,0)]) {
    for(let j=0;j<12;j++) {
      const velocity=sparkVelocity(face,{x:.6,y:-.8,z:0},4,j*.53,.37)
      assert.ok(face.dot(velocity)>0)
      assert.ok(Math.abs(new Vector3().copy(velocity).length()-4)<1e-6)
    }
  }
  const pos=sparkPosition(new Vector3(),{x:1,y:2,z:3},{x:6,y:0,z:0},.25)
  assert.ok(pos.y<2 && pos.x>1 && pos.x<2.5)
  assert.equal(pos.z,3)
})

test("曳光和火花复用受限的实例缓冲，清场不泄漏、释放不销毁共享纹理",()=>{
  const scene=new Scene(),texture=new Texture()
  const sparks=particles(scene,texture,3,true)
  const mesh=scene.children[0]
  assert.ok(mesh instanceof Mesh && mesh.geometry instanceof InstancedBufferGeometry && mesh.material instanceof ShaderMaterial)
  assert.equal(mesh.visible,false)
  const start=new Vector3(1,1,2),direction=new Vector3(0,1,-8)
  sparks.emit("trace",start,direction,.05,.01,0xffde32,.8)
  for(let i=0;i<30;i++) sparks.emit("spark",start,direction,.24,.02,0xffffff,1)
  assert.equal(scene.children.length,1)
  assert.equal(mesh.geometry.instanceCount,3)
  assert.equal(mesh.material.forceSinglePass,true)
  const tail=mesh.geometry.getAttribute("tail")
  assert.ok(tail.getZ(0)>0)
  sparks.update(.08)
  assert.equal(mesh.geometry.instanceCount,2)
  sparks.update(.17)
  assert.equal(mesh.visible,false)
  sparks.emit("flare",start,undefined,.12,.2,0xff8011,1)
  assert.equal(mesh.geometry.instanceCount,1)
  sparks.clear()
  sparks.update(.01)
  assert.equal(mesh.geometry.instanceCount,0)
  const disposed:string[]=[]
  mesh.geometry.addEventListener("dispose",()=>disposed.push("geometry"))
  mesh.material.addEventListener("dispose",()=>disposed.push("material"))
  texture.addEventListener("dispose",()=>disposed.push("texture"))
  sparks.dispose()
  assert.equal(scene.children.length,0)
  assert.deepEqual(disposed,["material","geometry"])
})
