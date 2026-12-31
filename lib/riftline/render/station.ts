import type { Solid } from "../battle/maps"
import { wallTools } from "./details"
import { facets, quad } from "./shell"
import { type Kit, half, seeded } from "./kit"

const alloy=0x445364, white=0xe3f1fe, safety=0xfb5d20

export function drift(k:Kit,b:Solid,x:number,z:number,width:number,yaw:number) {
  const rand=seeded(Math.abs(Math.round(7*x+13*z+yaw*815)))
  const {box,point}=wallTools(k,x,z,yaw)
  const snow:number[]=[]
  const n=Math.ceil(width/.27)
  let prev
  for(let j=0;j<=n;j++){
    const offset=width*(j/n-.5)
    const amplitude=.108+rand()*.052+.091*Math.sin(offset*1.35)**2
    const corner=Math.min(1,Math.min(j,n-j)*.81)
    const bank=[point(offset,amplitude,-.052),point(offset,amplitude*.84,.103*corner),
      point(offset,amplitude*.5,.238*corner),point(offset,-.028,(.299+rand()*.18)*corner)]
    if(prev) for(let i=0;i<3;i++) quad(snow,prev[i],prev[i+1],bank[i+1],bank[i])
    prev=bank
    if(b.kind==="block" && rand()<.63) {
      const len=rand()**2*.55+.14
      k.tube(...point(offset,b.h+.12-len/2,.199),.033,len,0xbfd6df,"glass",undefined,.006,6)
    }
  }
  facets(k,[0,0,0],snow,white)
  if(b.kind!=="block")return
  for(const s of [-1,1]) {
    const edge=(width/2-.192)*s
    box(edge,b.h/2,.083,.134,b.h,.12,alloy)
    for(const y of [.5,.71,b.h-.52,b.h-.73])box(edge,y,.088,.143,.113,.131,safety)
  }
}

// Industrial plant sits on the roof slab, clear of all player movement.
export function climateUnit(k:Kit,b:Solid) {
  const {x,z,w,d,h}=b
  const along=w>d
  const {point,box}=wallTools(k,x,z,along?0:half)
  const y=h+.27
  if (b.style===2 || b.style===1) {
    box(0,y+.47,0,3.95,.94,1.86,alloy)
    box(0,y+.98,0,4.24,.14,2.02,white,"matte")
    for(const s of [-1,1]) {
      box(0,y+.5,s*.932,3.4,.58,.051,0x152136)
      for(let i=0;i<6;i++)box(0,y+.24+i*.097,s*.973,3.49,.041,.074,0x71808c)
      for(const side of [-1,1])box(side*1.81,y+.48,s*.933,.14,.963,.08,safety)
      const p=point(s*1.26,y+1.29,0)
      k.tube(...p,.39,.63,0x9aa0a5)
      k.tube(p[0],p[1]+.33,p[2],.56,.114,white,"matte")
    }
  }
  if (b.style!==3) {
    const [a,,c]=point(Math.min(w,d)*.64,y,0)
    k.tube(a,y+1.84,c,.05,3.82,alloy)
    for(const s of [1,2,3])k.tube(a,y+.7*s+.81,c,.062,.27,safety)
    k.box(a,y+3.58,c,1.17,.091,.091,alloy)
    k.tube(a,y+3.87,c,.102,.193,0xff3d1c,"lit")
    k.box(a,y+2.48,c,.44,.62,.33,0xe7ebef)
  }
}

export function snowFence(k:Kit,x:number,z:number,width:number,yaw:number,index:number) {
  const {box}=wallTools(k,x,z,yaw)
  box(0,1.405,0,width,.102,.17,white,"matte")
  const edge=width/2-.31
  box(0,.68,.015,width,.58,.021,0x4f5e72)
  for(let i=-3;i<=3;i++)box(i*width/8,.644,.052,.048,.62,.085,0x263345)
  for(const s of [-1,1]) {
    box(edge*s,1.15,.056,.063,2.31,.111,safety)
    box(edge*s,1.73,.056,.077,.459,.124,white,"matte")
    if(index%2===0)box(edge*s,2.29,.056,.114,.155,.137,0xff572e,"lit")
  }
}
