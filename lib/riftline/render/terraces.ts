import type { Solid } from "../battle/maps"
import { vines } from "./climbers"
import { wallTools } from "./details"
import { type Kit, half, seeded } from "./kit"

export function terrace(k:Kit,b:Solid,x:number,z:number,width:number,yaw:number) {
  const {h,style}=b
  const {box,point}=wallTools(k,x,z,yaw)
  const rand=seeded(1275+Math.round(Math.abs(x*53+z*124+yaw*441)))
  const bars=Math.max(2,Math.ceil(width/1.68))
  const edge=width-.28
  const wood=0x85492b, dark=0x422d28
  if(style===4) {
    box(0,h+.146,.023,width,.086,.209,wood,"matte")
    for(let i=0;i<bars;i++)
      box((i+.5-bars*.5)*edge/bars,h+.42,0,edge/bars-.052,.5,.087,0x335d69,"glass")
    box(0,h+.678,0,width,.062,.137,dark)
  } else {
    box(0,h+.252,-.04,width,.278,.175,0xfff0d5,"matte")
    box(0,h+.36,.036,width,.128,.19,wood,"matte")
    if(Math.abs(yaw)!==half || style===3) {
      const span=width*(.5+rand()*.25)
      vines(k,...point((width-span)*(.5-rand()),h+.49,.121),span,yaw,rand,style===0?0xe23784:0xd44342)
    }
  }
  if(width>4) for (const s of [-1,1]) {
    const post=(width*.5-.39)*s
    box(post,h-.67,.164,.074,1.19,.15,dark)
    box(post,h-.672,.249,.026,.94,.033,0xffcd83,"lit")
  }
}

export function pergola(k:Kit,b:Solid) {
  const {x,z,w,d,h}=b
  const wide=w>d,span=wide ? w:d,depth=wide ? d:w
  const {box,point}=wallTools(k,x,z,wide?0:half)
  const y=h+2.2
  for(const s of [-1,1]) {
    const edge=s*(depth*.5-.45)
    box(0,y,edge,span-.52,.19,.117,0x5d3827,"matte")
    box(0,y-.079,edge+.064,span-.78,.042,.02,0xffd486,"lit")
    for (const a of [-1,1]) box(a*(span*.5-.53),h+1,edge,.168,2.03,.181,0x6b4533,"matte")
  }
  for(let i=0;i<span-.34;i+=.38) box(i-(span-.34)/2,y+.154,0,.12,.161,depth-.32,0x90532c,"matte")
  for(const s of [-1,1]) {
    const [px,py,pz]=point(s*(span*.5-.5),y-.18,0)
    k.tube(px,py,pz,.072,.39,0xffe1ac,"lit")
  }
}

export function portico(k:Kit,x:number,z:number,width:number,yaw:number,h:number,index:number) {
  const {box,point}=wallTools(k,x,z,yaw)
  const count=Math.floor(width/1.36)
  const dark=0x44342c
  if(index%2===0) {
    for(let i=0;i<6;i++)box((i-2.5)*.19,2.36,.16,.114,4.46,.245,0x92512c,"matte")
    box(0,2.08,.305,.15,1.21,.09,dark)
    box(0,2.08,.36,.082,1.12,.037,0xffce94,"lit")
    for(let j=1;j<count;j++)box(width*(j/count-.5),2.77,.057,.058,2.23,.14,dark)
  }
  box(0,1.57,.067,width,.148,.16,0xffe8c9,"matte")
  box(0,1.48,.137,width,.052,.09,0xffbd84,"lit")
  const r=seeded(index+Math.round(z*x))
  vines(k,...point((index%2-.5)*width*.55,h+.147,.168),width*.39,yaw,r,0xdb2786)
}
