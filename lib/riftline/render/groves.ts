import { facets } from "./shell"
import { type Kit, pi, type Vec } from "./kit"

// Thin folded leaflets share a batch with the solid scenery. Give each fold
// an underside as the crowns are seen from both the platforms and the street.
function blade(triangles:number[],a:Vec,b:Vec,c:Vec) {
  triangles.push(...a,...b,...c,...c,...b,...a)
}

export function palm(kit:Kit,x:number,z:number,h:number,random:()=>number) {
  const lean=Math.sign(x)*(.36+random()*.71)
  const trunk=(v:number):Vec=>[x+lean*v*v,h*v,z+Math.sin(v*pi)*.24]
  for(let i=0;i<8;i++) {
    kit.beam(trunk(i/8),trunk((i+1)/8),.28-i*.017,i%2?0x79533a:0x836044,"matte",.23-i*.014)
  }
  const crown=trunk(1)
  for(let j=0;j<16;j++) {
    const yaw=j*2.4+h, length=2.55+random()*1.2
    const vx=Math.cos(yaw),vz=Math.sin(yaw),rise=2.8-j*.186
    const at=(u:number,cross=0,drop=0):Vec=>[
      vx*u*length+vz*cross,
      u*rise+Math.sin(u*pi)*.89-1.7*u*u-drop,
      vz*u*length-vx*cross
    ]
    const leaf:number[]=[]
    for(let i=0;i<15;i++) {
      const u=i/15
      const span=(.09+.62*Math.sin(u*pi))*(.74+random()*.36)
      for(const s of [-1,1]) {
        const a=at(u),b=at(u+.07)
        const tip=at(u+.21,s*span,span*.5+u*.28)
        const crease=at(u+.11,s*span*.47,span*.11)
        blade(leaf,a,b,crease)
        blade(leaf,b,tip,crease)
        blade(leaf,a,crease,tip)
      }
    }
    facets(kit,crown,leaf,[0x63792e,0x7f892d,0x58722f,0x446527][j%4])
  }
}

export function pine(kit:Kit,x:number,z:number,random:()=>number) {
  const h=5.6+random()*6.74
  const snow:number[]=[],needles:number[]=[]
  kit.tube(x,h*.43-.6,z,.063,h*.86+1.2,0x604435,"matte",undefined,.26,7)
  for(let i=0;i<8;i++) {
    const y=h*(.074+i*.106),r=h*(.309-i*.032)
    for(let j=0;j<12;j++) {
      const yaw=j*pi/6+i*1.86
      const span=r*(.56+random()*.62),height=(random()-.5)*.116
      const at=(u:number,side:number,dy:number):Vec=>[
        span*u*Math.sin(yaw+side),y+(dy+u*height)*h,span*u*Math.cos(yaw+side)
      ]
      const apex=at(0,0,.191),ridge=at(.58,0,.122),tip=at(1,0,.041+random()*.026)
      for (const s of [-1,1]) {
        const flank=at(.659+random()*.139,s*.32,.048)
        blade(snow,apex,ridge,flank)
        blade(snow,flank,tip,ridge)
        const low=at(1.023,s*.11,.014-random()*.023)
        blade(needles,flank,low,tip)
        blade(needles,flank,low,at(0,0,.082))
      }
    }
  }
  facets(kit,[x,0,z],snow,0xeaf6ff)
  facets(kit,[x,0,z],needles,0x1f4646)
}
