import * as T from "three"
import { shell } from "./armorShape"
import { handleCenter } from "./knifeSteel"
import { half, type Kit } from "./kit"

export const center=handleCenter[2], rubber=0x1c232b, gunmetal=0x36414e, silver=0xb8cad2
type Section=[height:number,left:number,right:number,halfDepth:number]
type Bevel=[fraction:number,thickness:number,color:number,offset?:number]

// Preserve a hard crease across the grind and a continuous normal along it.
// Offset displaces both faces together, e.g. the stamped ribs of the spade.
export function facet(k:Kit,sections:Section[],cuts:Bevel[],field:boolean) {
  for(let strip=0;strip<cuts.length-1;strip++) {
    const pos:number[]=[],indices:number[]=[]
    for(const side of [1,-1]) {
      const start=pos.length/3
      for(const [y,l,r,d] of sections) {
        const i=pos.length/3
        for(const [f,h,,offset=0] of [cuts[strip],cuts[strip+1]]) {
          pos.push(l+(r-l)*f,y,d*(side*h+offset))
        }
        if (i===start) continue
        if (side===1) indices.push(i-2,i-1,i,i,i-1,i+1)
        else indices.push(i-2,i,i-1,i,i+1,i-1)
      }
    }
    const g=new T.BufferGeometry()
    g.setAttribute("position",new T.Float32BufferAttribute(pos,3))
    g.setAttribute("uv",new T.Float32BufferAttribute(new Float32Array(pos.length/3*2),2))
    g.setIndex(indices)
    g.computeVertexNormals()
    const tint=cuts[strip][2]
    k.add(g,[0,0,center],tint,!field && tint>=silver?"chrome":"steel")
  }
}

export function rivet(k:Kit,x:number,y:number,z:number,r:number,finish=silver) {
  for(const s of [1,-1]) {
    k.tube(x,y,center+s*z,r,.0025,rubber,"steel",[half,0,0])
    k.tube(x,y,center+s*(z+.0014),r*.77,.002,finish,"chrome",[half,0,0],r*.77,8)
    k.tube(x,y,center+s*(z+.0026),r*.42,.0005,rubber,"steel",[half,0,0],r*.42,6)
  }
}

export function haft(k:Kit,field:boolean,grip:number,trim:number) {
  shell(k,[0,0,center],[[-.19,.031,.032],[-.174,.034,.035],[-.158,.027,.03],[-.092,.029,.031],
    [-.04,.027,.029],[-.025,.032,.033],[-.012,.032,.032]],grip,field?"steel":"matte",field?8:14,.78)
  for (const y of [-.181,-.022]) {
    shell(k,[0,y,center],[[-.004,.035,.036],[.004,.035,.036]],trim,"steel",field?8:14,.78)
  }
  if(field) return
  for(let i=0;i<8;i++) {
    const y=-.043-.016*i
    const r=.03+.0017*Math.cos((y+.098)*38)
    const ring=shell(k,[0,0,0],[[-.002,r,r+.001],[.002,r,r+.001]],rubber,"matte",14,.78)
    ring.rotateZ(.17).translate(0,y,center)
  }
}
