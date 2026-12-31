import * as T from "three"
import { cinders } from "./cinders"
import { engraving, plume, sleeve } from "./inlay"
import { half, type Kit, type Surface, type Vec } from "./kit"
import { profile } from "./receiver"

const axis:Vec=[half,0,0]
const brass=0xea953a, gold=0xffd47b, iron=0x1b1620, rose=0x7c121a
const sides=[-1,1]

function antlers(k:Kit,s:number,fire:Surface) {
  const root:Vec=[s*.043,.058,-.522]
  const path:Vec[]=[root,[s*.081,.084,-.489],[s*.086,.11,-.43],[s*.109,.15,-.376]]
  plume(k,path,.021,brass,.78)
  const branch=new T.CatmullRomCurve3(path.map(([x,y,z])=>new T.Vector3(x,y,z)))
  for(const u of [.18,.28,.38,.54,.63,.72]) {
    const band=new T.TorusGeometry(.019*(1-u**1.55)*(.92+.08*Math.cos(u*13)),.0019,5,14)
    band.applyQuaternion(new T.Quaternion().setFromUnitVectors(new T.Vector3(0,0,1),branch.getTangentAt(u)))
    band.scale(.88,1,1)
    k.add(band,branch.getPointAt(u).toArray(),u<.5?rose:gold,"steel")
  }
  plume(k,[[s*.05,.064,-.518],[s*.081,.097,-.50],[s*.094,.109,-.47],[s*.093,.158,-.465]],.011,gold,.79)
  plume(k,[[s*.075,.074,-.486],[s*.092,.107,-.438],[s*.113,.147,-.378]],.005,0xff922d,.77,fire)
  plume(k,[[s*.045,.053,-.516],[s*.087,.047,-.476],[s*.12,.066,-.44],[s*.129,.103,-.407]],.014,rose,.78)
  plume(k,[[s*.066,.058,-.507],[s*.1,.052,-.457],[s*.128,.098,-.412]],.005,gold,.83)
}

function lion(k:Kit,fire:Surface) {
  // A continuous split jaw cradles the barrel. Eyes and horns point outwards,
  // leaving an open channel down the centre of the optic.
  profile(k,[[-.668,.001],[-.672,.034],[-.64,.054],[-.607,.054],[-.553,.078],[-.475,.049],[-.468,-.024],[-.568,-.043],[-.597,.004]],.097,iron,"steel",.008)
  profile(k,[[-.673,-.033],[-.654,-.052],[-.621,-.048],[-.548,-.023],[-.496,-.039],[-.558,-.072],[-.659,-.072]],.083,rose,"lacquer",.004)
  k.tube(0,0,-.65,.029,.104,iron,"steel",axis,.029,24)
  k.tube(0,0,-.693,.034,.014,brass,"steel",axis,.036,24)
  k.tube(0,0,-.702,.027,.006,0x100b0d,"matte",axis,.027,24)
  k.add(new T.TorusGeometry(.022,.0027,6,22),[0,0,-.706],0xff6610,fire)
  k.oval(0,.062,-.565,.074,.049,.101,brass,"steel")
  k.oval(0,.079,-.566,.037,.016,.056,0xff5c0c,fire)
  for(const s of sides) {
    antlers(k,s,fire)
    const x=s*.056
    profile(k,[[-.679,.024],[-.661,.051],[-.627,.049],[-.60,.022],[-.568,.017],[-.543,-.003],[-.615,.004],[-.671,.008]],.017,brass,"steel",.003,x)
    k.oval(s*.065,.032,-.652,.008,.019,.024,iron,"matte",[.52,0,0])
    k.oval(s*.061,.031,-.564,.023,.062,.094,iron,"steel",[-.27,0,0])
    k.oval(s*.071,.034,-.566,.014,.031,.059,brass,"steel",[-.3,0,0])
    k.oval(s*.073,.034,-.566,.012,.024,.046,0xff4a0c,fire,[-.3,0,0])
    k.oval(s*.079,.034,-.565,.006,.021,.007,0xfff2a2,fire,[-.24,0,0])
    plume(k,[[s*.061,.037,-.613],[s*.073,.058,-.566],[s*.068,.068,-.52],[s*.068,.084,-.501]],.013,gold,.79)
    plume(k,[[x,.012,-.613],[s*.072,.007,-.563],[s*.078,.033,-.519],[s*.11,.044,-.478]],.012,brass)
    plume(k,[[x,.009,-.653],[x,-.024,-.653],[x,-.049,-.64]],.01,0xffedb2,1)
    plume(k,[[x,-.052,-.611],[x,-.032,-.613],[x,-.016,-.621]],.008,gold,1)
    plume(k,[[x,-.044,-.664],[x,-.051,-.624],[x,-.029,-.558],[s*.085,-.043,-.494]],.008,brass,.82)
    plume(k,[[x,.018,-.624],[s*.09,-.006,-.575],[s*.104,-.007,-.497],[s*.118,-.031,-.436]],.005,gold,.95)
    for(let i=0;i<4;i++) {
      const y=.032-i*.023
      const z=-.524+i*.004
      plume(k,[[s*.063,y,z],[s*.069,y+.012,z+.041],[s*.075,y,z+.076],[s*.092,y+.049-i*.019,z+.156-i*.015]],.022,i%2?brass:rose)
      plume(k,[[s*.076,y,z],[s*.08,y+.011,z+.046],[s*.085,y,z+.082],[s*.092,y+.046-i*.018,z+.15-i*.015]],.004,0xff671e,.68,fire)
    }
  }
}

function crown(k:Kit,fire:Surface) {
  sleeve(k,2,.115,.002,.0524,.101,0xffffff)
  for(const z of [-.054,.043,.06]) {
    k.add(new T.TorusGeometry(.051,.0036,8,40),[0,.115,z],brass,"steel")
  }
  k.add(new T.TorusGeometry(.047,.0017,6,40),[0,.115,.062],0xff651c,fire)
  for(const s of sides) {
    plume(k,[[s*.049,.106,.043],[s*.059,.131,.017],[s*.067,.153,-.023],[s*.092,.183,-.092]],.012,brass,.95)
    plume(k,[[s*.056,.109,.046],[s*.067,.136,.014],[s*.072,.148,-.022],[s*.086,.17,-.069]],.005,0xff4917,.73,fire)
    plume(k,[[s*.049,.081,.05],[s*.065,.097,.018],[s*.078,.115,-.032],[s*.089,.105,-.085]],.01,rose,.98)
    plume(k,[[s*.051,.082,.057],[s*.066,.098,.027],[s*.084,.11,-.065]],.004,gold,.79)
  }
  for(let i=0;i<12;i++) {
    const a=(i+.5)*Math.PI/6
    k.box(Math.sin(a)*.051,.115+Math.cos(a)*.051,.064,.003,.007,.002,gold,"steel",.0006,[0,0,-a])
  }
  k.box(0,.053,.06,.056,.018,.006,brass,"steel",.003)
  k.box(0,.053,.065,.015,.015,.006,0xff4a0c,fire,.002,[0,0,.785])
}

// The receiver and front guard keep clear of the two moving hands and bolt.
function armor(k:Kit,fire:Surface) {
  for(const s of sides) {
    k.box(s*.041,-.002,.002,.008,.066,.167,brass,"steel",.004)
    engraving(k,0,s*.0454,-.002,.002,.16,.059,0xffffff)
    k.box(s*.043,-.005,-.255,.009,.083,.197,iron,"steel",.004)
    engraving(k,1,s*.0478,-.005,-.255,.189,.076,0xffffff)
    k.box(s*.042,-.012,.241,.009,.064,.132,brass,"steel",.004)
    engraving(k,2,s*.0468,-.012,.241,.124,.057,0xffffff)
    k.beam([s*.037,-.048,.196],[s*.039,-.111,.31],.004,brass,"steel")
    k.beam([s*.037,-.048,.18],[s*.037,-.12,.306],.003,rose,"steel")
    for (const z of [-.378,-.218,-.16,.129,.16])
      k.box(s*.042,.002,z,.007,.073,.01,brass,"steel",.001)
    for(let j=0;j<5;j++) {
      const z=-.182-j*.041
      plume(k,[[s*.032,.049,z],[s*.033,.071,z+.033],[s*.044,.075,z+.063]],.012,j%2?brass:rose,.81)
      k.beam([s*.039,.045,z],[s*.042,.07,z+.044],.0028,0xff4712,fire)
    }
  }
  for(const z of [.132,.154]) k.tube(0,-.004,z,.036,.011,brass,"steel",axis,.036,20)
  k.box(0,.026,.234,.072,.012,.133,iron,"steel",.004)
  for(const s of sides) k.box(.033*s,.032,.235,.004,.003,.124,brass,"steel")
}

function aperture(root:T.Group) {
  // Write depth at the objective lens to keep the front sight clear, while
  // preserving the world color and the reticle on the rear lens.
  const mask=new T.Mesh(new T.CircleGeometry(.042,40),new T.MeshBasicMaterial({colorWrite:false}))
  mask.position.set(0,.115,-.05)
  mask.renderOrder=-1
  mask.visible=false
  root.add(mask)
  return mask
}

export function emberRifle(k:Kit,root:T.Group) {
  const fire=new T.MeshBasicMaterial({vertexColors:true})
  lion(k,fire)
  crown(k,fire)
  armor(k,fire)
  const mask=aperture(root), flow=cinders(k)
  return (time:number,heat=0,flash=0,streak=0,ads=0)=>{
    mask.visible=ads>.74
    if (mask.visible) mask.scale.setScalar(Math.min(1,(ads-.74)*5))
    const pulse=.5+.5*Math.sin(time*3.5)
    const energy=Math.min(1,heat+.15*Math.min(3,streak)+flash*13)
    flow(time,energy,ads)
    fire.color.setRGB(.92+pulse*.5+energy*2.4,.41+pulse*.52+energy*3,.32+energy*1.6)
  }
}

// A lightweight silhouette for third-person models using their existing material.
export function fieldEmber(k:Kit) {
  k.tube(0,0,-.573,.059,.153,rose,"steel",axis,.067,8)
  for(const s of sides) {
    k.beam([s*.038,.029,-.564],[s*.105,.128,-.397],.025,brass,"steel",.001)
    k.beam([s*.051,.021,-.598],[s*.067,.051,-.551],.015,0xff841d,"steel",.013)
    k.beam([s*.048,.014,-.544],[s*.082,-.018,-.356],.031,brass,"steel",.003)
  }
  k.tube(0,0,-.666,.037,.012,gold,"steel",axis,.037,10)
}
