import type { Solid } from "../battle/maps"
import { half, type Kit, type Vec } from "./kit"
import { facets } from "./shell"

// Utilities follow a hanging curve between roof-mounted supports.
function span(k:Kit,width:number,z:number,height:number,sag:number) {
  const at=(u:number):Vec=>[width*u*.5,height-sag*(1-u*u),z]
  for(let i=-8;i<8;i++) k.beam(at(i/8),at((i+1)/8),.021,0x212436)
  return at
}

export function lightString(k:Kit,w:number,z:number,night:boolean) {
  const y=night ? 8.81:7.15
  const d=night?6.53:3.09
  for(const s of [-1,1]) {
    k.tube(s*w*.5,(d+y)/2,z,.087,y-d+.77,0x3c3135)
    k.box(s*w*.5,y,z,.23,.163,.756,0x544035)
    for(const dx of [-1,1]) k.tube(s*w*.5,y+.088,z+dx*.24,.058,.137,0xcec7b5)
  }
  const at=span(k,w,z,y,night?3.52:1.79)
  if (night) {
    span(k,w,z+.28,y+.097,1.68)
    span(k,w,z-.24,y+.097,1.36)
    for(let i=-8;i<=8;i++) {
      const [x,h,pz]=at(i/8.75)
      const red=i%3!==0
      k.box(x,h-.09,pz,.027,.198,.032,0x2a2031)
      k.tube(x,h-.37,pz,.145,.36,red?0xff462c:0xffd697,"lit",undefined,.145,10)
      for(const dir of [-1,1]) {
        k.tube(x,h-.37+dir*.179,pz,.113,.051,0x1b202b,"steel",undefined,.113,6)
        k.tube(x,h-.37+dir*.101,pz,.149,.014,red?0x872429:0xc68153,"matte",undefined,.149,8)
      }
    }
  } else {
    const palette=[0xe6b542,0xb53822,0x15897e,0xf0d8b5]
    const pennants=palette.map(()=>[] as number[])
    for(let i=-24;i<24;i++) {
      const a=at(i/24),b=at((i+.91)/24)
      const c:Vec=[(a[0]+b[0])*.5,(a[1]+b[1])*.5-.68,z+Math.sin(i*1.28)*.29]
      pennants[(i+24)%4].push(...a,...b,...c,...a,...c,...b)
    }
    pennants.forEach((flags,i)=>facets(k,[0,0,0],flags,palette[i],"cloth"))
  }
}

export function rooftop(k:Kit,b:Solid) {
  const {x,z,w,h}=b
  if (b.style===3) {
    const pz=z+.47*Math.sign(z)
    k.box(x,h+.11,pz,w-.4,.126,.37,0x474254,"steel")
    for(let i=-2;i<=2;i++) {
      k.box(x+i*.67,h+.72,pz,.066,1.37,.081,0x40353a,"steel")
      for(const s of [-1,1]) k.box(x+i*.67,h+.727,pz+s*.076,.34,.34,.041,0xff618a,"lit",0,[0,0,half*.5])
    }
    for(let i=0;i<3;i++)k.box(x,h+.48+i*.256,pz,w-.5,.063,.096,0x393342)
  } else {
    k.box(x,h+.61,z,2.83,1.06,1.77,0x2f3245,"steel")
    k.box(x,h+1.19,z,2.98,.127,1.89,0x62546d)
    for(const s of [-1,1]) {
      for(let i=0;i<6;i++)k.box(x,h+.33+i*.111,z+s*.888,2.49,.048,.096,0x161a2a)
      k.tube(x+s*1.22,h+1.48,z,.129,.73,0x3f4353)
    }
    for(let i=0;i<3;i++) k.box(x,h+.36+i*.276,z,2.967,.139,1.803,0x52445e,"steel")
    k.tube(x,h+2.25,z,.043,3.3,0x141629)
    k.box(x,h+3.23,z,1.73,.069,.081,0x141629)
    k.tube(x,h+3.94,z,.082,.153,0xff2e48,"lit")
  }
}

export function hoist(k:Kit,x:number,z:number) {
  const gold=0xf09a15
  for(const s of [-1,1]) {
    k.box(x,13.92,z+2.78*s,5.42,1.04,.889,0xd56e17)
    k.box(x,14.42,z+2.78*s,5.16,.086,.91,0x363437)
    k.box(x,7.9,z+.857*s,5.21,.765,.125,gold)
    for(let j=-5;j<=5;j++)k.box(x+j*.462,7.89,z+.857*s,.252,.757,.147,0x353439,"matte",0,[0,0,.33])
    for(const t of [-1,1]) {
      k.beam([x+t*1.81,14,z+2.71*s],[x+t*2,8.05,z+.7*s],.046,0x282d3b)
      k.tube(x+t*1.8,13.82,z+s*3.23,.34,.268,0x252b3a,"steel",[half,0,0])
      k.tube(x+t*1.8,13.82,z+s*3.37,.16,.076,gold,"steel",[half,0,0])
      k.tube(x+t*2.3,7.472,z+s*.768,.123,.112,0xff7f22,"lit")
    }
  }
  k.box(x,7.98,z,5,.5,1.8,0x37332e)
  k.tube(x,7.34,z,.32,.993,0x3c3b3c)
  k.tube(x,6.97,z,.365,.171,gold)
  const start:Vec=[x,6.86,z]
  let prev=start
  for(let j=0;j<11;j++) {
    const a=-j*.435
    const end:Vec=[x+.48*Math.cos(a)-.48,6.62+.48*Math.sin(a),z]
    k.beam(prev,end,.13,gold,"steel",j===10?.021:.13)
    prev=end
  }
}
