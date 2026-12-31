import * as T from "three"
import type { Solid } from "../battle/maps"
import { vines } from "./climbers"
import { wallTools } from "./details"
import { half, type Kit, pi, seeded } from "./kit"

const pine=0x0a776c, copper=0xbf8444, clay=0xd69d60

function fan(kit:Kit,x:number,y:number,z:number,r:number,yaw:number) {
  const at=[x,y,z] as const
  for(let i=0;i<2;i++) {
    kit.box(...at,r,r,.066,copper,"matte",0,[0,yaw,i*pi/4])
    kit.box(...at,r*.85,r*.85,.079,pine,"matte",0,[0,yaw,i*pi/4])
  }
  kit.tube(...at,.167*r,.084,0xf9d997,"matte",[half,yaw,0],.167*r,8)
}

export function arch(kit: Kit) {
  const wall = new T.Shape()
  wall.moveTo(-1.7,2.1)
  wall.absarc(0,2.1,1.7,pi,0,true)
  wall.lineTo(1.7,4.8)
  wall.lineTo(-1.7,4.8)
  wall.closePath()
  const geo = new T.ExtrudeGeometry(wall,{ depth: 2.2, bevelEnabled: false })
  kit.add(geo,[0,0,-1.1],0xe7ae73,"matte")
  kit.box(0,4.8,0,6.8,.24,2.55,0xb97b42)
  for (const s of [-1,1]) {
    const z=s*1.09
    kit.add(new T.TorusGeometry(1.79,.083,6,28,pi),[0,2.1,z],copper,"matte")
    for(let i=0;i<21;i++){
      const angle=(i+.5)*pi/21
      const color=i===10 ? pine : i%2 ? 0xfbe2b7 : 0xcc8755
      kit.box(1.98*Math.cos(angle),2.1+1.98*Math.sin(angle),z,.32,.275,.144,color,"matte",0,[0,0,angle])
    }
    for(const t of [-1,1]) {
      const x=t*2.39
      kit.box(x,1.04,z,.56,2.1,.094,0xad6438)
      for(const edge of [-1,1]) {
        kit.tube(x+edge*.31,1.045,z,.103,1.89,0xf0bc87,"matte")
        for(const y of [.18,1.94])kit.tube(x+edge*.31,y,z,.133,.12,copper)
      }
      fan(kit,x,3.47,z+s*.075,.69,0)
      for(const y of [.24,.39,.54,1.32])kit.box(x,y,z+s*.053,.387,.081,.024,pine)
    }
    kit.box(0,4.46,z,6.24,.28,.12,pine,"lacquer")
    for(let i=-12;i<=12;i++)kit.box(i*.247,4.46,z+s*.068,.134,.134,.038,i%2?0x51bda4:0xf4c786,"matte",0,[0,0,pi/4])
    for(let i=-3; i<=3; i++) {
      kit.box(i,5,s*.97,.54,.57,.56,clay)
      kit.box(i,5.31,s*.97,.43,.091,.47,0xfbe2b7)
    }
  }
}

export function tower(kit:Kit,x:number,z:number) {
  kit.box(x,7,z,4,14,4,0xd19754)
  kit.box(x,13.8,z,4.76,.56,4.76,0xf1d4ac)
  kit.box(x,15,z,2.55,2.5,2.55,0xe1b376)
  kit.tube(x,17,z,.01,2.4,0x36856c,"matte",[0,pi/4,0],2.35,4)
  for(const y of [7.5,12.2,13.28])kit.box(x,y,z,4.24,.17,4.24,pine)
  for(const s of [-1,1]) {
    for(let i=-1;i<=1;i++) {
      kit.box(x+i*1.08,10,z+s*2,.648,2.34,.18,0x683e2d)
      kit.box(x+s*2,10,z+i*1.08,.18,2.34,.648,0x683e2d)
      kit.oval(x+i*1.08,11.12,z+s*2,.648,.918,.18,0x683e2d)
      kit.oval(x+s*2,11.12,z+i*1.08,.18,.918,.648,0x683e2d)
    }
    fan(kit,x,15,z+s*1.31,1.04,0)
    fan(kit,x+s*1.31,15,z,1.04,half)
  }
  kit.tube(x,18.5,z,.05,1.53,copper)
  kit.oval(x,18.5,z,.35,.65,.35,copper,"chrome")
}

export function medina(k:Kit,b:Solid) {
  const {x,z,w,d,h,style}=b
  const rand=seeded(Math.round(34*x+131*z))
  const side=Math.sign(z)
  const {box,point}=wallTools(k,x,z,side>0?0:pi)
  for(let i=0;i<w;i++) box(i-w*.5+.5,h+.2,-d/2,.53,.55,.536,clay,"matte")
  if (style===0 || style===3) {
    const [px,,pz]=point(w*.18,0,.19)
    k.tube(px,h+.45,pz,1.4,.896,0xf3c79a,"matte",undefined,1.53,12)
    k.tube(px,h+.86,pz,1.56,.12,0xb67844,"matte")
    k.add(new T.SphereGeometry(1.41,18,8,0,pi*2,0,half),[px,h+.91,pz],style?0xdccd9d:0x287d78,"matte")
    k.tube(px,h+2.51,pz,.046,.76,copper)
    k.oval(px,h+2.55,pz,.22,.27,.22,copper,"steel")
    vines(k,...point(-w*.157,h+.24,d/2+.12),w*.61,side>0?0:pi,rand,0xd81572)
  } else if(style===2) {
    for(const s of [-1,1]) {
      box(2*s,h+.98,0,1.25,1.98,d-.38,0xe1a973,"matte")
      box(2*s,h+1.94,0,1.47,.133,d-.22,0xe7bb82,"matte")
      fan(k,...point(2*s,h+1,d/2-.15),.72,0)
    }
    box(0,h+1.89,0,3,.126,d-.22,0x735039,"matte")
    for (let i=-3;i<=3;i++)box(i*.38,h+2,0,.144,.15,d+.1,0x885331,"matte")
  }
}
