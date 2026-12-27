import * as T from "three"
import { blade, weapons } from "../catalog"
import { furniture, slide } from "./furniture"
import { optic } from "./sights"
import { fieldBlade } from "./blade"
import { finishes } from "../progress"
import { finishMaterial } from "./finish"
import { bitmap, half, Kit, Palette, seeded, type Surface } from "./kit"

const charcoal = 0x20242b, graphite = 0x333b45, metal = 0x59636b, black = 0x0c0f14
const axial: [number,number,number] = [half,0,0]
export const muzzle = [.62,.7,.42,.92,.69,.19]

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
  k.add(new T.PlaneGeometry(.122,.03),[-.039,.002,-.012],0xffffff,mat,[0,-half,0])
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
    k.oval(.134,-.043,.103,.047,.047,.046,black)
  } else if (index===4) {
    k.box(0,-.052,-.341,.088,.076,.228,charcoal,"matte",.019)
    for (let i=0;i<9;i++) k.box(0,-.053,-.247-i*.024,.096,.082,.012,black,"matte",.006)
  } else if (index===5) slide(k)
  return k.finish(root,false)
}

// At arena distance the silhouette, sight and barrel need only a single draw call.
export function fieldWeapons(palette: Palette) {
  return weapons.map((w,i)=>{
    if (i===blade) return fieldBlade(palette)
    const k = new Kit(palette), pistol = i===5
    const front = muzzle[i], span = front*.64
    k.tube(0,0,-front/2,.024,front,charcoal,"steel",axial)
    k.box(0,0,-span*.5,.086,.089,span+.14,graphite,"steel")
    k.box(0,-.075,.042,.063,.155,.071,charcoal,"steel",0,[-.24,0,0])
    k.box(0,.006,-span,.089,.091,.024,w.color,"steel")
    if (!pistol) {
      k.box(0,-.019,.207,.076,.104,.251,charcoal,"steel")
      k.box(0,-.057,.31,.085,.169,.036,black,"steel")
      k.box(0,-.116,-.092,.062,i===2?.26:.205,.081,charcoal,"steel",0,[i===1?.28:.087,0,0])
      k.box(0,.059,0,.064,.072,.107,charcoal,"steel")
      k.tube(0,.096,0,i===3?.056:.038,i===3?.38:.089,black,"steel",axial)
      k.tube(0,0,.04-front,.034,.089,black,"steel",axial)
      k.box(0,.047,-span*.61,.059,.019,span*.73,black,"steel")
    }
    return k.finish(new T.Group(),false)
  })
}

export function gunModel(palette: Palette, index: number, skin=0) {
  const root = new T.Group(), k = new Kit(palette)
  const color = skin ? finishes[skin].stripe : weapons[index].color
  const finish = finishMaterial(palette,skin)
  const shell = [0x505967,0x784e34,0x444c54,0xc4d1d5,0x713536][index]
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
    k.tube(0,-.008,.19,.034,.25,black,"steel",axial)
    k.box(0,-.022,.27,.078,.098,.163,graphite,skin ? finish : "matte",.012)
    k.box(0,-.057,.33,.09,.165,.047,charcoal,"matte",.012,[-.12,0,0])
    for (let i=0; i<6; i++) k.box(0,-.055,.322-.021*i,.08,.02,.01,0x181c21,"matte")
    k.box(0,0,-.024,.076,.082,.268,index===2 ? charcoal : shell,finish,.012)
    k.box(0,-.043,-.015,.069,.046,.245,charcoal,"steel",.011)
    k.box(0,-.046,-.107,.077,.083,.096,shell,finish,.006)
    k.box(0,.024,-.01,.079,.009,.188,charcoal,"steel",.003)
    k.box(0,.002,.074,.078,.071,.013,color,"lacquer",.003)
    k.box(0,.033,.099,.111,.017,.028,black,"steel",.006)
    k.box(0,.011,.105,.064,.027,.016,graphite,"steel",.003)
    for (const s of [-1,1]) for (const z of [-.12,.06,.092]) {
      k.tube(s*.04,-.011,z,.008,.005,metal,"chrome",[0,0,half],.008,6)
      k.tube(s*.043,-.011,z,.004,.003,black,"matte",[0,0,half],.004,6)
    }
    stencil(k,index)
    handguard(k,index,shell,color,finish)
    optic(k,index,color,finish)
  }
  const random = seeded(336)
  for(let i=0; !pistol && i<62; i++)
    k.box(-.0385,random()*.048-.024,.1-random()*.24,.0004,.00045,.002+random()*.01,metal,"steel",0,[random()-.5,0,0])
  k.finish(root,false)
  const mag = new Kit(palette)
  const h = [ .18,.22,.2,.114,.126,.045 ][index]
  const depth = index===2 ? .05 : .079
  const angle = index===1 ? .31 : .09
  mag.box(0,-h/2,0,.058,h,depth,graphite,finish,.008,[angle,0,0])
  for(let j=-1;j<=1;j++) mag.box(0,-h/2,j*depth*.25,.06,h*.82,.008,charcoal,"matte",.002,[angle,0,0])
  mag.box(0,-h,-angle*h*.5,.068,.021,depth+.007,black,"matte",.004,[angle,0,0])
  mag.box(0,-h+.023,-angle*h*.39,.061,.013,depth+.005,color,"lacquer",.002,[angle,0,0])
  const magazine = mag.finish(root,false)
  magazine.position.set(0,pistol?-.16:-.075,pistol?.083:-.108)
  return { root, magazine, action:actionPart(palette,root,index) }
}
