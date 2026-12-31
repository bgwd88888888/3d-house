import * as T from "three"
import { axe, kukri } from "../meleeCatalog"
import { bladePath } from "./knifeMotion"
import type { KnifePose } from "./knifePaths"
import { handleCenter } from "./knifeSteel"
import { meleeEdge } from "./meleeSteel"

// A short exposure of the moving edge. Re-sample the motion curve so the
// trail keeps its physical length when the frame rate or replay speed changes.
export function knifeTrail(root:T.Group) {
  const steps=7, geometry=new T.BufferGeometry()
  const positions=new T.BufferAttribute(new Float32Array((steps+1)*3*3),3)
  const opacity:number[]=[], indices:number[]=[]
  for(let i=0;i<=steps;i++) {
    const a=i*3
    if (i) for(let j=0;j<2;j++) {
      const k=a+j
      indices.push(k-3,k,k-2,k-2,k,k+1)
    }
    const fade=(1-i/steps)**2
    opacity.push(.58,.77,1,.16*fade, .58,.77,1,fade, .58,.77,1,0)
  }
  geometry.setAttribute("position",positions.setUsage(T.DynamicDrawUsage))
  geometry.setAttribute("color",new T.Float32BufferAttribute(opacity,4))
  geometry.setIndex(indices)
  const mat=new T.MeshBasicMaterial({
    vertexColors:true,transparent:true,depthWrite:false,side:T.DoubleSide,blending:T.AdditiveBlending
  })
  mat.forceSinglePass=true
  const trail=new T.Mesh(geometry,mat)
  trail.frustumCulled=false
  trail.visible=false
  root.add(trail)
  const axis=new T.Euler(),origin=new T.Vector3(...handleCenter)
  const v=new T.Vector3(),end=new T.Vector3()
  return (idle:KnifePose,elapsed:number,side:number,windup:number,heavy:boolean,id:number)=>{
    const t=(elapsed-windup)/Math.min(.114,windup)
    trail.visible=(!heavy || id===kukri || id===axe) && t>-.46 && t<1.04
    if(!trail.visible) return
    const {tip,edge}=meleeEdge(id)
    end.set(...edge)
    mat.opacity=.29*Math.min(1,(t+.46)*3,(1.04-t)*2.2)
    for(let i=0;i<=steps;i++) {
      const [x,y,z,pitch,yaw,roll]=bladePath(idle,elapsed-.041*i/steps,heavy,side,id)
      axis.set(pitch,yaw,roll,"YXZ")
      for(let j=0;j<3;j++) {
        v.set(...tip).lerp(end,j===0?0:j===1?.095:.94).sub(origin).applyEuler(axis)
        positions.setXYZ(i*3+j,x+v.x,y+v.y,z+v.z)
      }
    }
    positions.needsUpdate=true
  }
}
