import * as T from "three"
import type { Arena } from "../battle/maps"
import type { Point } from "../battle/types"
import { bitmap, seeded } from "./kit"

export function contact(map:Arena,p:Point) {
  if (Math.abs(p.y)<.001) return {x:0,y:1,z:0,offset:.009}
  for (const b of map.solids) {
    const dx=Math.abs(p.x-b.x)-b.w/2, dz=Math.abs(p.z-b.z)-b.d/2
    if (p.y>b.h+.001 || dx>.001 || dz>.001) continue
    if (Math.abs(p.y-b.h)<.001) return {x:0,y:1,z:0,offset:.009,solid:b}
    const block=b.kind==="block", wide=map.index>=4
    const offset=block ? (wide?.084:.026) : b.kind==="wall"?.033:.017
    if (Math.abs(dx)<.001) return {x:Math.sign(p.x-b.x),y:0,z:0,offset,solid:b}
    if (Math.abs(dz)<.001) return {x:0,y:0,z:Math.sign(p.z-b.z),offset,solid:b}
  }
}

function hole() {
  return bitmap(128,128,c=>{
    const random=seeded(724)
    c.translate(64,64)
    const halo=c.createRadialGradient(0,0,0,0,0,58)
    halo.addColorStop(.25,"#151019dc")
    halo.addColorStop(1,"#25201d00")
    c.fillStyle=halo
    c.fillRect(-64,-64,128,128)
    for (let i=0;i<60;i++) {
      c.rotate(random()*2)
      c.fillStyle=i%4 ? "#16121591" : "#e8d9b88c"
      c.fillRect(17+random()*38,0,1+random()*10,2+random()*3)
    }
    for (const [r,fill] of [[28,"#decfb7b3"],[22,"#252023"],[15,"#070913"]] as const) {
      c.beginPath()
      for(let j=0;j<20;j++){
        const d=r*(.77+random()*.37)
        c.lineTo(Math.sin(j*.314)*d,Math.cos(j*.314)*d)
      }
      c.closePath()
      c.fillStyle=fill
      c.fill()
    }
  })
}

export function impacts(scene:T.Scene, map:Arena) {
  const max=76, tmp=new T.Object3D()
  const decal=new T.InstancedMesh(new T.PlaneGeometry(.146,.146),new T.MeshBasicMaterial({
    map:hole(),transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-2
  }),max)
  decal.frustumCulled=false
  decal.count=0
  decal.renderOrder=1
  scene.add(decal)
  let index=0
  function mark(pos:Point,face=contact(map,pos)) {
    if (!face) return false
    const normal=new T.Vector3(face.x,face.y,face.z)
    tmp.position.copy(pos).addScaledVector(normal,face.offset)
    tmp.lookAt(tmp.position.clone().add(normal))
    tmp.rotateZ(Math.random()*6.28)
    tmp.scale.setScalar(.76+Math.random()*.39)
    tmp.updateMatrix()
    decal.setMatrixAt(index++%max,tmp.matrix)
    decal.count=Math.min(index,max)
    decal.instanceMatrix.needsUpdate=true
    return true
  }
  function dispose() {
    decal.removeFromParent()
    decal.dispose()
    decal.geometry.dispose()
    decal.material.map?.dispose()
    decal.material.dispose()
  }
  return { mark,clear:()=>{decal.count=index=0},dispose }
}
