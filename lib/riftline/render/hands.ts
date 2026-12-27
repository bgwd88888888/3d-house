import { Group } from "three"
import { Kit, type Palette, type Vec } from "./kit"

function sleeve(k: Kit, wrist: Vec, elbow: Vec) {
  k.beam(elbow,wrist,.096,0x232e3d,"cloth",.054)
  for(let i=0; i<10; i++) {
    const n = i/10
    const size = .122+.074*n
    const p = wrist.map((v,j) => v+(elbow[j]-v)*n) as Vec
    k.oval(...p,size,size,.085,i%2 ? 0x293443 : 0x222c3a,"cloth")
  }
}

function cuff(k:Kit) {
  k.beam([-.118,-.118,.061],[-.171,-.155,.128],.08,0x171c24,"matte",.087)
  k.beam([-.126,-.125,.071],[-.164,-.15,.118],.082,0x485264,"cloth",.089)
  k.beam([-.151,-.142,.102],[-.158,-.146,.111],.089,0xe86f25,"matte")
  const tilt:Vec=[.52,-.65,.04]
  k.box(-.157,-.067,.115,.109,.029,.07,0x191c22,"matte",.009,tilt)
  k.box(-.163,-.055,.118,.087,.007,.043,0x424a54,"cloth",.003,tilt)
  for(let i=-1;i<=1;i++) k.box(-.164+i*.014,-.051,.121+i*.011,.009,.003,.029,0xf58b33,"matte",0,[.52,-.65,-.35])
}

export function openGlove(palette:Palette) {
  const k=new Kit(palette)
  const dark=0x191e27, cloth=0x303a46, leather=0x222931
  sleeve(k,[-.096,-.096,.075],[-.35,-.292,.39])
  k.beam([-.157,-.142,.148],[-.125,-.118,.109],.08,dark,"matte")
  k.beam([-.133,-.125,.12],[-.12,-.115,.105],.081,0xef6e29,"lacquer")
  k.oval(-.073,-.063,.015,.132,.092,.162,leather,"cloth",[.19,-.38,.07])
  k.box(-.085,-.022,.018,.105,.046,.107,cloth,"cloth",.022,[.24,-.38,.1])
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
  return k.finish(new Group(),false)
}

export function glove(palette: Palette, support: boolean, pistol: boolean) {
  const k = new Kit(palette)
  const dark = 0x14191f, cloth = 0x292f35, trim = 0x424751
  if (support) {
    sleeve(k,[-.102,-.105,.045],[-.36,-.29,.355])
    k.oval(-.061,-.075,.023,.125,.109,.139,dark,"cloth",[.12,-.5,0])
    k.box(-.073,-.036,0,.061,.084,.126,cloth,"matte",.023,[-.1,.13,.28])
    for (let i=0; i<4; i++) {
      const z = -.06+i*.031
      k.oval(.002,-.066,z,.141,.048,.039,cloth,"cloth")
      k.oval(.054,-.031,z,.04,.083,.036,dark)
      k.box(-.09,-.034,z,.035,.044,.024,trim,"matte",.009)
    }
    k.oval(-.053,.004,-.027,.042,.05,.143,dark,"cloth",[.14,.12,0])
    k.box(-.059,.019,-.028,.036,.024,.071,trim,"matte",.01)
    for(let i=-2;i<=2;i++) {
      k.box(-.074,-.004,-.009+i*.019,.039,.014,.015,0x151a21,"matte",.006,[.18,.21,-.31])
      k.box(-.073,.002,-.009+i*.019,.027,.004,.004,0x515760,"cloth",.001,[.18,.21,-.31])
    }
    cuff(k)
  } else {
    sleeve(k,[.07,-.144,.145],[.31,-.32,.41])
    k.oval(.038,-.116,.085,.118,.126,.148,cloth,"cloth")
    for (let i=0; i<3; i++) k.oval(-.006,-.096-i*.026,.036,.102,.032,.066,dark)
    k.oval(.038,-.059,.008,.037,.036,.098,cloth)
    k.oval(-.042,-.076,.052,.041,.039,.119,dark,"cloth",[.28,0,0])
  }
  const group = k.finish(new Group(),false)
  if (support) group.position.z = pistol ? .052 : -.239
  return group
}
