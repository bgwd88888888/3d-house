import * as T from "three"
import { shell } from "./armorShape"
import { muscle, sleeve, type ArmSection } from "./armShape"
import { half, type Kit, type Vec } from "./kit"
import type { Operator } from "./operators"

const shade=(color:number,light:number)=>new T.Color(color).multiplyScalar(light).getHex()
const dark=0x171a20
const bare=(look:Operator)=>look.id===0 || look.id===3 || look.id===4

function patch(k:Kit,look:Operator,side:number) {
  const strap=look.id===4
  const y=strap ? -.119 : -.081
  if (strap) {
    shell(k,[0,y,-.002],[[-.028,.066,.069],[.028,.068,.07]],look.webbing,"cloth",16)
    shell(k,[0,y,-.002],[[-.025,.067,.07],[-.016,.068,.071]],look.accent,"cloth",16)
  }
  // The cloth backing and sewn chevrons follow the curve of the deltoid.
  const radius=strap ? .07 : .077
  const panel=(offset:number,height:number,width:number,depth:number,color:number,angle=0,x=0)=>{
    const g=new T.PlaneGeometry(width,height,6,1)
    g.rotateZ(angle)
    const pos=g.getAttribute("position")
    for(let i=0;i<pos.count;i++) {
      const a=(pos.getX(i)+x)/radius
      pos.setXYZ(i,Math.sin(a)*(radius+depth),pos.getY(i)+offset,Math.cos(a)*(radius+depth))
    }
    g.computeVertexNormals()
    k.add(g,[0,y,0],color,"cloth",[0,side*half,0])
  }
  const h=strap ? .052 : .081
  panel(0,h,.073,0,shade(look.webbing,.53))
  panel(0,h-.006,.068,.0011,look.accent)
  panel(0,h-.012,.062,.0022,shade(look.webbing,.68))
  for (let i=0;i<(strap ? 1 : 2);i++) {
    const dy=(strap ? 0 : .009)-i*.018
    for (const s of [-1,1]) panel(dy,.008,.026,.0032,i ? look.accent : 0xe0dccc,-s*.41,s*.011)
  }
}

export function upperSleeve(k:Kit,look:Operator,side:number) {
  const rolled=look.id===3, short=bare(look), sleeveless=look.id===4
  if (short) {
    // Stop just inside the sleeve. Cinch exposed skin underneath the armband.
    const biceps:ArmSection[]=rolled ? [[-244,54,59,-1],[-223,53,54,-1]] : [
      [-235,55,61,-2],[-204,58,65,-4],[-169,61,68,-6],[-146,60,60,-3]
    ]
    if (sleeveless) biceps.push([-124,61,61,-2],[-90,63,64,-1],[-71,67,68],[0,65,64],[34,53,50],[51,32,35],[57,1,1])
    muscle(k,look,side,[
      [-383,1,1,9],[-377,26,26,8],[-363,39,39,6],[-343,46,46,5],[-307,47,49,4],
      [-267,49,54,2],...biceps
    ])
  }
  if (!sleeveless) {
    const hem=rolled ? -232 : -162
    const lower:ArmSection[]=short ? [
      [hem,51,55,-3],[hem-1,70,73,-3],[hem+5,71,74,-3],[hem+12,69,71,-2],
      ...(rolled ? [[hem+20,75,78],[hem+37,72,76],[hem+43,69,73],[-155,71,74]] as Vec[] : [])
    ] : [
      [-381,1,1,8],[-371,37,39,8],[-342,56,56,3],[-308,58,61,0,2],
      [-286,55,56,0,-3],[-257,65,71,0,3],[-246,63,66],[-208,70,75,-3,2.5],[-174,68,73,-1,-2]
    ]
    sleeve(k,look,side,[...lower,[-122,72,74,0,1],[-66,75,76],[-22,78,76],
      [6,75,71],[38,59,56],[55,38,34],[60,1,1]])
    if (short) {
      shell(k,[0,0,0],[[hem*.001,.071,.074,-.003],[hem*.001+.006,.072,.075,-.003]],
        shade(look.shirt,.56),"cloth",16)
    }
  }
  patch(k,look,side)
}

export function lowerSleeve(k:Kit,look:Operator,side:number) {
  const short=bare(look)
  if (short) {
    muscle(k,look,side,[
      [-305,33,27,6],[-268,34,26,5],[-236,35,31,5],[-189,40,38,2],[-147,46,43,-3],
      [-102,51,50,-6],[-76,53,53,-7],[-42,51,54,-4],[-9,46,46,3],[19,38,37,6],
      [33,24,25,6],[39,1,1,6]
    ],true)
  } else {
    sleeve(k,look,side,[
      [-272,41,40],[-251,47,46],[-222,50,49],[-212,48,47,0,-1.6],[-196,54,51,3,3],
      [-182,50,48,0,-2],[-145,57,57,0,2.8],[-109,58,61,-3,-1.7],[-68,64,63,0,1.6],
      [-45,63,64],[-32,58,56],[12,52,54],[36,39,38],[45,23,21],[51,1,1]
    ],true)
  }
  // A soft wrist closure continues under the glove, covering the bend at any aim.
  shell(k,[0,0,0],[[-.359,.029,.03],[-.333,.039,.035],[-.289,.038,.036],
    [-.27,.041,.038],[-.256,.043,.042]],dark,"cloth")
  const r=short ? .042 : .048
  k.tube(0,-.261,0,r,.028,look.webbing,"cloth",undefined,.044)
  if (side<0) {
    k.tube(-r,-.261,0,.025,.013,dark,"cloth",[0,0,half])
    k.tube(-r-.007,-.261,0,.019,.003,0x3c5054,"cloth",[0,0,half])
    k.box(-r-.009,-.256,0,.002,.013,.002,0xdcdfce,"cloth")
    k.box(-r-.009,-.261,.005,.002,.002,.012,look.accent,"cloth")
  } else {
    k.box(r,-.259,0,.006,.022,.036,dark,"cloth")
    k.box(r+.004,-.259,0,.003,.011,.023,look.accent,"cloth")
  }
}

// The origin is inside the handle. Fingers wrap around its front edge and
// the thumb closes from behind, so the same grasp can roll under a handguard.
export function fieldGlove(k:Kit,look:Operator,side:number) {
  const leather=look.team ? 0x392e28 : 0x20252c
  const trim=shade(look.webbing,1.38)
  shell(k,[side*.039,0,.008],[
    [-.054,.012,.023,.011],[-.04,.021,.039,.005],[-.015,.025,.048],
    [.024,.023,.05],[.043,.018,.043],[.049,.012,.031]
  ],leather,"cloth",10,.81)
  const digit=(points:T.Vector3[],r:number,color:number)=>{
    const path=new T.CatmullRomCurve3(points)
    const g=new T.TubeGeometry(path,8,r,6)
    const tip=path.getPoint(1), normal=path.getTangent(1)
    tip.addScaledVector(normal,r*.42)
    const pos=g.getAttribute("position")
    for(let i=pos.count-7;i<pos.count;i++) {
      pos.setXYZ(i,tip.x,tip.y,tip.z)
      g.getAttribute("normal").setXYZ(i,normal.x,normal.y,normal.z)
    }
    k.add(g,[0,0,0],color,"cloth")
  }
  for(let i=0;i<4;i++) {
    const y=.032-i*.022, z=-.04+i*.002, r=.0117-i*.0006
    const point=(x:number,dy:number,dz:number)=>new T.Vector3(side*x,y+dy,z+dz)
    digit([point(.042,0,.023),point(.04,0,.003),point(.016,0,-.007),
      point(-.021+i*.003,.001,-.007),point(-.037+i*.003,.004,.016)],r,i?leather:trim)
    k.tube(side*.058,y,-.018,r,.012,trim,"cloth",[0,0,half],r*.82,7)
  }
  digit([new T.Vector3(side*.04,.017,.025),new T.Vector3(side*.019,.033,.045),
    new T.Vector3(-side*.026,.039,.043),new T.Vector3(-side*.043,.031,.006)],.014,leather)
  k.box(side*.062,-.002,.008,.006,.058,.024,trim,"cloth",.003,[.19,0,0])
}
