import * as T from "three"
import { blade, weapons } from "../catalog"
import { meleeWeapons } from "../meleeCatalog"
import { furniture, slide } from "./furniture"
import { optic } from "./sights"
import { fieldBlade } from "./blade"
import { emberRifle, fieldEmber } from "./ember"
import { fieldFrost, frostRifle } from "./frost"
import { carrier, profile, receiver, stock } from "./receiver"
import { magazine } from "./magazine"
import { finishes } from "../progress"
import { finishMaterial } from "./finish"
import { bitmap, half, Kit, Palette, seeded, type Surface } from "./kit"

const charcoal = 0x20242b, graphite = 0x333b45, metal = 0x59636b, black = 0x0c0f14
const axial: [number,number,number] = [half,0,0]
export const muzzle = [.62,.7,.42,.92,.69,.19]
export const boltKnob=[.134,-.043,.103] as const
const shellColors=[0x505967,0x441421,0x444c54,0xc4d1d5,0x713536,0x424955]

function stencil(k: Kit, index: number) {
  const mat = k.palette.material("mark"+index,() => {
    const map = bitmap(512,128,c => {
      c.fillStyle = "#272c34"
      c.fillRect(0,0,512,128)
      c.fillStyle = "#eee8dd"
      c.font = "bold 66px monospace"
      c.fillText(weapons[index].name+"  //",14,64)
      c.font = "26px monospace"
      c.fillText("RIFT DIVISION    0820-"+(index+1),16,106)
      c.fillStyle = "#ff631f"
      for(let i=0; i<3; i++) c.fillRect(396+i*27,20,18,45)
    })
    return new T.MeshStandardMaterial({ map, roughness:.64 })
  })
  k.add(new T.PlaneGeometry(.108,.027),[-.039,.002,.001],0xffffff,mat,[0,-half,0])
}

function handguard(k: Kit, index: number, shell: number, stripe: number, finish:Surface) {
  const length = muzzle[index], front = length-(index===3 ? .32 : .15)
  const mid = -(front+.145)/2
  k.tube(0,0,-length/2,.019,length-.015,graphite,"steel",axial)
  k.box(0,0,mid,.076,.079,front-.14,shell,finish,.013)
  const slots = index===1 || index===4 ? 0 : Math.ceil((front-.16)/.033)
  for (let i=0; i<slots; i++) {
    const z = -.171-i*.033
    k.box(0,.012,z,.078,.018,.023,black,"matte",.003)
    k.box(0,-.018,z,.078,.009,.023,black,"matte",.003)
  }
  k.box(0,0,-front,.08,.081,.028,charcoal,"steel",.01)
  k.box(0,0,.025-front,.078,.081,.012,stripe,"lacquer",.009)
  k.tube(0,0,.06-length,.031,.12,black,"steel",axial)
  for(let i=0; i<6; i++) k.tube(0,0,.011+i*.017-length,.032,.009,i===5 ? stripe : graphite,"steel",axial)
  k.tube(0,0,-length,.023,.001,black,"matte",axial)
  const rail=index===1 || index===4 ? .147 : front
  k.box(0,.04,-rail/2,.045,.011,rail+.15,graphite,"steel")
  for(let j=0; j<Math.floor((rail+.075)/.016); j++)
    k.box(0,.049,.072-j*.016,.05,.011,.01,j%8===0 ? metal : graphite,"steel",.002)
  furniture(k,index,stripe,finish)
}

function actionPart(palette:Palette,root:T.Group,index:number) {
  const k=new Kit(palette)
  if (index===3) {
    k.tube(.021,0,.077,.026,.161,metal,"steel",axial)
    k.tube(.089,-.024,.103,.017,.11,graphite,"steel",[0,0,1.21])
    k.oval(...boltKnob,.047,.047,.046,black)
  } else if (index===4) {
    k.box(0,-.052,-.341,.088,.076,.228,charcoal,"matte",.019)
    for (let i=0;i<9;i++) k.box(0,-.053,-.247-i*.024,.096,.082,.012,black,"matte",.006)
  } else if (index===5) slide(k)
  else carrier(k,index)
  return k.finish(root,false)
}

// At arena distance the silhouette, sight and barrel need only a single draw call.
export function fieldWeapons(palette: Palette,mode=0) {
  const melee=mode===1 ? [] : meleeWeapons.map((_,id)=>fieldBlade(palette,id))
  if (mode===2) return melee
  const guns=weapons.slice(0,blade).map((w,i)=>{
    const k = new Kit(palette), pistol = i===5
    const front = muzzle[i], span = front*.64
    k.tube(0,0,-front/2,.024,front,charcoal,"steel",axial)
    profile(k,[[-span-.034,.023],[-span,.042],[.054,.042],[.107,.024],[.09,-.034],[-span,-.043]],.082,shellColors[i],"steel",.004)
    k.box(0,-.075,.042,.063,.155,.071,charcoal,"steel",0,[-.24,0,0])
    k.box(0,.002,-span,.084,.08,.014,w.color,"steel")
    if (!pistol) {
      profile(k,[[.065,.015],[.307,.025],[.305,-.073],[.142,-.036],[.077,-.035]],.067,charcoal,"steel",0)
      k.box(0,-.057,.305,.081,.169,.036,black,"steel",0,[-.12,0,0])
      k.box(0,-.116,-.092,.062,i===2?.26:.205,.081,charcoal,"steel",0,[i===1?.28:.087,0,0])
      k.box(0,.061,0,.079,.034,.123,charcoal,"steel")
      if(i===3 || i===1) {
        const size=i===3?.056:.043, depth=i===3?.38:.098
        k.tube(0,.105,0,size,depth,black,"steel",axial)
        k.tube(0,.105,-depth/2,size*.76,.004,0x255675,"steel",axial)
        k.tube(0,.105,-depth*.34,size+.006,.016,graphite,"steel",axial)
      } else {
        for(const s of [-1,1]) k.box(s*.034,.112,0,.014,.082,.047,black,"steel")
        k.box(0,.149,0,.071,.013,.046,black,"steel")
      }
      k.tube(0,0,.041-front,.034,.087,graphite,"steel",axial)
      k.tube(0,0,.064-front,.036,.012,w.color,"steel",axial)
      k.tube(0,0,-front-.003,.022,.004,black,"steel",axial)
      k.box(0,.047,-span*.61,.059,.019,span*.73,black,"steel")
      for(let j=0;j<5;j++) k.box(0,.009,-span*(.37+j*.115),.084,.023,.023,black,"steel")
    }
    if (i===1) fieldEmber(k)
    if (i===3) fieldFrost(k)
    return k.finish(new T.Group(),false)
  })
  return guns.concat(melee)
}

export function gunModel(palette: Palette, index: number, skin=0) {
  const root = new T.Group(), k = new Kit(palette)
  const color = skin ? finishes[skin].stripe : weapons[index].color
  const finish = finishMaterial(palette,skin)
  const shell = shellColors[index]
  const pistol = index === 5
  k.box(0,-.098,.065,.065,.166,.084,charcoal,"matte",.014,[-.29,0,0])
  for(let i=0;i<8;i++) k.box(0,-.075-i*.013,.045+i*.004,.067,.006,.079,graphite,"matte",.003)
  k.box(0,-.081,-.012,.022,.01,.096,charcoal,"steel",.003)
  k.box(0,-.062,-.05,.019,.047,.009,charcoal,"steel",.003)
  k.box(0,-.056,.005,.012,.039,.01,metal,"steel",.002,[-.25,0,0])
  if (pistol) {
    k.box(0,-.031,-.035,.065,.048,.273,black,"matte",.009)
    k.tube(0,.007,-.14,.021,.1,graphite,"steel",axial)
    k.tube(0,.007,-.19,.015,.002,black,"matte",axial)
  } else {
    const furnitureFinish=index===1 && !skin ? "lacquer" : finish
    stock(k,index,skin || index===1 ? furnitureFinish : "matte",color)
    receiver(k,index,index===2 ? charcoal : shell,finish,color)
    if (index!==1) stencil(k,index)
    handguard(k,index,shell,color,furnitureFinish)
    optic(k,index,color,finish)
  }
  const random = seeded(336)
  for(let i=0; !pistol && i<62; i++)
    k.box(-.0385,random()*.048-.024,.1-random()*.24,.0004,.00045,.002+random()*.01,metal,"steel",0,[random()-.5,0,0])
  const pulse=index===1 ? emberRifle(k,root) : index===3 ? frostRifle(k) : undefined
  k.finish(root,false)
  return { root, pulse, magazine:magazine(palette,root,index,color,finish), action:actionPart(palette,root,index) }
}
