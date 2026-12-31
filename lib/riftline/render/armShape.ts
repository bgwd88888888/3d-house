import { fabric } from "./garment"
import type { Kit, Vec } from "./kit"
import type { Operator } from "./operators"
import { drape, textile } from "./textile"

export type ArmSection=[height:number,width:number,depth:number,z?:number,fold?:number]

// Cut the sleeve in millimetres. Narrow strips straddling the side seam
// pick up the key light on one side, leaving a darker recess on the other.
export function sleeve(k:Kit,look:Operator,side:number,rings:ArmSection[],elbow=false) {
  const colors:number[]=[]
  const rows=rings.map(([y,w,d,z=0,crease=0],i)=>{
    const row:Vec[]=[]
    for(let j=0;j<16;j++) {
      const seam=j===(side===1?2:14)
      for(const offset of seam ? [-.072,0,.055] : [0]) {
        const a=j*Math.PI/8+offset
        const outer=Math.sin(a)*side
        const drag=crease*Math.sin(3*a+y*.024)
        const rise=crease*Math.cos(a*2-y*.013)*1.55
        const edge=seam && i>1 && i<rings.length-2
        const radius=drag+(edge ? offset===0 ? -1.3 : .3 : 0)
        row.push([Math.sin(a)*(w+radius),y+rise,z+Math.cos(a)*(d+radius)])
        const thread=edge ? offset===0 ? .42 : 1.13 : 1
        const shadow=1+Math.min(0,outer)*.24+Math.min(0,drag)*.054
        colors.push(thread*shadow)
      }
    }
    return row
  })
  const g=fabric(k,rows,look.shirt,textile(k,look.camo),colors)
  drape(g,elbow ? 2 : 0,elbow ? .064 : .078,rings[0][0]*.001,rings[rings.length-1][0]*.001,side)
}

export function muscle(k:Kit,look:Operator,side:number,rings:ArmSection[],forearm=false) {
  const colors:number[]=[]
  const hem=forearm ? -248 : look.id===3 ? -232 : look.id===4 ? -147 : -162
  const rows=rings.map(([y,w,d,z=0])=>Array.from({length:16},(_,j):Vec=>{
    const a=j*Math.PI/8
    const outer=Math.sin(a)*side, front=Math.cos(a)
    const distance=Math.abs(y+(forearm?0:342))
    // The two heads taper separately towards the elbow. On the forearm
    // the muscular ridge twists across to the thumb as it reaches the wrist.
    const ridge=forearm ? Math.sin(3*a+side*y*.008) : Math.cos(2*a-.37)
    const mass=Math.max(0,1-Math.abs(distance-(forearm?93:146))/102)
    const shift=mass*ridge*(look.female?1.8:3.2)
    const shadow=1-.24*Math.max(0,1-Math.abs(hem-y)/39)-.08*Math.max(0,1-distance/65)
    colors.push(shadow+.095*Math.min(0,outer)+ridge*.064*mass)
    return [Math.sin(a)*(w+shift),y,z+front*(d+shift)]
  }))
  fabric(k,rows,look.skin,"matte",colors)
}
