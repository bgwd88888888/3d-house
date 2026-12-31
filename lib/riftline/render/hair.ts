import * as T from "three"
import { scalpPoint } from "./face"
import { fabric } from "./garment"
import { half, type Kit, type Vec, seeded } from "./kit"
import type { Operator } from "./operators"

const tint=[0x201a19,0x281b16,0x1b1412,0x271e19,0x723a21,0x211815]
const bulk=[3,6,2,9,8,2]
const smooth=T.MathUtils.smoothstep

function hairline(a:number,look:Operator) {
  const {id,female}=look
  const brow=id===2?77:female?67:57
  const temple=smooth(Math.abs(a),id===5?1.52:.55,id===5?1.74:1.39)
  const peak=female ? 5*Math.sin(a*3+(id===1?.9:-1.9)) : 2*Math.sin(a*4)
  const edge=brow+peak+(16-brow-peak)*temple
  const nape=85*smooth(Math.abs(a),1.65,2.26)
  return edge-nape+Math.sin(11*a+id)*2.1+Math.cos(19*a-id)*1.3
}

// Compress the hair against the head where the tied headband passes the ears.
function underBand(p:Vec) {
  const [x,y,z]=p
  const f=Math.hypot(x/78,(z-11)/95)
  const top=54-(z-11)*.18
  const scale=1-Math.max(0,1-1/f)*smooth(y,top-67,top-47)*(1-smooth(y,top,top+21))
  p[0]=x*scale
  p[2]=11+(z-11)*scale
}

function grain(a:number,u:number) {
  return Math.sin(14*a+u*3.4)+.6*Math.sin(21*a-u*2.7)
}

function strand(look:Operator,a:number,u:number,lift=0):Vec {
  const {id}=look
  const edge=hairline(a,look)
  const y=edge+u*(122-edge)
  const volume=bulk[id]
  const depth=(1.8+volume*Math.sqrt(u)+grain(a,u))*(1-u**7)
  const p=scalpPoint(look,y,a,u<.001 ? -2 : depth)
  const crown=smooth(u,.51,1)
  p[1]+=u**1.8*(volume+2)+lift*crown
  p[0]+=Math.sin(a)*lift*(1-crown)
  p[2]-=Math.cos(a)*lift*(1-crown)
  if(id===3) {
    p[0]+=8*u**2
    underBand(p)
  }
  if(look.female) {
    p[0]+=(id===4?-1:1)*6*crown
    p[2]+=7*Math.max(0,-Math.cos(a))**2*(1-u)
  }
  return p
}

function scalp(k:Kit,look:Operator) {
  const covered=!look.female && look.id!==3
  const shade:number[]=[], count=covered?40:48
  const cuts=covered?[0,.03,.085,.22,.42,.68,.87,1]:[0,.02,.065,.14,.26,.4,.57,.72,.85,.93,.98,1]
  const rows=cuts.map(u=>Array.from({length:count},(_,j):Vec=>{
    const a=(1-2*j/count)*Math.PI
    shade.push(.65+Math.min(.56,u*1.4)+.22*grain(a,u))
    return strand(look,a,u)
  }))
  fabric(k,rows,tint[look.id],"matte",shade)
}

// Low curved strips trace a side part over the skull. Each strip shares the
// scalp's surface and tapers back inside it at both ends.
function sweep(k:Kit,look:Operator,start:number,bend:number,width:number,rise:number,light:number) {
  const shade:number[]=[]
  const rows=Array.from({length:9},(_,i)=>{
    const t=i/8, taper=Math.sin(t*Math.PI)**.6
    const center=start+bend*Math.sin(t*1.8)+.055*Math.sin(5*t+start*10)
    return [-1,-.15,.39,1].map((x,j)=>{
      const a=center-x*width*(.49+taper*.65)
      const u=.013+.948*t
      const lift=rise*taper*[0,1,.61,0][j]-1.35
      shade.push([.6,1.43,1.01,.6][j]*light*(.65+.4*taper))
      return strand(look,a,u,lift)
    })
  })
  fabric(k,rows,tint[look.id],"matte",shade,1)
}

// A tapered lock is a continuous sweep, with a soft highlight on the outer edge.
function lock(k:Kit,control:Vec[],radius:number,color:number,segments:number) {
  const path=new T.CatmullRomCurve3(control.map(p=>new T.Vector3(...p)))
  const sides=5
  const shape=new T.TubeGeometry(path,segments,radius,sides,false)
  const p=shape.getAttribute("position"),v=new T.Vector3()
  for(let i=0;i<=segments;i++) {
    const u=i/segments, center=path.getPointAt(u)
    for(let j=0;j<=sides;j++) {
      const ix=i*(sides+1)+j
      v.fromBufferAttribute(p,ix).sub(center).multiplyScalar((1-u**1.75)*(.6+.51*Math.sin(Math.PI*u))+.012)
      v.add(center)
      p.setXYZ(ix,v.x,v.y,v.z)
    }
  }
  shape.computeVertexNormals()
  shape.scale(.001,.001,.001)
  const shade=k.add(shape,[0,0,0],color,"matte").getAttribute("color")
  for(let i=0;i<shade.count;i++) {
    const u=Math.floor(i/(sides+1))/segments
    const light=.69+.42*Math.sin(Math.PI*u)+.15*Math.cos((i%(sides+1))*2*Math.PI/sides)
    shade.setXYZ(i,light*shade.getX(i),light*shade.getY(i),light*shade.getZ(i))
  }
}

function tiedHair(k:Kit,look:Operator) {
  const high=look.id===4
  const base=high?62:19, color=tint[look.id]
  const random=seeded(991+look.id)
  const tone=()=>new T.Color(color).multiplyScalar(.62+random()*1.26).getHex()
  k.oval(0,base*.001,.096,.057,.057,.068,color,"matte")
  k.tube(0,base*.001,.122,.02,.017,look.webbing,"matte",[half,0,0],.022)
  for(let i=0;i<11;i++) {
    const a=i*2.4,s=Math.sin(a),c=Math.cos(a)
    const x=s*16, curl=8*Math.sin(5*i)
    lock(k,[[x*.47,base+c*9,120],[x,base+8+c*14,142],
      [x*1.27,base-35+c*15,172+c*15],
      [x+10,base-92,174+c*13],
      [x*.82+17,base-(high?148:123),151+c*12+curl],
      [x*.73+26,base-(high?213:166)+32*random(),(high?160:144)+c*9+random()*12]],10+random()*6,tone(),10)
  }
  const part=high?-.27:.32
  for(const s of [-1,1]) {
    for(let i=0;i<8;i++) {
      const a=part+s*(.045+i*.182)
      sweep(k,look,a,s*(.24+random()*.32)-part*.48,.085+random()*.06,3.7+random()*2,.72+random()*.59)
    }
    for(let i=0;i<3;i++) sweep(k,look,s*(1.56+i*.32),s*.86,.12,5,.84+i*.13)
    for(let i=0;i<3;i++) {
      const off=random()*6
      const root=scalpPoint(look,75,s*(.62+i*.17),4)
      lock(k,[root,[s*(53+off),56-i*5,-60],
        [s*(65+off),18,-46+i*5],[s*(68+off),-14,-32+i*5],
        [s*(64+off),-48+i*11+random()*14,-24+i*5]],3.4-i*.87,tone(),7)
    }
  }
}

export function hair(k:Kit,look:Operator) {
  scalp(k,look)
  if(look.female) tiedHair(k,look)
  if(look.id===3) {
    const random=seeded(771)
    for(let j=-9;j<=9;j++) {
      sweep(k,look,j*.154,.17+random()*.36,.12+random()*.03,5+random()*9,.69+random()*.69)
    }
  }
}
