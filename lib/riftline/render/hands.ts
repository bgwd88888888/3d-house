import { Color, Group, Mesh, SphereGeometry } from "three"
import { Kit, type Palette, type Vec } from "./kit"
import { operators, type Operator } from "./operators"
import { dye, sleeve } from "./sleeve"

export function assemble(k:Kit,initial:Operator,wrist:Vec,elbow:Vec) {
  const hand=k.finish(new Group(),false)
  const arm=sleeve(k.palette,hand,wrist,elbow)
  const tints=[...hand.children,...arm.band.children].filter(m=>m instanceof Mesh).map(m=>dye(m.geometry))
  let team=-1
  function dress(look:Operator) {
    arm.dress(look)
    if (team===look.team) return
    team=look.team
    const leather=team ? new Color(1.75,.94,.55) : new Color(1,1,1)
    for(const tint of tints) tint(leather)
  }
  dress(initial)
  return {hand,align:arm.align,dress}
}

export function openHand(palette:Palette,look:Operator) {
  const k=new Kit(palette)
  const dark=0x191e27, cloth=0x303a46, leather=0x222931
  k.oval(-.073,-.063,.015,.132,.092,.162,leather,"cloth",[.19,-.38,.07])
  k.box(-.085,-.022,.018,.105,.046,.107,cloth,"cloth",.022,[.24,-.38,.1])
  for(let i=0;i<3;i++) k.box(-.059-i*.025,-.002,-.004-i*.01,.019,.016,.046,dark,"matte",.007,[.22,-.38,.1])
  for (let i=0;i<4;i++) {
    const x=-.012-.033*i
    const length=[.091,.1,.088,.07][i]
    const a:Vec=[x,-.035-.009*i,.004-.014*i]
    const b:Vec=[x-.004*i,-.009-.012*i,a[2]-length*.57]
    const c:Vec=[x+.005-.006*i,b[1]-.011-.004*i,b[2]-length*.41]
    const tip:Vec=[c[0]+.004,c[1]-.029,c[2]-.016]
    k.beam(a,b,.018,cloth,"cloth",.016)
    k.oval(...a,.04,.049,.058,dark)
    k.oval(...b,.036,.033,.036,dark)
    k.beam(b,c,.017,cloth,"cloth",.015)
    k.oval(...c,.032,.034,.039,dark)
    k.beam(c,tip,.015,leather,"cloth",.013)
    k.oval(...tip,.028,.031,.032,dark)
  }
  k.beam([-.057,-.061,.055],[.006,-.063,.058],.034,leather,"cloth",.024)
  k.oval(.007,-.061,.054,.05,.054,.05,cloth,"cloth")
  k.beam([.007,-.06,.054],[.036,-.026,.024],.023,dark,"cloth",.019)
  k.oval(.036,-.026,.024,.039,.041,.044,dark)
  return assemble(k,look,[-.096,-.096,.075],[-.35,-.292,.39])
}

export function openGlove(palette:Palette,look=operators[0]) {
  return openHand(palette,look).hand
}

const dark=0x171c24, cloth=0x353f4c, trim=0x495460

function joint(k:Kit,x:number,y:number,z:number,w:number,h:number,d:number,color:number) {
  k.add(new SphereGeometry(1,9,6).scale(w/2,h/2,d/2),[x,y,z],color,"matte")
}

function knuckle(k:Kit,x:number,y:number,z:number,side:number) {
  k.box(x,y,z,.024,.037,.027,dark,"matte",.009,[.16,.14,side*.24])
  k.box(x+.008*side,y+.004,z,.012,.022,.019,trim,"matte",.005,[.16,.14,side*.24])
}

function supportGrip(k:Kit) {
  k.oval(-.061,-.075,.023,.125,.109,.139,dark,"cloth",[.12,-.5,0])
  k.box(-.074,-.051,-.004,.064,.087,.128,cloth,"cloth",.024,[-.1,.13,.28])
  k.box(-.098,-.068,.02,.02,.056,.093,0x202832,"matte",.01,[-.1,.13,.28])
  for(let i=0;i<4;i++) {
    const z=-.056+i*.031
    const y=-.061-i*.003, tip=.008-.004*i
    k.beam([-.055,y,z],[.034,y,z],.019,cloth,"cloth",.018)
    joint(k,.034,y,z,.037,.039,.033,dark)
    k.beam([.033,y,z],[.053,-.039,z],.018,cloth,"cloth",.016)
    joint(k,.053,-.039,z,.034,.036,.032,dark)
    k.beam([.053,-.039,z],[.05,tip,z],.016,cloth,"cloth",.015)
    joint(k,.05,tip,z,.031,.037,.031,dark)
    knuckle(k,-.109-i*.001,-.047-i*.003,z,-1)
  }
  // Canted thumb rests alongside the fore-end, clear of the sight line.
  k.oval(-.06,-.005,.008,.045,.056,.102,dark,"cloth",[.35,.12,0])
  k.beam([-.057,.006,.011],[-.05,.017,-.053],.024,cloth,"cloth",.019)
  k.oval(-.05,.017,-.053,.041,.042,.048,dark)
  k.box(-.061,.028,-.023,.032,.014,.057,trim,"matte",.007,[.17,.12,.36])
  for(let i=-2;i<=2;i++) {
    k.box(-.078,-.007,i*.019,.039,.014,.015,0x151a21,"matte",.006,[.18,.21,-.31])
    k.box(-.078,-.001,i*.019,.027,.004,.004,0x636d77,"cloth",.001,[.18,.21,-.31])
  }
  k.box(-.089,-.09,.048,.094,.081,.078,cloth,"cloth",.029,[.21,-.58,.22])
}

function triggerGrip(k:Kit) {
  k.oval(.047,-.115,.093,.113,.124,.144,cloth,"cloth",[.18,.1,-.28])
  k.box(.086,-.112,.093,.029,.091,.091,dark,"matte",.014,[-.24,.12,-.29])
  for(let i=0;i<3;i++) {
    const y=-.093-i*.027,z=.008+i*.01
    k.beam([.05,y+.004,z+.042],[.036,y,z],.017,cloth,"cloth",.016)
    k.beam([.036,y,z],[-.025,y,z-.007],.017,dark,"cloth",.015)
    joint(k,-.027,y,z-.004,.035,.031,.032,cloth)
    k.beam([-.029,y,z],[-.04,y,z+.024],.014,cloth,"cloth",.013)
    joint(k,-.04,y,z+.025,.025,.027,.029,dark)
    knuckle(k,.072,y,z+.039,1)
  }
  k.beam([.051,-.072,.07],[.041,-.063,-.025],.018,cloth,"cloth",.016)
  joint(k,.042,-.063,-.025,.034,.033,.032,dark)
  k.beam([.042,-.063,-.025],[-.013,-.063,-.012],.015,cloth,"cloth",.013)
  joint(k,-.014,-.063,-.012,.029,.028,.026,dark)
  k.oval(-.034,-.065,.084,.05,.051,.109,cloth,"cloth",[.29,-.17,.15])
  k.oval(-.044,-.057,.039,.029,.039,.052,dark)
}

export function grippingHand(palette:Palette,support:boolean,look=operators[0]) {
  const k=new Kit(palette)
  if (support) supportGrip(k)
  else triggerGrip(k)
  return support ? assemble(k,look,[-.102,-.105,.052],[-.36,-.29,.355]) :
    assemble(k,look,[.07,-.144,.145],[.31,-.32,.41])
}

export function glove(palette:Palette,support:boolean,pistol:boolean,look=operators[0]) {
  const {hand}=grippingHand(palette,support,look)
  if(support) hand.position.z=pistol?.052:-.239
  return hand
}
