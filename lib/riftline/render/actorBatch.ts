import * as T from "three"
import type { Solid } from "../battle/maps"
import type { Point } from "../battle/types"

// Cull only when the same solid covers the entire silhouette, including the muzzle.
export function concealed(eye:Point,p:Point,solids:Solid[]) {
  const dx=p.x-eye.x,dz=p.z-eye.z
  const radius=1.55, top=p.y+2.15
  if (dx*dx+dz*dz<64) return false
  for (const b of solids) {
    if (b.h<=Math.min(eye.y,top) || b.kind!=="block") continue
    const side=Math.abs(dx)>Math.abs(dz)
    const depth=side?dx:dz
    const slab=(side ? b.x-eye.x : b.z-eye.z)*Math.sign(depth)-(side?b.w:b.d)/2+.07
    if (slab<=0 || slab>=Math.abs(depth)-radius) continue
    const near=slab/(Math.abs(depth)-radius), far=slab/(Math.abs(depth)+radius)
    if (eye.y+(top-eye.y)*(eye.y<top?near:far)>b.h-.15) continue
    const width=(side?b.d:b.w)/2-.12
    const offset=side?eye.z-b.z:eye.x-b.x, cross=side?dz:dx
    if (Math.abs(offset+near*cross)+radius*near<width &&
        Math.abs(offset+far*cross)+radius*far<width) return true
  }
  return false
}

// Cloned rigs share geometry and materials. Upload each visible joint's final
// matrix once instead of issuing separate color and shadow draws for every bot.
export function actorBatch(scene:T.Scene,roots:T.Group[]) {
  const groups=new Map<T.BufferGeometry,T.InstancedMesh>()
  const entries=roots.map(root=>{
    const parts:{ source:T.Mesh; batch:T.InstancedMesh; branches:T.Object3D[] }[]=[]
    root.traverse(obj=>{
      if (!(obj instanceof T.Mesh)) return
      let batch=groups.get(obj.geometry)
      if (!batch) {
        batch=new T.InstancedMesh(obj.geometry,obj.material,roots.length)
        batch.instanceMatrix.setUsage(T.DynamicDrawUsage)
        batch.castShadow=obj.castShadow
        batch.receiveShadow=obj.receiveShadow
        batch.frustumCulled=false
        scene.add(batch)
        groups.set(obj.geometry,batch)
      }
      const branches:T.Object3D[]=[]
      for(let node:T.Object3D|null=obj;node && node!==root;node=node.parent) branches.push(node)
      parts.push({source:obj,batch,branches})
    })
    return {root,parts}
  })
  const batches=Array.from(groups.values())
  const frustum=new T.Frustum(), matrix=new T.Matrix4(), bounds=new T.Sphere()
  function update(camera:T.PerspectiveCamera,solids:Solid[]) {
    camera.updateMatrixWorld()
    frustum.setFromProjectionMatrix(matrix.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse))
    for (const b of batches) b.count=0
    for (const {root,parts} of entries) {
      if (!root.visible) continue
      bounds.center.copy(root.position)
      bounds.center.y+=.93
      bounds.radius=3.6
      if (!frustum.intersectsSphere(bounds) || concealed(camera.position,root.position,solids)) continue
      root.updateMatrixWorld()
      for (const {source,batch,branches} of parts) {
        if (branches.some(hidden)) continue
        batch.setMatrixAt(batch.count++,source.matrixWorld)
      }
    }
    for (const b of batches) {
      b.visible=b.count>0
      if (b.visible) b.instanceMatrix.needsUpdate=true
    }
  }
  return {update,dispose:()=>batches.forEach(b=>b.dispose())}
}

const hidden=(node:T.Object3D)=>!node.visible
