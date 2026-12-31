import { Group } from "three"
import { secondary } from "../catalog"
import { Kit, type Palette, type Surface, half } from "./kit"
import { engraving } from "./inlay"
import { profile } from "./receiver"

const dark=0x1b212a, steel=0x485462, alloy=0xa0a8aa

export function magFit(id:number) {
  const pistol=id===secondary
  return {
    length:[.178,.209,.217,.119,.134,.155][id],
    depth:pistol?.05:id===2?.046:.077,
    angle:pistol?-.29:id===1?.21:id===2?-.068:.083,
    y:pistol?-.032:-.074, z:pistol?.047:-.108
  }
}

function scalePlate(k:Kit,s:number) {
  engraving(k,1,s*.031,-.057,0,.069,.075,0xffda94)
  for(let i=0;i<4;i++) {
    const z=-.005-i*.004,y=-.1-i*.019
    profile(k,[[z-.033,y],[z,y-.011],[z+.033,y],[z+.029,y-.016],[z-.003,y-.029],[z-.035,y-.016]],
      .004,i%2?0x78121e:0x381721,"steel",.001,s*.031)
    k.beam([s*.033,y,z-.033],[s*.033,y-.011,z],.0018,0xffb83c,"steel")
    k.beam([s*.033,y-.011,z],[s*.033,y,z+.033],.0018,0xffb83c,"steel")
  }
}

export function magazine(palette:Palette,parent:Group,id:number,accent:number,surface:Surface) {
  const k=new Kit(palette)
  const {length:h,depth,angle,y,z}=magFit(id)
  const pistol=id===secondary, w=pistol?.037:id===2?.043:.055
  const d=depth*.5, taper=id===1?.02:.004, base=-h+.014
  profile(k,[[-d,0],[d,0],[d,-h*.45],[d-taper,base],[-d-taper,base],[-d,-h*.45]],w,id===1?0x46101d:steel,surface,.003)
  k.box(0,-.005,0,w+.003,.011,depth+.004,dark,"steel",.002)
  k.box(0,-h+.006,-taper,w+.012,.019,depth+.009,0x0b121b,"matte",.005)
  k.box(0,base+.008,-taper*.93,w+.003,.008,depth+.004,accent,"steel",.002)
  for(const s of [-1,1]) {
    if (id===1) scalePlate(k,s)
    else for (const f of [-.57,0,.57]) {
      const at=f*d
      profile(k,[[at-.004,-.022],[at+.004,-.022],[at+.004,-.45*h],[at+.004-taper*.82,base+.021],
        [at-.004-taper*.82,base+.021],[at-.004,-.45*h]],.004,dark,"matte",.0008,s*w/2)
    }
    if (id===0 || id===3 || id===4) {
      k.box(s*w*.5,-.058,.022,.005,.061,.012,0x0a1014,"matte",.002)
      for(let i=0;i<5;i++) k.box(s*(w+.006)*.5,-.037-i*.01,.022,.002,.007,.007,i<3?0xc49551:steel,"steel")
    }
  }
  k.tube(0,.001,.004,.009,depth-.02,0xd59348,"steel",[half,0,0])
  k.tube(0,.001,-d+.009,.009,.015,0xa54f28,"steel",[half,0,0],.002)
  k.tube(0,.001,d-.005,.0095,.003,alloy,"steel",[half,0,0])
  const mesh=k.finish(parent,false)
  mesh.position.set(0,y,z)
  mesh.rotation.x=angle
  return mesh
}
