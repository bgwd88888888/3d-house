import * as T from "three"
import type { Kit } from "./kit"
import { addGrain } from "./surface"

export function textile(k:Kit,camo=false) {
  return k.palette.material(camo?"field-pattern":"field-weave",()=>{
    const map=k.palette.image("textile",true)
    const mat=new T.MeshStandardMaterial({map,vertexColors:true,roughness:.92,metalness:0})
    // The atlas stores grey light and shadow, centred on ~40% reflectance.
    // Keep the dye in vertex colors so all six outfits can share two materials.
    mat.color.setScalar(2.48)
    return addGrain(mat,camo?"uniform":"cloth")
  })
}

export function drape(g:T.BufferGeometry,tile:number,halfWidth:number,low:number,high:number,side=1) {
  const p=g.getAttribute("position"),uv=g.getAttribute("uv")
  for(let i=0;i<p.count;i++) {
    const u=T.MathUtils.clamp(.5+side*p.getX(i)*.48/halfWidth,.02,.98)
    const v=T.MathUtils.clamp((p.getY(i)-low)/(high-low),.02,.98)
    uv.setXY(i,(tile%3+u)/3,(1-Math.floor(tile/3)+v)/2)
  }
}
