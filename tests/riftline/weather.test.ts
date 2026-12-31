import { strict as assert } from "node:assert"
import test from "node:test"
import { InstancedBufferGeometry, Mesh, Scene, ShaderMaterial } from "three"
import { floorAt } from "../../lib/riftline/battle/geometry"
import { buildMap } from "../../lib/riftline/battle/maps"
import { zones } from "../../lib/riftline/catalog"
import { disposeTree } from "../../lib/riftline/render/kit"
import { weather } from "../../lib/riftline/render/weather"

test("天气粒子实例只落在露天地面，所有档位共用一次绘制",()=>{
  for(const [index,zone] of zones.entries()){
    const map=buildMap(index)
    let previous=0
    for(const quality of [0,1,2]){
      const scene=new Scene()
      weather(scene,map,quality)
      assert.equal(scene.children.length,1)
      const cloud=scene.children[0]
      assert.ok(cloud instanceof Mesh && cloud.geometry instanceof InstancedBufferGeometry)
      const seeds=cloud.geometry.getAttribute("seed")
      assert.equal(cloud.geometry.instanceCount,seeds.count)
      assert.ok(seeds.count>previous && seeds.count<2100)
      previous=seeds.count
      for(let i=0;i<seeds.count;i++){
        const x=seeds.getX(i),z=seeds.getY(i)
        assert.equal(floorAt(x,z,map.solids,.68),0,zone.name)
        if(zone.theme==="garden")assert.ok(Math.max(Math.abs(x),Math.abs(z))>5.37)
        if(zone.theme==="sand")assert.ok(Math.abs(x)>2.6 || Math.abs(z)>2.19)
      }
      assert.equal(cloud.material.depthWrite,false)
      assert.equal(cloud.material.forceSinglePass,true)
      disposeTree(scene)
    }
  }
})

test("回放可以倒带天气时间，不重复上传顶点，退场回收实例和材质",()=>{
  const scene=new Scene()
  const update=weather(scene,buildMap(3),1)
  const mesh=scene.children[0]
  assert.ok(mesh instanceof Mesh && mesh.material instanceof ShaderMaterial)
  const geometry=mesh.geometry,shading=mesh.material
  const version=geometry.getAttribute("seed").version
  update(15,.01)
  assert.equal(shading.uniforms.seconds.value,15)
  update(13,.02)
  assert.equal(shading.uniforms.seconds.value,13)
  assert.equal(geometry.getAttribute("seed").version,version)
  const released:string[]=[]
  geometry.addEventListener("dispose",()=>released.push("geometry"))
  shading.addEventListener("dispose",()=>released.push("material"))
  disposeTree(scene)
  assert.deepEqual(released,["geometry","material"])
})
