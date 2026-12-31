import assert from "node:assert/strict"
import test from "node:test"
import * as T from "three"
import type { Solid } from "../../lib/riftline/battle/maps"
import { actorBatch, concealed } from "../../lib/riftline/render/actorBatch"
import { skylight } from "../../lib/riftline/render/occlusion"

const eye={x:0,y:1.6,z:0}, target={x:0,y:0,z:-12}
const wall:Solid={x:0,z:-6,w:6,h:3,d:2,kind:"block",style:0}

test("整个人物被一面墙遮挡才剔除，探出墙边、矮墙、登高和近处人物保留",()=>{
  assert.equal(concealed(eye,target,[wall]),true)
  assert.equal(concealed(eye,{...target,x:6},[wall]),false)
  assert.equal(concealed(eye,{...target,y:3},[wall]),false)
  assert.equal(concealed({...eye,y:5},target,[wall]),false)
  assert.equal(concealed(eye,{...target,z:-7},[wall]),false)
  for (const part of [{h:1.4},{w:.3},{z:4},{z:-14},{x:2.6}])
    assert.equal(concealed(eye,target,[{...wall,...part}]),false)
  assert.equal(concealed(eye,{x:12,y:0,z:0},[{...wall,x:6,z:0,w:2,d:6}]),true)
})

test("实例绘制合并相同装备并跟随父级动作、换枪、视锥和遮挡",()=>{
  const scene=new T.Scene(),camera=new T.PerspectiveCamera(64,1,.05,100)
  camera.position.copy(eye)
  const a=new T.Group(), joint=new T.Group()
  const part=new T.Mesh(new T.BoxGeometry(),new T.MeshBasicMaterial())
  part.castShadow=true
  joint.position.y=1
  joint.add(part)
  a.add(joint)
  a.position.copy(target)
  const b=a.clone()
  b.position.set(1,0,-4)
  const batch=actorBatch(scene,[a,b])
  assert.equal(scene.children.length,1)
  const mesh=scene.children[0] as T.InstancedMesh
  assert.ok(mesh.castShadow)
  batch.update(camera,[])
  assert.equal(mesh.count,2)
  joint.visible=false
  batch.update(camera,[])
  assert.equal(mesh.count,1)
  const matrix=new T.Matrix4()
  mesh.getMatrixAt(0,matrix)
  assert.deepEqual(new T.Vector3().setFromMatrixPosition(matrix).toArray(),[1,1,-4])
  joint.visible=true
  b.position.z=8
  batch.update(camera,[wall])
  assert.ok(!mesh.visible)
  batch.update(camera,[])
  assert.equal(mesh.count,1)
  a.visible=false
  batch.update(camera,[])
  assert.ok(!mesh.visible)
  batch.dispose()
})

test("高墙遮蔽天光随距离和高度衰减，平台与台阶不会压黑地面",()=>{
  const map={w:38 as const,d:52 as const,solids:[{...wall,z:0}]}
  const {pixels,width,height}=skylight(map)
  assert.equal(pixels.length,width*height*4)
  const sample=(x:number,h=0)=>pixels[(width*(height/2)+width/2+x*5)*4+h]
  assert.ok(sample(3)>sample(4))
  assert.ok(sample(4)>sample(8))
  assert.equal(sample(8),0)
  assert.equal(sample(3,2),0)
  assert.ok(sample(3,1)>sample(3,2))
  assert.ok(!skylight({...map,solids:[{...wall,kind:"step"},{...wall,kind:"deck"}]}).pixels.some(Boolean))
})
