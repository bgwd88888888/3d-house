import * as T from "three"
import { half, type Kit, type Palette, type Surface, type Vec } from "./kit"

type Band=0|1|2

// Use the same relief atlas for the cheek, scales and filigree. Keep screen-left
// facing artwork on the near side and mirror it around the weapon's spine.
export function inlay(palette:Palette) {
  return palette.material("engraved",()=>{
    const map=palette.image("ember")
    return new T.MeshStandardMaterial({
      map,bumpMap:map,bumpScale:.00094,emissiveMap:map,emissive:0xffce94,emissiveIntensity:.18,
      metalness:.44,roughness:.32,vertexColors:true
    })
  })
}

function bandUv(geo:T.BufferGeometry,row:Band,reverse=false) {
  const uv=geo.getAttribute("uv")
  for (let i=0;i<uv.count;i++) {
    const u=uv.getX(i)
    uv.setXY(i,.012+(reverse?1-u:u)*.976,(2-row+.053+.894*uv.getY(i))/3)
  }
  return geo
}

export function engraving(k:Kit,row:Band,x:number,y:number,z:number,w:number,h:number,color:number) {
  const side=Math.sign(x)
  const panel=bandUv(new T.PlaneGeometry(w,h),row,side>0)
  k.add(panel,[x,y,z],color,inlay(k.palette),[0,side*half,0])
}

export function sleeve(k:Kit,row:Band,y:number,z:number,radius:number,length:number,color:number) {
  const skin=bandUv(new T.CylinderGeometry(radius,radius,length,40,1,true),row)
  k.add(skin,[0,y,z],color,inlay(k.palette),[half,0,0])
}

// Sweep a tapering oval through the control points. Vertices share a continuous
// frame around each bend to avoid visible seams between the horn segments.
export function plume(k:Kit,path:Vec[],base:number,color:number,flat=.65,surface:Surface="steel") {
  const curve=new T.CatmullRomCurve3(path.map(v=>new T.Vector3(...v)))
  const segments=path.length*3
  const tube=new T.TubeGeometry(curve,segments,base,8,false)
  const pos=tube.getAttribute("position"), v=new T.Vector3()
  for (let i=0;i<=segments;i++) {
    const u=i/segments
    const scale=(1-u**1.55)*(.92+.08*Math.cos(u*13))
    const center=curve.getPointAt(u)
    for(let j=i*9;j<i*9+9;j++) {
      v.fromBufferAttribute(pos,j).sub(center).multiplyScalar(Math.max(.012,scale))
      v.x*=flat
      v.add(center)
      pos.setXYZ(j,v.x,v.y,v.z)
    }
  }
  tube.computeVertexNormals()
  k.add(tube,[0,0,0],color,surface)
}
