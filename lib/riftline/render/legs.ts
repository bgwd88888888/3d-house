import { Color, type Group } from "three"
import type { Fighter } from "../battle/types"
import { shell } from "./armorShape"
import { fabric } from "./garment"
import { Kit, type Palette, type Vec } from "./kit"
import { footstep, type Gait, shin, sole, thigh } from "./gait"
import type { Operator } from "./operators"
import { drape, textile } from "./textile"

const rubber=0x191c1e
type Cut = [y:number, width:number, depth:number, z:number, fold?:number, shade?:number]
const tint=(color:number,v:number)=>new Color(color).multiplyScalar(v).getHex()

// Use the same millimetre fabric grid as the shirt. Let the inseam run
// inwards at the seat while the outside of the leg tapers to the knee.
function trouser(k:Kit,look:Operator,side:number,cut:Cut[],upper=false) {
  const shade:number[]=[]
  const slash:Vec[]=[]
  const rows=cut.map(([y,w,d,z,fold=0,level=1])=>{
    const seat=upper ? Math.min(1,Math.max(0,(y+173)/92)) : 0
    const fit=look.female ? .91+seat*.09 : 1
    const row=Array.from({length:16},(_,j):Vec=>{
      const a=j*Math.PI/8, x=Math.sin(a), depth=Math.cos(a)
      const out=side*x, inside=Math.max(0,-out)*seat
      const drag=Math.sin(3*a+y*.027+side)
      const ridge=fold*(.62*drag+.38*Math.sin(a*5-y*.013))
      const roll=Math.abs(fold)*(out+depth*.72+Math.sin(a*2+y*.009)*.87)
      const bridge=inside*Math.min(1,Math.max(0,(56-y)/32))
      const bulge=inside*(look.female?17:13)+bridge*23
      shade.push(level*(1+.13*out+.06*depth+.037*ridge-.05*inside))
      return [x*(w*fit+ridge+bulge),y+roll,z+depth*(d*fit+ridge+inside*16+bridge*18)]
    })
    if(upper && y>=-147 && y<=-51) {
      // Follow the creases with the pocket opening, including the slimmer cut.
      const u=8-side*(1-(y+51)/32), j=Math.floor(u), t=u-j
      const seam=row[j].map((p,i)=>(p+(row[j+1][i]-p)*t)*.001)
      slash.push([seam[0]+side*.0015,seam[1],seam[2]-.0015])
    }
    return row
  })
  const cloth=fabric(k,rows,look.pants,textile(k,look.camo),shade)
  if(upper) drape(cloth,1,.116,-.438,.061,side)
  else drape(cloth,2,.079,-.378,.049,side)
  for(let i=1;i<slash.length;i++) k.beam(slash[i-1],slash[i],.0032,tint(look.pants,.48),side<0 && look.camo ? "uniform" : "cloth")
}

function thighGear(k:Kit,look:Operator,side:number) {
  const seam=tint(look.pants,.46)
  const width=look.female ? .085 : .094
  const x=side*width
  const finish=side<0 && look.camo ? "uniform" : "cloth"
  k.beam([x,-.149,-.009],[x*.82,-.338,.003],.0024,seam,finish)
  if (side<0) {
    shell(k,[x*.94,-.219,.004],[
      [-.077,.012,.051],[-.063,.021,.064],[.044,.027,.068],[.061,.014,.062]
    ],look.pants,finish,10,.54)
    k.box(x-.021,-.184,.004,.009,.039,.128,seam,finish,0,[0,0,-.053])
    k.box(x-.023,-.18,.004,.01,.033,.126,look.pants,finish,0,[0,0,-.053])
    k.box(x-.021,-.233,.004,.006,.061,.008,tint(look.pants,.78),finish)
    return
  }
  // One low-profile webbing strap follows the quadriceps, below the pocket.
  shell(k,[0,-.211,-.004],[
    [-.014,width-.001,width+.008],[-.011,width+.002,width+.012],
    [.011,width+.005,width+.014],[.014,width+.001,width+.012]
  ],tint(look.webbing,.79),"cloth",16)
  k.box(width*.52,-.211,-width*.99,.032,.029,.01,rubber,"cloth",0,[0,-.49,0])
  shell(k,[x+.008,-.193,-.013],[
    [-.092,.015,.021],[-.079,.024,.033],[.031,.028,.05],[.062,.024,.043]
  ],look.webbing,"cloth",10,.57)
  k.box(x+.009,-.117,-.019,.039,.048,.061,rubber,"cloth",.006)
  k.box(x+.012,-.095,.04,.035,.045,.097,0x26282b,"cloth",.006,[-.37,0,0])
  k.box(x+.013,-.077,.083,.039,.047,.013,rubber,"cloth",0,[-.37,0,0])
  k.box(x+.035,-.166,-.019,.006,.026,.076,rubber,"cloth")
  k.tube(x+.04,-.166,.004,.006,.004,0x818180,"cloth",[0,0,Math.PI/2],.006,8)
}

function kneePatch(k:Kit,look:Operator) {
  const shade:number[]=[]
  const fit=look.female ? .91 : 1
  const rows=[[-69,39,88],[-55,53,89],[-37,56,87],[-12,58,89],[21,56,86],[38,49,78],[46,36,70]]
  const patch=rows.map(([y,w,d],i)=>Array.from({length:9},(_,j):Vec=>{
    const x=(j-4)*w*.25
    const edge=!i || i===rows.length-1 || !j || j===8
    shade.push(edge ? .48 : i===2 || i===4 ? .89 : 1.14)
    return [x*fit,y,(x*x*.011-d+(edge?2:0))*fit]
  }))
  const panel=fabric(k,patch,tint(look.webbing,1.21),textile(k,look.camo),shade,-1,22)
  drape(panel,4,.062,-.071,.049)
}

function bootModel(k:Kit,look:Operator) {
  const leather=look.team ? 0x635242 : 0x292e34
  const trim=look.team ? 0x39312b : 0x1c2025
  const lace=look.team ? 0x968367 : 0x52585b
  shell(k,[0,0,0],[
    [-sole,.058,.134,-.062],[-.076,.062,.143,-.065],[-.062,.061,.145,-.064]
  ],rubber,"matte",14,.58)
  shell(k,[0,0,0],[
    [-.063,.061,.144,-.064],[-.052,.062,.142,-.064],[-.034,.061,.136,-.063],
    [-.021,.059,.121,-.054],[.008,.053,.092,-.03],[.032,.055,.075,-.008],
    [.048,.056,.066,.001],[.054,.051,.057,.003],[.055,.039,.045,.003]
  ],leather,"matte",14,.68)
  shell(k,[0,0,0],[
    [-.064,.062,.143,-.065],[-.053,.064,.146,-.065],[-.043,.063,.144,-.065]
  ],trim,"matte",14,.62)
  shell(k,[0,0,0],[
    [.034,.055,.074,-.006],[.04,.059,.074,-.005],[.054,.057,.067,.001],[.058,.048,.054,.002]
  ],trim,"matte",12,.83)
  for(let i=0;i<4;i++) {
    const y=.001+i*.011, z=-.131+i*.015
    k.box(0,y,z,.065,.005,.008,lace,"matte",0,[-.63,0,i%2 ? .092 : -.092])
  }
  for(const s of [-1,1]) {
    k.box(s*.055,-.015,-.016,.009,.081,.022,trim,"matte",0,[-.57,0,0])
    k.box(s*.05,.001,-.068,.009,.091,.021,trim,"matte",0,[.71,0,0])
    for(let i=0;i<4;i++) k.box(s*.059,-.078,-.131+i*.044,.006,.017,.019,rubber,"matte")
  }
}

export function leg(palette:Palette,look:Operator,side:number,root:Group) {
  const k=new Kit(palette)
  trouser(k,look,side,[
    [-491,1,1,0],[-478,37,39,1],[-458,56,59,1],[-431,65,71,1],[-405,67,74,-1],
    [-385,70,77,-3,3],[-368,76,83,-2,7,1.11],[-352,70,77,0,-6,.68],
    [-331,78,86,-1,6,1.14],[-307,76,84,-3,-5,.8],[-282,82,93,-4,6],
    [-241,88,97,-5,3],[-219,90,99,-5],[-198,92,101,-4],
    [-174,95,106,-5,3],[-147,96,111,-3,6,1.04],[-124,94,106,0,-6,.8],
    [-98,97,112,5,7,1.11],[-75,94,109,8,-5,.83],[-51,94,112,9,5],
    [-12,93,111,10,2],[21,88,102,9,0,.8],[56,72,77,6,0,.71],[87,37,46,3],[98,1,1,0]
  ],true)
  thighGear(k,look,side)
  const top=k.finish(root,false)
  top.position.x=(look.female ? .096 : .093)*side

  trouser(k,look,side,[
    [-425,1,1,0],[-396,44,48,0],[-373,55,61,2,0,.69],[-352,58,66,4,3,.86],
    [-323,61,69,5,6,1.04],[-307,54,60,4,-5,.61],[-291,64,72,5,5,1.11],
    [-267,59,65,5,-5,.77],[-239,62,70,9,5],[-195,64,78,14,2],
    [-148,70,83,15,4],[-118,72,83,14,4],[-91,65,73,8,-6,.77],
    [-70,70,75,4,6],[-48,66,70,-2,-4,.79],[-19,66,75,-3,2],
    [5,66,74,-4],[33,59,66,-4],[56,42,45,-3],[70,1,1,0]
  ])
  if(side<0) kneePatch(k,look)
  const bottom=k.finish(top,false)
  bottom.position.y=-thigh
  bootModel(k,look)
  const boot=k.finish(bottom,false)
  if (look.female) boot.scale.set(.92,1,.93)
  boot.position.y=-shin
  return {top,bottom,boot,side}
}

type Leg = ReturnType<typeof leg>
export function copyLeg(from:Leg,top:Group):Leg {
  const bottom=top.children[from.top.children.indexOf(from.bottom)] as Group
  const boot=bottom.children[from.bottom.children.indexOf(from.boot)] as Group
  return {top,bottom,boot,side:from.side}
}

export function poseLeg(part:Leg,step:Gait,p:Fighter,height:number,fall:number) {
  const {hip,side,knee,toe}=footstep(step,p,part.side,height)
  const bent=part.side===(p.id%2 ? 1 : -1)
  const flex=hip*(1-fall)+(bent ? .59 : -.051)*fall
  const bend=knee*(1-fall)-(bent ? 1.72 : .305)*fall
  const spread=side*(1-fall)+part.side*fall*.16
  part.top.position.y=height
  part.top.rotation.set(flex,0,spread,"ZXY")
  part.bottom.rotation.x=bend
  part.boot.rotation.set(toe-flex-bend-.37*fall,0,-spread,"XYZ")
  part.boot.rotateY(-part.side*(.123+.24*fall))
}
