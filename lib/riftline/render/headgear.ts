import * as T from "three"
import { fabric } from "./garment"
import { hair } from "./hair"
import { half, type Kit, type Vec } from "./kit"
import type { Operator } from "./operators"
import { drape, textile } from "./textile"

const black=0x191b21, alloy=0x434749
const sides=[-1,1]
type Band=[height:number,width:number,depth:number,offset?:number]

function crown(k:Kit,rings:Band[],tone:number,tilt:number,folds=0,scarf=false) {
  const shade:number[]=[]
  const rows=rings.map(([y,w,d,x=0],i)=>Array.from({length:32},(_,j):Vec=>{
    const a=j*Math.PI/16,c=Math.cos(a),s=Math.sin(a)
    const wave=folds*(Math.sin(5*a+i*.3)+Math.sin(2*a+i*.7))
    const light=(i===0?.48:i===1?.7:1)*(.95+.05*Math.cos(j*6))
    shade.push(light)
    const rise=scarf ? Math.max(0,(65-y)*.67)*T.MathUtils.smoothstep(-c,0,.6) : 0
    return [s*(w+wave*.4)+x,y+c*tilt+wave+rise,d*c+11+(scarf && i>9 ? (i-9)*7 : 0)]
  }))
  const shape=fabric(k,rows,tone,scarf?textile(k):"cloth",shade)
  if (scarf) drape(shape,5,.098,-.038,.138)
}

function cap(k:Kit,look:Operator) {
  const navy=0x1c2a3b
  crown(k,[[25,77,94],[26,86,103],[33,87,104],[36,86,103],[39,87,104],
    [78,83,102],[104,68,89],[125,47,65],[136,16,30],[137,0,0]],navy,-11,.7)
  // Cut the brim from an arched slab, short at the temples and longer at the centre.
  const visor=new T.BoxGeometry(.162,.005,.075,18,1,3), p=visor.getAttribute("position")
  for(let i=0;i<p.count;i++) {
    const x=p.getX(i),u=x/.081
    p.setY(i,p.getY(i)-u*u*.022+p.getZ(i)*.117)
    p.setZ(i,p.getZ(i)*(1-.64*u*u)+u*u*.066)
  }
  visor.computeVertexNormals()
  k.add(visor,[0,.041,-.114],navy,"cloth")
  k.tube(0,.139,.009,.009,.004,black,"matte")
  k.box(0,.074,-.09,.061,.03,.005,black,"cloth",.002,[.16,0,0])
  for(const s of sides) k.box(.01*s,.074,-.093,.022,.004,.003,0xb2c0be,"matte",0,[.16,0,-s*.49])
  for(let j=0;j<3;j++) k.box((j-1)*.011,.023,.114,.007,.008,.002,look.accent,"cloth")
}

function beret(k:Kit) {
  crown(k,[[19,73,93],[21,81,99],[32,82,99],[34,79,98]],black,-9)
  crown(k,[[30,79,98],[36,91,105,-3],[56,99,108,-9],[82,100,105,-12],
    [110,77,91,-8],[128,50,64,-5],[131,0,0]],0x2b435b,-6,2.8)
  k.box(.033,.074,-.091,.026,.036,.007,0x202a30,"cloth",.003,[.03,-.37,0])
  k.tube(.035,.079,-.096,.01,.003,0xaf9672,"steel",[half,-.37,0],.011,7)
  k.box(.035,.064,-.096,.016,.003,.003,0xbaa277,"steel",0,[0,-.37,0])
}

function bandana(k:Kit) {
  crown(k,[[9,77,94],[11,85,103],[19,86,104],[23,84,102],[28,87,105],
    [34,86,105],[38,86,107],[49,84,103],[51,77,100]],0x8d3024,-18,1.3)
  k.oval(-.025,.017,.104,.049,.039,.044,0x8d3024,"cloth")
  for(const s of sides) {
    k.box(-.028+s*.0175,-.019,.125,.024,.087,.009,0x842c1f,"cloth",.003,[-.44,.27,s*.48])
  }
}

function wrap(k:Kit) {
  crown(k,[[-51,67,64],[-29,87,93],[-4,93,100],[14,94,104],[28,92,105],
    [36,94,106],[47,92,108],[60,94,108],[77,91,105],[99,83,93],
    [123,60,73],[135,28,38],[136,0,0]],0xc1a178,-12,2.2,true)
}

function comms(k:Kit,look:Operator) {
  const compact=look.id===4 || look.id===3
  const width=look.female?.079:.083
  for(const s of sides) {
    const x=width*s
    if (compact) {
      k.oval(x,-.015,0,.019,.028,.022,black,"matte")
      k.beam([x,-.016,.002],[x*.94,-.043,.029],.0027,black,"matte")
      k.beam([x*.94,-.043,.029],[x*.47,-.108,.047],.0027,black,"matte")
      continue
    }
    k.oval(x,-.012,.004,.034,.083,.061,black,"matte")
    k.oval(x+s*.012,-.014,.004,.027,.067,.052,look.webbing,"matte")
    k.tube(x+s*.024,-.012,.003,.016,.005,alloy,"matte",[0,0,half])
    k.tube(x+s*.027,-.012,.003,.01,.002,black,"matte",[0,0,half])
    k.box(x+s*.025,.01,.005,.005,.01,.027,look.accent,"cloth",.002)
    if (look.id===2) continue
    for(const z of [-.014,.017]) {
      k.beam([x+s*.019,-.003,z],[x+s*.01,.059,.003+z*.5],.0033,alloy,"matte")
    }
    k.box(x+s*.008,.059,.004,.015,.028,.031,black,"matte",.004,[0,0,.22*s])
    const y=look.id===0?.142:.134
    const hoop=new T.CatmullRomCurve3([new T.Vector3(x+s*.01,.062,.004),
      new T.Vector3(x*.72,y-.019,.005),new T.Vector3(0,y,.006)])
    k.add(new T.TubeGeometry(hoop,10,.006,6).scale(1,1,3),[0,0,-.011],black,"matte")
  }
  if (!compact) {
    k.beam([width+.019,-.024,-.012],[.082,-.063,-.091],.0032,alloy,"matte")
    k.beam([.082,-.063,-.091],[.029,-.077,-.108],.0033,black,"matte")
    k.oval(.029,-.077,-.108,.028,.014,.015,black,"matte")
  }
}

export function headgear(k:Kit,look:Operator) {
  hair(k,look)
  if (look.id===0) cap(k,look)
  if (look.id===2) beret(k)
  if (look.id===3) bandana(k)
  if (look.id===5) wrap(k)
  else comms(k,look)
}
