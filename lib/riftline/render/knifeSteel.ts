import * as T from "three"
import { shell } from "./armorShape"
import { half, Kit, type Palette, type Vec } from "./kit"

export const knifeTip:Vec=[-.004,.253,.065]
export const cuttingEdge:Vec=[-.034,.146,.065]
export const handleCenter:Vec=[0,-.092,.065]
const tang=.065, orange=0xe47132, graphite=0x202731

// Each section carries the cutting edge, spine and half thickness. Machine
// each facet independently to keep the bevel, fuller and swedge edges sharp.
const sections=[
  [0,-.029,.029,.006],[.025,-.029,.029,.006],[.037,-.026,.028,.006],
  [.045,-.031,.026,.006],[.091,-.032,.026,.0057],[cuttingEdge[1],cuttingEdge[0],.026,.0053],
  [.169,-.033,.024,.005],[.196,-.029,.014,.0044],[.225,-.019,.007,.0027],
  [knifeTip[1],knifeTip[0],knifeTip[0],0]
]
const bevel=[
  [0,0,0xf2f6fc],[.044,.25,0xb4c6d5],[.25,.92,0x68788b],[.32,1,0x36424e],
  [.53,1,0x141c24],[.58,.66,0x202832],[.71,.66,0x8293a2],[.77,1,0x455366],
  [.94,.95,0x9caabb],[1,0,0]
]

function grind(k:Kit,simple:boolean) {
  const cuts=simple ? [bevel[0],bevel[2],bevel[7],bevel[9]] : bevel
  for(const side of [-1,1]) for(let j=0;j<cuts.length-1;j++) {
    const positions:number[]=[],indices:number[]=[]
    for(const [y,left,right,depth] of sections) {
      const i=positions.length/3
      for(const [f,h] of [cuts[j],cuts[j+1]]) {
        positions.push(left+(right-left)*f,y,side*depth*h)
      }
      if (i>0) {
        if (side>0) indices.push(i-2,i-1,i,i,i-1,i+1)
        else indices.push(i-2,i,i-1,i,i+1,i-1)
      }
    }
    const g=new T.BufferGeometry()
    g.setAttribute("position",new T.Float32BufferAttribute(positions,3))
    g.setAttribute("uv",new T.BufferAttribute(new Float32Array(positions.length/3*2),2))
    g.setIndex(indices)
    g.computeVertexNormals()
    k.add(g,[0,0,tang],cuts[j][2],!simple && (j<2||j===8)?"chrome":"steel")
  }
  // A recessed copper witness line ends before the tip and repeats on the reverse.
  for (const side of [-1,1]) {
    for(const [y,h] of [[.052,.015],[.105,.079]]) {
      k.box(.005,y,tang+side*.004,.0036,h,.0012,orange,"steel",0,[-side*.003,0,.019])
    }
    if (simple) continue
    for(let i=0;i<3;i++) k.box(-.011+i*.006,.015,tang+side*.0061,.0029,.012,.0006,0xd3dbe1,"steel",0,[0,0,-.39])
    k.box(.015,.014,tang+side*.006,.011,.003,.001,orange,"steel")
  }
  if(simple) return
  for(let i=0;i<7;i++) k.box(.026,.043+.008*i,tang,.006,.004,.008,graphite,"steel",.0008,[0,0,.28])
}

function handle(k:Kit,simple:boolean) {
  shell(k,[0,0,tang],[[-.183,.023,.029],[-.167,.029,.033],[-.134,.027,.03],
    [-.095,.029,.031],[-.058,.026,.027],[-.026,.031,.033],[-.014,.032,.035]],
    graphite,simple?"steel":"matte",simple?8:16,.78)
  k.box(0,-.009,tang,.124,.018,.069,graphite,"steel",simple?0:.007,[0,0,.047])
  k.box(0,-.02,tang,.078,.006,.066,orange,"steel",simple?0:.002)
  k.box(0,-.183,tang,.061,.019,.064,0x39424d,"steel",simple?0:.007)
  if(simple) return
  for (const side of [-1,1]) {
    const x=side*.048
    k.tube(x,-.008,tang,.0095,.069,0x0f141a,"steel",[half,0,0],.0095,16)
    k.tube(x,-.008,tang,.006,.071,0x9eafbc,"chrome",[half,0,0],.006,8)
    k.tube(x,-.008,tang,.003,.072,0x232832,"steel",[half,0,0],.003,6)
    k.box(side*.054,-.003,tang,.015,.029,.057,0x303b49,"steel",.005,[0,0,-side*.29])
    for(let i=0;i<7;i++) k.box(side*.028,-.044-i*.017,tang,.006,.007,.049,
      i===0?0x76442f:0x0f141b,"matte",.002,[side*.37,0,0])
  }
  k.tube(0,-.174,tang,.032,.005,orange,"steel",undefined,.032,16)
  k.tube(0,-.193,tang,.017,.012,0x748697,"steel",undefined,.007,8)
}

export function knifeSteel(palette:Palette,simple=false) {
  const k=new Kit(palette)
  grind(k,simple)
  handle(k,simple)
  return k.finish(new T.Group(),false)
}
