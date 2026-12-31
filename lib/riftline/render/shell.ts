import * as T from "three"
import { type Kit, type Surface, type Vec } from "./kit"

// Lightweight custom shapes use the same vertex layout as Kit's static batches.
export function facets(kit:Kit,xyz:Vec,triangles:number[],color:number,material:Surface="matte") {
  const geometry=new T.BufferGeometry()
  geometry.setAttribute("position",new T.Float32BufferAttribute(triangles,3))
  geometry.setAttribute("uv",new T.Float32BufferAttribute(new Float32Array(triangles.length/3*2),2))
  geometry.computeVertexNormals()
  return kit.add(geometry,xyz,color,material)
}

export function quad(triangles:number[],a:Vec,b:Vec,c:Vec,d:Vec) {
  triangles.push(...a,...b,...c,...c,...d,...a)
}
