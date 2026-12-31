import * as T from "three"
import type { Arena } from "../battle/maps"
import { palm, pine } from "./groves"
import { pavilion } from "./pavilion"
import { hoist, lightString } from "./overhead"
import { arch, tower } from "./kasbah"
import { cargo } from "./buildings"
import { Kit, pi, seeded } from "./kit"

function crane(kit: Kit, x: number, z: number, sign: number) {
  const gold = 0xe69719
  for (const s of [-1,1]) {
    const pz = z+s*3
    kit.beam([x-4,0,pz],[x-1,18,pz],.48,gold)
    kit.beam([x+4,0,pz],[x+1,18,pz],.48,gold)
    kit.box(x+sign*4,14,pz,39,.94,.48,gold)
    for (const t of [-1,1]) {
      kit.beam([x,23,pz],[x+t*14+sign*4,14,pz],.077,0x343537)
      kit.beam([x,23,pz],[x+t*7+sign*4,14,pz],.055,0x343537)
      kit.beam([x,23,pz],[x+2*t,14,pz],.31,gold)
    }
    for (let j=-9; j<=9; j++)
      kit.box(x+sign*4+j*2,14.85,pz,.055,.9,.06,0x312f2b)
    kit.box(x+sign*4,15.28,pz,38,.063,.08,0x514239)
    kit.box(x,8,pz,5.7,.45,.5,gold)
  }
  for (let i=0; i<13; i++) kit.box(x+sign*4+(i-6)*3,14,z,.32,.55,6,gold)
  kit.box(x,22.9,z,1,.76,6.8,gold)
  kit.box(x+sign*3,12.48,z+3,3,2.2,2.4,0xf1f1e7)
  kit.box(x+sign*3,12.82,z+3,3.1,.94,2.46,0x315270,"glass")
  hoist(kit,x+sign*9,z)
}

function maple(kit: Kit, x: number, z: number, n: number) {
  const mat = kit.palette.material("trees",() => new T.MeshStandardMaterial({
    map: kit.palette.image("trees"), alphaTest: .42, side: T.DoubleSide, vertexColors: true, roughness: .98
  }))
  for (let j=0; j<3; j++) {
    const size = 10+n%4
    const g = kit.add(new T.PlaneGeometry(size,size), [x,size/2-.45,z],
      new T.Color().setRGB(5.5,n%2 ? .68 : .29,.29),mat,[0,j*pi/3,0])
    const uv = g.getAttribute("uv")
    for (let i=0; i<uv.count; i++) uv.setXY(i,(n%4+uv.getX(i))/4,(1+uv.getY(i))/2)
  }
}

function aerial(kit: Kit, x: number, z: number) {
  for (let i=0; i<12; i++) {
    const y=i*1.8, col=i%4<2?0xb12d26:0xf8f9fb
    for (const s of [-1,1]) {
      kit.beam([x+s*.77,y,z],[x+s*.77,y+1.8,z],.094,col)
      kit.beam([x+s*.77,y,z],[x-s*.77,y+1.8,z],.055,col)
    }
    if (i%3===1) kit.oval(x+.66,y,z,1.24,1.24,.57,0xf7f7ed)
  }
  kit.oval(x,21.8,z,.37,.37,.37,0xff4635,"lit")
}

function skyline(kit: Kit, random: () => number, x: number, z: number) {
  const floors = 6+Math.floor(random()*10)
  kit.box(x,floors*1.45,z,7,2.9*floors,7,0x172339,"steel")
  for (let k=2; k<floors; k++) {
    for(let i=-2; i<=2; i++) {
      if (random()<.43) continue
      const c = random() < .2 ? 0xed96be : 0x528cad
      kit.box(x+i*1.32,k*2.9,z,.88,1.04,7.1,c,"lit")
      kit.box(x,k*2.9,z+i*1.32,7.1,.87,.88,c,"lit")
    }
  }
}

export function landmarks(kit: Kit, map: Arena) {
  const { index, w, d } = map
  const random = seeded(234)
  if (index === 1) arch(kit)
  if (index === 4) pavilion(kit)
  for (const s of [-1,1]) {
    if (index === 0) {
      crane(kit,-s*28,s*7,s)
      crane(kit,s*4,-s*35,s)
      for (let i=0; i<10; i++) {
        const stack = 1+Math.floor(random()*3)
        for(let j=0; j<stack; j++) cargo(kit,{kind:"block", x:(i-4.5)*7.4,z:s*31,d:3,w:7.3,h:3,style:(i+j)%3},3*j)
      }
    }
    if(index===1)lightString(kit,w+.63,8.88*s,false)
    if (index === 1 || index === 5) {
      for (let i=0; i<6; i++) palm(kit, s*(w/2+2+random()*3),(i-2.5)*10,6+random()*5,random)
      if (index===1) tower(kit,s*12,s*34)
    }
    if (index === 2) {
      const x = s*15, z = s*35
      kit.tube(x,4.5,z,4,9,0x88929a)
      kit.oval(x,12.7,z,11,11,11,0xf4f8ff)
      kit.add(new T.IcosahedronGeometry(5.58,4),[x,12.7,z],0xffffff,kit.palette.material("net",()=>new T.MeshBasicMaterial({color:0x737f90,wireframe:true})))
      aerial(kit,-s*8,z)
      for(let i=0; i<14; i++) {
        const px = (24+random()*7)*s,pz = (random()-.5)*57
        pine(kit,px,pz,random)
      }
    }
    if (index === 4) for (let i=0; i<8; i++) {
      maple(kit, s*(w/2+4),(i-3.5)*7,i)
      maple(kit, (i-3.5)*6,s*(d/2+4),i+2)
    }
    if (index === 3) {
      for(let i=0; i<8; i++) {
        skyline(kit,random,s*32,(i-3.5)*8)
        skyline(kit,random,(i-3.5)*8,s*32)
      }
      lightString(kit,w+.6,s*4.46,true)
      lightString(kit,w+.6,s*14.76,true)
    }
  }
}
