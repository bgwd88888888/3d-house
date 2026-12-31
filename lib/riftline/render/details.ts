import type { Solid } from "../battle/maps"
import { half, type Kit, type Surface, type Vec } from "./kit"

export function wallTools(kit:Kit,x:number,z:number,yaw:number) {
  const u=Math.sin(yaw),v=Math.cos(yaw)
  const point=(side:number,y:number,out:number):Vec=>[x+side*v+out*u,y,z-side*u+out*v]
  function box(side:number,y:number,out:number,w:number,h:number,d:number,color:number,mat:Surface="steel",tilt=0) {
    kit.box(...point(side,y,out),w,h,d,color,mat,0,[tilt,yaw,0])
  }
  return {box,point}
}

export function cargoLocks(kit:Kit,x:number,y:number,z:number,yaw:number,w:number,h:number) {
  const {box,point}=wallTools(kit,x,z,yaw)
  for (const s of [-1,1]) {
    box(s*(w*.5-.071),y+h/2,.016,.13,h,.11,0x41434b)
    for (const t of [.085,.36]) {
      const p=s*t*w
      kit.tube(...point(p,y+h/2,.049),.026,h-.34,0x919aa1,"steel",undefined,.027,7)
      for (const a of [.1,.32,.75,.91]) box(p,y+h*a,.046,.091,.067,.086,0x44494c)
      box(p-s*.106,y+.87,.079,.28,.046,.046,0xa8a59b)
      box(p-s*.18,y+.87,.08,.056,.126,.066,0x463e37)
    }
  }
}

export function lantern(kit:Kit,x:number,y:number,z:number) {
  kit.tube(x,y+.33,z,.012,.51,0x38261f)
  kit.oval(x,y,z,.371,.46,.371,0xff531f,"lit")
  for (let j=-3;j<=3;j++) {
    const radius=.188*Math.sqrt(1-(j*.232)**2)
    kit.tube(x,y+j*.053,z,radius,.012,0xb81f0e,"matte")
  }
  for (const s of [-1,1]) kit.tube(x,y+.215*s,z,.106,.052,0xc68834)
  kit.tube(x,y-.327,z,.019,.19,0xe25227,"cloth",undefined,.051)
}

export function trim(kit:Kit,b:Solid,id:number,x:number,z:number,width:number,yaw:number) {
  const {point,box}=wallTools(kit,x,z,yaw)
  const h=b.h, edge=width/2-.28
  const m=Math.abs(Math.floor(b.x*3+b.z+2*yaw))
  const side=m%2 ? -1 : 1
  const rail=[0,0xb88a5d,0x52606b,0x222639,0x543225,0xa59072][id]
  const seam=[0,0x875941,0xb9cddb,0x54607a,0x81543a,0xffdf9f][id]
  const base=[0,.235,.32,.265,.14,.145][id]
  box(0,base/2,.024,width,base,.085,rail,"matte")
  box(0,base,.062,width,.038,.085,seam)
  if (id===1 || id===4) {
    const count=Math.ceil(width/1.32)
    for (let i=0;i<count;i++) {
      const mid=width*((i+.5)/count-.5)
      box(mid,base*.45,.062,width/count-.015,base*.84,.044,i%2 ? 0x776353 : 0x917761,"matte")
    }
  }
  if (width<2.8) return
  if (id===1) {
    box(0,h-.14,.065,width,.17,.26,0xf0b974,"matte")
    for (const s of [-1,1]) {
      const p=s*(edge+.16)
      box(p,h/2,.054,.164,h,.18,0xbb8056,"matte")
      for (const t of [h-.38,h-.32,.34]) box(p,t,.12,.237,.05,.17,0x885136)
    }
    if (m%3===0) {
      box(0,h-.37,.072,width*.9,.17,.39,0x735239,"matte")
      for (let j=-3;j<=3;j++) box(j*width/7.55,h-.48,.19,.12,.14,.39,0x503827,"matte")
    }
  } else if (id===2 || id===3) {
    const snow=id===2
    const color=snow ? 0x58616d : 0x292939
    const pole=(edge-.04)*side
    kit.tube(...point(pole,h*.5,.093),.049,h-.03,color)
    for(let y=.55;y<h;y+=1.29) box(pole,y,.088,.16,.063,.135,0xafb1a9)
    const y=snow ? h-.52 : Math.min(h-.11,width*.56+.36)
    if (snow) {
      box(0,y,.17,width*.52,.087,.47,color)
      box(0,y+.069,.17,width*.52+.06,.087,.49,0xeff8ff,"matte")
      box(0,y-.066,.276,.96,.056,.15,0xffdd91,"lit")
      for(const s of [-1,1]) box(width*.216*s,y-.16,.145,.072,.052,.569,color,"steel",-.53)
      box(-pole,.82,.135,.25,.51,.187,0x39404b)
      box(-pole,.869,.232,.186,.164,.015,0x49d0df,"lit")
    } else {
      box(0,y-.035,.12,width-.17,.22,.38,color)
      box(0,y-.143,.31,width-.35,.039,.033,m%2 ? 0xfa2485 : 0x48ddfd,"lit")
      if (h-y>1.1 && m%3) {
        const station=(edge-.59)*-side
        box(station,y+.575,.211,1.08,.72,.459,0x817f92)
        box(station,y+.575,.448,.86,.543,.036,0x141723)
        for (let j=-3;j<=3;j++) box(station,y+.575+j*.074,.478,.91,.026,.056,0x69697b)
        kit.tube(...point(station+.24,(h+y+.87)/2,.133),.038,h-y-.87,0x414357)
      }
    }
  } else if (id===4) {
    box(0,h-.14,.06,width,.188,.264,0x562115,"matte")
    box(0,h-.223,.194,width,.029,.04,0xc58c42)
    for (const s of [-1,1]) {
      const p=s*(edge+.11)
      kit.tube(...point(p,h/2,.043),.132,h,0x882819,"lacquer")
      for (const at of [h-.35,.22]) kit.tube(...point(p,at,.043),.142,.099,0xb28141)
      box(s*(edge-.13),h-.287,.12,.39,.127,.471,0x5e2113,"matte")
    }
    if (width>4.6 && m%2) lantern(kit,...point(side*(edge-.32),h-.634,.407))
  } else if (id===5) {
    box(0,h-.112,.193,width+.22,.195,.602,0xf2d9b2,"matte")
    box(0,h-.22,.253,width,.028,.14,0xffda8b,"lit")
    for (const s of [-1,1]) {
      const p=s*(edge+.155)
      box(p,h/2,.081,.112,h,.178,0x593e2b)
      box(p,2.26,.177,.113,.57,.152,0x402f22)
      box(p,2.26,.26,.071,.429,.02,0xffcc78,"lit")
    }
    if (width>4.6) for (let j=0;j<5;j++) box(side*(edge-j*.127),h*.5,.12,.067,h-.32,.193,j%2 ? 0xb38358 : 0x85582e,"matte")
  }
}

export function guardRail(kit:Kit,b:Solid,id:number) {
  const {x,z,w,h,d}=b
  const accent=[0xe59823,0xbe855f,0xff6725,0x4ae5ff,0x592615,0xd7b091][id]
  for (const s of [-1,1]) {
    kit.box(x+s*(w/2-.14),h/2,z,.17,h+.02,d+.07,0x363840,"steel")
    kit.box(x+s*(w/2-.14),h*.8,z,.182,.077,d+.09,accent,id===3?"lit":"matte")
    for (const t of [-1,1]) {
      kit.tube(x+s*(w/2-.14),h*.61,z+t*(d/2+.04),.036,.027,0xa4a5a7,"chrome",[half,0,0],.036,6)
    }
    if (id===1 || id===4 || id===5) {
      kit.box(x,h*.25,z+s*d/2,w-.52,.081,.062,0x554739)
      kit.box(x,h*.78,z+s*d/2,w-.52,.047,.061,accent)
    }
  }
}
