import * as T from "three"
import { type Fighter } from "../battle/types"
import { arm, poseArms } from "./arms"
import { stride, type Gait } from "./gait"
import { leg, poseLeg } from "./legs"
import { bitmap, half, Kit, type Palette, pi } from "./kit"

const dark = 0x1a202a, belt = 0x303542
function helmet(k: Kit, team: number, color: number, stripe: number) {
  k.oval(0,.63,-.073,.311,.383,.329,dark,"cloth")
  k.oval(0,.722,-.063,.372,.267,.401,color,"uniform")
  k.oval(0,.645,-.153,.371,.137,.25,0x141e24)
  k.oval(0,.651,-.184,.329,.102,.237,team===0 ? 0x52bcef : 0xff7314,"visor")
  k.oval(0,.673,-.24,.216,.009,.137,team===0 ? 0xa2edff : 0xffc772,"lit")
  k.box(0,.612,-.281,.048,.053,.044,0x151821,"matte",.009)
  k.box(0,.799,-.198,.079,.041,.103,0x3b4044,"steel",.014)
  k.box(0,.761,-.278,.061,.04,.023,0x151b21,"matte",.007)
  k.box(0,.724,-.238,.37,.058,.14,color,"matte",.025)
  k.box(0,.763,-.259,.092,.103,.031,belt,"steel",.012)
  for(let j=-1;j<=1;j++) {
    k.box(j*.062,.843,-.073,.033,.022,.131,belt,"steel",.007)
    k.box(0,.535+j*.018,-.263,.089,.01,.012,0x0c1017)
  }
  k.beam([.204,.603,-.094],[.217,.537,-.238],.01,0x181c21)
  k.beam([.217,.537,-.238],[.069,.52,-.29],.01,0x181c21)
  k.oval(.069,.52,-.29,.059,.033,.036,belt)
  k.box(0,.52,-.216,.12,.105,.088,0x373942,"matte",.026)
  for (const s of [-1,1]) {
    k.beam([s*.15,.586,-.107],[s*.049,.467,-.204],.017,0x393d42,"cloth")
    k.box(s*.159,.734,-.152,.042,.062,.137,0x141923,"matte",.012)
    k.oval(s*.179,.612,-.056,.09,.186,.151,belt,"steel")
    k.box(s*.206,.627,-.045,.05,.066,.08,stripe,"lacquer",.01)
    k.box(s*.085,.776,-.047,.043,.133,.324,color,"matte",.018)
    k.box(s*.086,.847,-.041,.041,.012,.166,stripe,"lacquer")
  }
}

export function soldier(palette: Palette, team: number) {
  const color = team===0 ? 0x315788 : 0x952d26, stripe = team===0 ? 0x46ceff : 0xff4323
  const suit = team===0 ? 0x475369 : 0x62534b
  const root = new T.Group(), k = new Kit(palette)
  k.box(0,.206,0,.472,.565,.339,suit,"uniform",.103)
  k.box(0,.23,-.041,.484,.42,.361,dark,"matte",.063)
  k.box(0,.314,.191,.398,.43,.212,belt,"uniform",.067)
  k.box(0,.308,.289,.334,.232,.061,color,"cloth",.018)
  k.box(0,.281,.318,.246,.045,.011,stripe,"lit")
  k.box(0,.272,-.207,.302,.16,.06,color,"cloth",.021)
  k.box(0,.293,-.24,.23,.043,.01,stripe,"lit")
  k.beam([-.168,.36,.188],[-.19,.69,.176],.012,dark)
  for (const s of [-1,1]) {
    k.box(s*.138,.3,.324,.037,.271,.029,dark,"cloth",.006)
    k.box(s*.138,.236,.341,.052,.051,.019,0x73766f,"steel",.006)
    k.box(s*.19,.139,.215,.075,.124,.19,dark,"cloth",.01)
    k.box(s*.185,.331,-.253,.061,.045,.012,0x776d57,"steel",.005)
    k.box(s*.252,.012,.034,.106,.164,.147,0x212a34,"matte",.014)
    for(let j=0;j<3;j++) k.box(s*.248,.006+j*.035,.106,.105,.014,.016,0x4a4e54,"cloth")
  }
  k.oval(0,.466,-.024,.427,.159,.409,belt,"cloth")
  k.box(0,-.03,0,.482,.102,.379,dark,"matte",.021)
  for (let i=-2; i<=2; i++) {
    k.box(i*.091,.105,-.19,.083,.166,.137,belt,"matte",.014)
    k.box(i*.091,.152,-.257,.077,.045,.014,0x484750)
  }
  for (const s of [-1,1]) {
    k.box(s*.17,.351,-.121,.074,.214,.244,belt,"cloth",.02)
    k.oval(s*.27,.36,-.041,.255,.244,.251,color,"uniform")
    k.box(s*.264,.378,-.158,.142,.082,.032,0x2a3238,"cloth",.009)
    for(let j=0;j<3;j++) k.box(s*.267,.35+j*.023,-.175,.092,.01,.014,0x909aa1)
    k.oval(s*.276,.334,-.051,.255,.065,.274,stripe,"lit")
  }
  helmet(k,team,color,stripe)
  const body = k.finish(root,false)
  body.position.y = .93
  const gun = new T.Group()
  gun.position.set(.103,.415,-.34)
  gun.rotation.y = .1
  body.add(gun)
  const support=arm(palette,suit,color,-1,body), grip=arm(palette,suit,color,1,body)
  const left = leg(palette,suit,-1,root), right = leg(palette,suit,1,root)
  const shadow = new T.Mesh(new T.PlaneGeometry(1.45,1.45),palette.material("shadow",()=>new T.MeshBasicMaterial({
    map:bitmap(64,64,c=>{
      const g = c.createRadialGradient(32,32,3,32,32,32)
      g.addColorStop(0,"#090a1291")
      g.addColorStop(1,"#090a1200")
      c.fillStyle = g
      c.fillRect(0,0,64,64)
    }),transparent:true,depthWrite:false
  })))
  shadow.rotation.x = -half
  shadow.position.y = .015
  root.add(shadow)
  return { root, body, gun, left, right, shadow, support, grip }
}

export function pose(model: ReturnType<typeof soldier> & {step:Gait}, p: Fighter, dt: number) {
  const { root, body, left, right, shadow, gun } = model
  const fall = p.hp ? 0 : Math.min(1,(2.6-p.dead)*2.53)
  const hurt = p.hp && p.hp<100 ? Math.max(0,1-p.lastHit*5)**2 : 0
  root.position.set(p.x,p.y,p.z)
  root.rotation.set(fall*1.39,-p.yaw,fall*.12*pi,"YXZ")
  const crouch = p.crouch ? 1 : 0
  const step = model.step = stride(model.step,p,dt)
  const bob = step.amount*Math.cos(step.phase)**2
  const hip = .81-crouch*.41-step.amount*(p.sprint?.102:.062)-bob*.038-Math.sin(fall*pi)*.16
  poseLeg(left,step,p,hip)
  poseLeg(right,step,p,hip)
  body.position.y = .915-crouch*.49-bob*.038-Math.sin(fall*pi)*.16
  body.rotation.x = p.pitch*.34-(p.sprint?.21:.075)-crouch*.11-Math.sin(fall*pi)*.41+hurt*.133
  body.rotation.z = Math.sin(step.phase)*step.amount*.045+hurt*(p.id%2?.077:-.077)
  gun.children.forEach((obj,i)=>{ obj.visible = i===p.gun })
  poseArms(model.support,model.grip,gun,p,fall)
  shadow.visible = p.grounded && !!p.hp
  root.visible = fall < 1 || p.dead > 1.49
  if (fall) root.position.y += fall*.17
}
