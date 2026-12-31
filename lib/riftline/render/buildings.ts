import { rooftop } from "./overhead"
import { type Arena, type Solid } from "../battle/maps"
import { cargoLocks, guardRail, trim } from "./details"
import { canopy, facade, sign } from "./facades"
import { cladding, streetFace } from "./frontage"
import { half, Kit, pi, type Vec } from "./kit"
import { facets, quad } from "./shell"
import { crateFace } from "./covers"
import { climateUnit, drift } from "./station"
import { pergola, terrace } from "./terraces"
import { medina } from "./kasbah"
import { lattice } from "./pavilion"

function faces(b: Solid, offset: number, apply: (x: number,z: number,w: number,yaw: number) => void) {
  for (const s of [-1,1]) {
    apply(b.x, b.z+s*(b.d/2+offset), b.w, s>0 ? 0 : pi)
    apply(b.x+s*(b.w/2+offset), b.z, b.d, half*s)
  }
}
export function cargo(kit: Kit, b: Solid, y = 0) {
  const { x, z, w, h, d, style } = b
  const base = [0x204677,0x9e2518,0xe3921e][style]
  kit.box(x,y+h/2,z,w,h,d,base,"steel")
  faces(b, .018, (px,pz,width,yaw) => {
    const side = width === Math.max(w,d)
    kit.panel(px,y+h/2,pz,width,h,yaw,side ? "sides" : "props",side ? style : 3+style%2)
    if (Math.abs(x)>=20 || Math.abs(z)>=26) return
    if (!side) cargoLocks(kit,px,y,pz,yaw,width,h)
    if (side) {
      for (let i=0; i<11; i++) {
        const shift = (i-5)*width/11.5
        kit.box(px + Math.cos(yaw)*shift,y+h/2,pz - Math.sin(yaw)*shift,.025,h-.32,.05,base,"steel",0,[0,yaw,0])
      }
    }
  })
  for (const t of [y+.065, y+h-.065]) {
    kit.box(x,t,z,w+.075,.13,d+.075,base,"steel")
    for (const i of [-1,1]) for (const j of [-1,1]) {
      kit.box(x+i*(w/2-.075),t,z+j*(d/2-.075),.24,.16,.24,0x3c3736,"steel")
    }
  }
}

function boxes(kit: Kit, b: Solid, map: Arena) {
  const { w, h, d, x, z, style } = b
  const vending = map.index === 3 && style === 2
  const base = [0x966d43,0x454939,0xd3d4cc][style]
  kit.box(x,h/2,z,w,h,d,base)
  faces(b,.008,(px,pz,width,yaw) => {
    crateFace(kit,b,px,pz,width,yaw,vending)
    if (map.index===2)drift(kit,b,px,pz,width,yaw)
  })
  for (const a of [-1,1]) for (const t of [-1,1])
    kit.box(x+a*w/2,h/2,z+t*d/2,.056,h+.01,.056,style === 0 ? 0x936740 : 0x53585b,"steel")
  if (style && !vending) {
    for(const s of [-1,1]) kit.box(x+w*s*.27,h,z,.035,.024,d+.064,0x282a28,"steel")
    kit.box(x,h,z,w*.39,.017,d*.66,0x5a5952,"steel")
    for(let i=-2;i<=2;i++) kit.box(x,h+.011,z+i*.112,w*.33,.017,.057,0x35372d)
  }
  if (!style) for (let j=-2; j<=2; j++) kit.box(x+j*w/5,h,z,w/5-.012,.021,d,0xbe915e,"matte")
}

export function eaves(kit: Kit, x: number, y: number, z: number, w: number, d: number) {
  const tiles = 0x333942
  kit.box(x,y,z,w+.38,.18,d+.38,0x672b1c)
  const wide = w>d
  const span = Math.min(w,d)+.95
  const length = Math.max(w,d)+1
  const ridges:number[]=[]
  for (const s of [-1,1]) {
    const dx = wide ? 0 : s*span/4, dz = wide ? s*span/4 : 0
    kit.box(x+dx,y+.13+span*.07,z+dz,length,.12,span*.54,tiles,"matte",0,[s*.31,wide ? 0 : half,0])
    const count = Math.ceil(length/.23)
    for (let i=0; i<count; i++) {
      const a = i*length/count-length/2+.07
      const px = x + (wide ? a : 0), pz = z + (wide ? 0 : a)
      const at=(u:number,v:number):Vec=>[
        px+dx*v*2.04+(wide ? u*s : 0),
        y+.19+span*.15*(1-v)+(u ? -.066 : .045),
        pz+dz*v*2.04+(wide ? 0 : -u*s)
      ]
      for(const a of [-.084,0]) quad(ridges,at(a,0),at(a,1),at(a+.084,1),at(a+.084,0))
      kit.box(px+dx*2.057,y+.128,pz+dz*2.057,.129,.139,.052,0x5e646a,"matte",0,[0,wide ? 0 : half,0])
    }
  }
  facets(kit,[0,0,0],ridges,0x525965)
  for(const s of [-1,1]) {
    const end=s*(length/2-.11)
    const p:Vec=[x+(wide ? end:0),y+.22+span*.15,z+(wide ? 0:end)]
    kit.beam(p,[p[0]+(wide ? .27*s : 0),p[1]+.27,p[2]+(wide ? 0 : .27*s)],.133,tiles,"matte",.042)
  }
  kit.box(x,y+.26+span*.15,z,wide ? length : .16,.23,wide ? .16 : length,tiles)
}

function building(kit: Kit, b: Solid, map: Arena) {
  const { x, z, w, h, d } = b, id = map.index
  const base = [0,0xffc18b,0x8995a3,0x4a516d,0xf7f3e4,0xfff8e9][id]
  const roof = [0,0x99582d,0xc1431e,0x242639,0x542317,0xe8d3b4][id]
  const g = kit.box(x,h/2,z,w,h,d,base,kit.palette.surface("concrete",true))
  kit.tile(g,w,h,d,3.6)
  faces(b,.04,(px,pz,width,yaw)=>trim(kit,b,id,px,pz,width,yaw))
  kit.box(x,h,z,w+.26,.23,d+.26,roof)
  if (id === 4) {
    eaves(kit,x,h,z,w,d)
  }
  if (id === 4 || id === 5) {
    faces(b,.074,(px,pz,width,yaw)=>{
      if(id===5) terrace(kit,b,px,pz,width,yaw)
      if (width < 2.8) {
        lattice(kit,px,pz,width,yaw)
        facade(kit,px,pz,width,yaw,1.41,h-.14,id,0)
        return
      }
      const height = Math.min(h-.18, width*.67)
      cladding(kit,px,height/2+.08,pz,width-.14,height,yaw,id,streetFace(id,b,yaw))
      facade(kit,px,pz,width,yaw,height+.15,h-.16,id,0)
    })
  }
  if (id === 5) {
    if(b.style===0 || b.style===3) pergola(kit,b)
    kit.box(x,h*.58,z,w+.05,h*.44,d+.05,0x2b5562,"glass")
    for (let i=1; i<5; i++) {
      kit.box(x-w*.5+w*i/5,h*.58,z,.07,h*.44,d+.09,0x362f29,"steel")
      kit.box(x,h*.58,z-d*.5+d*i/5,w+.09,h*.44,.07,0x362f29,"steel")
    }
    kit.box(x,h*.35,z,w+.12,.18,d+.12,0xd7c4aa)
    kit.box(x,h-.12,z,w+.19,.04,d+.19,0xffdb94,"lit")
  }
  if (id === 2 || id === 3 || id === 1) {
    faces(b,.016,(px,pz,width,yaw) => {
      const tall = Math.min(h-.35,width*.56)
      const texture = streetFace(id,b,yaw)
      cladding(kit,px,.23+tall/2,pz,width,tall,yaw,id,texture)
      facade(kit,px,pz,width,yaw,tall+.34,h-.14,id,b.style+Math.round(yaw/half))
      if (id===1 && width>=5 && (texture[1]===1 || texture[0]==="quarters" && texture[1]===0))
        canopy(kit,px,Math.max(3.14,tall+.09),pz,width,yaw)
      if (id===2) drift(kit,b,px,pz,width,yaw)
      if (id === 3) {
        if (width>3.8 && h>5) sign(kit,px+Math.cos(yaw)*width*.34,3.93,pz-Math.sin(yaw)*width*.34,yaw,Math.floor(Math.abs(x+z*2+yaw)))
      }
    })
    if (id===3) rooftop(kit,b)
    if (id===2) {
      climateUnit(kit,b)
      kit.box(x,h+.2,z,w+.45,.24,d+.45,0xedf7ff)
      for (let i=0; i<5; i++) kit.box(x,h-.55+i*.07,z,w+.08,.026,d+.08,0xd25921)
    }
    if (id===1) {
      medina(kit,b)
    }
  }
  for (const s of [-1,1]) for (const t of [-1,1]) kit.box(x+s*w/2,h/2,z+t*d/2,.17,h,.17,roof)
}

export function structure(kit: Kit, b: Solid, map: Arena) {
  const { x,y,z,w,h,d } = { ...b, y: b.h/2 }
  if (b.kind === "wall") return
  if (b.kind === "crate") return boxes(kit,b,map)
  if (b.kind === "block") {
    if (map.index !== 0) return building(kit,b,map)
    const count = h>5 ? 2 : 1
    for (let i=0; i<count; i++) cargo(kit,{...b,h:h/count,style:(b.style+i+(Math.abs(x)<4 && x>0?2:0))%3},i*h/count)
    return
  }
  if (b.kind === "pillar") {
    kit.box(x,y,z,w,h,d,map.index===4 ? 0x9f2517 : 0xe4ad77)
    for (const level of [.24,h-.52,h-.25]) kit.box(x,level,z,w+.1,.19,d+.1,map.index===4 ? 0xb38848 : 0x9d5732)
    return
  }
  const mat = kit.palette.surface("concrete",true)
  const g = kit.box(x,y,z,w,h,d,map.index===2 ? 0xf2faff : 0xc3b8a6,mat)
  kit.tile(g,w,h,d,3)
  if (b.kind === "barrier") {
    guardRail(kit,b,map.index)
    kit.box(x,h,z,w+.06,.12,d+.05,0x766659)
    if ([0,2,3].includes(map.index)) for (const s of [-1,1])
      for(let i=0; i<3; i++) kit.panel(x+w*(i-1)/3,y,z+s*(d/2+.01),w/3,h,s<0?pi:0,"props",5)
  } else {
    const edge = map.index===4 ? 0x713b27 : map.index===5 ? 0xf7e5c7 : 0xd9a740
    for (const s of [-1,1]) kit.box(x,h-.011,z+s*(d/2-.027),w,.032,.055,edge)
  }
}
