import { type Kit, type Vec } from "./kit"
import { facets, quad } from "./shell"

// Cascading bougainvillea on a terrace or a wall. A broken silhouette makes
// identical structural modules easy to distinguish at a distance.
export function vines(k:Kit,x:number,y:number,z:number,width:number,yaw:number,random:()=>number,bloom:number) {
  const palette=[0x273e1d,0x526629,0x738534,bloom,0xffc5ab]
  const clumps=palette.map(()=>[] as number[])
  const s=Math.sin(yaw),c=Math.cos(yaw)
  for(let i=0;i<width/.13;i++) {
    const pos=i*.13-width/2
    const length=.27+random()*.36+.89*Math.max(0,Math.sin(2.72*pos+y))**5
    const weight=random()
    for(let t=0;t<length;t+=.063) {
      const f=1-t/length
      const side=pos+.11*random()+.063*Math.sin(pos+t*4)
      const out=.092+f*.096*random()
      const a:Vec=[side*c+out*s,-t,out*c-side*s]
      const angle=side*5.1+random()*4
      const flower=weight>.28 && random()<.46
      const scale=(.059+f*.095)*(flower ? .832 : 1)
      const dx=scale*Math.cos(angle),dz=scale*Math.sin(angle)
      const n=flower ? (random()>.935?4:3) : Math.floor(random()*3)
      const b:Vec=[a[0]+dx*.72-dz*.55,a[1]+scale*.23,a[2]+dz*.72+dx*.55]
      const tip:Vec=[a[0]+dx*1.45,a[1]-scale*.8,a[2]+dz*1.45]
      const d:Vec=[a[0]+dx*.72+dz*.55,a[1]+scale*.26,a[2]+dz*.72-dx*.55]
      quad(clumps[n],a,b,tip,d)
      quad(clumps[n],a,d,tip,b)
    }
  }
  clumps.forEach((leaf,i)=>{if(leaf.length) facets(k,[x,y,z],leaf,palette[i])})
}
