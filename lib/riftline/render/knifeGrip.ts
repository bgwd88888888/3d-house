import * as T from "three"
import { shell } from "./armorShape"
import { assemble } from "./hands"
import { Kit, type Palette, type Vec } from "./kit"
import type { Operator } from "./operators"

const leather=0x222833, mesh=0x343e4a, tread=0x171c24

function finger(k:Kit,path:Vec[],radius:number) {
  const curve=new T.CatmullRomCurve3(path.map(p=>new T.Vector3(...p)))
  const g=new T.TubeGeometry(curve,18,radius,10)
  const p=g.getAttribute("position")
  for(let i=0;i<p.count;i++) {
    const t=Math.floor(i/11)/18, center=curve.getPointAt(t)
    const crease=(Math.abs(t-.33)<.02 || Math.abs(t-.67)<.02) ? .88 : 1
    const r=(1-.12*t)*crease
    p.setXYZ(i,center.x+(p.getX(i)-center.x)*r,center.y+(p.getY(i)-center.y)*r,center.z+(p.getZ(i)-center.z)*r)
  }
  g.computeVertexNormals()
  const dye=k.add(g,[0,0,0],mesh,"cloth").getAttribute("color")
  const dark=new T.Color(leather)
  for(let i=0;i<dye.count;i++) {
    const row=Math.floor(i/11)
    if (row===6 || row>=12) dye.setXYZ(i,dark.r,dark.g,dark.b)
  }
  const d=radius*1.83
  k.add(new T.SphereGeometry(d/2,12,8),path[path.length-1],leather,"matte")
}

export function knifeGrip(palette:Palette,look:Operator) {
  const k=new Kit(palette)
  shell(k,[.043,0,.077],[
    [-.165,.016,.022,.009],[-.154,.031,.045,.009],[-.123,.039,.059,.006],
    [-.084,.037,.054],[-.053,.032,.048],[-.035,.025,.032],[-.029,.016,.018]
  ],leather,"cloth",16,.82)
  for(let i=0;i<4;i++) {
    const y=-.049-i*.029, r=.0165-i*.00056
    const z=.028+i*.001
    finger(k,[[.056,y-.006,.054],[.037,y,z+.002],[.014,y,z-.006],[-.021,y,z-.003],
      [-.039,y+.002,.044],[-.042,y+.004,.075],[-.025,y+.004,.096-i*.002]],r)
    k.box(.068,y,.046,.02,.025,.032,tread,"matte",.009,[0,-.27,0])
    k.box(.077,y,.044,.006,.016,.021,0x495260,"matte",.003,[0,-.27,0])
    k.box(-.04,y,.042,.01,.017,.022,leather,"matte",.005,[0,.49,0])
  }
  // Close the thumb over the first two fingers. No index finger projects
  // forward into the empty space that would hold a rifle trigger.
  k.oval(.023,-.096,.116,.079,.096,.058,leather,"cloth",[0,.33,-.38])
  finger(k,[[.026,-.104,.116],[-.013,-.093,.119],[-.038,-.067,.103],
    [-.056,-.056,.078],[-.059,-.063,.052]],.023)
  k.box(-.048,-.069,.117,.033,.032,.013,tread,"matte",.006,[.28,-.58,.12])
  for(let i=0;i<3;i++) k.box(-.052,-.078+i*.008,.121+i*.002,.021,.003,.003,0x57606b,"cloth",.001,[.28,-.58,.12])
  return assemble(k,look,[.057,-.124,.118],[.31,-.32,.41])
}
