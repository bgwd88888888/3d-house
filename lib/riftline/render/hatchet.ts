import * as T from "three"
import { shell } from "./armorShape"
import type { Kit } from "./kit"
import { center, facet, gunmetal, haft, rivet, rubber, silver } from "./meleeForge"

const red=0xd64428, bevel=0x546579
type Outline=[number,number][]

function plate(k:Kit,field:boolean) {
  const shape:Outline=[[-.133,.356],[-.116,.215],[-.088,.238],[-.049,.253],[.041,.253],
    [.116,.218],[.079,.281],[.03,.321],[-.048,.332]]
  const points=(path:Outline)=>path.map(([x,y])=>new T.Vector2(x,y))
  const face=new T.Shape(points(shape))
  face.holes.push(new T.Path(points([[-.109,.256],[-.112,.309],[-.104,.317],[-.05,.307],[-.046,.299],[-.051,.289]])))
  const g=new T.ExtrudeGeometry(face,{depth:.029,bevelEnabled:!field,bevelThickness:.0015,bevelSize:.0015,bevelSegments:1})
  k.add(g,[0,0,center-.0145],gunmetal,"steel")
}

export function hatchet(k:Kit,field:boolean) {
  haft(k,field,rubber,red)
  shell(k,[0,0,center],[[-.015,.029,.03],[.018,.032,.028],[.086,.024,.021],[.154,.022,.022],
    [.222,.03,.026],[.253,.032,.029],[.329,.028,.026]],red,"steel",field?8:12,.55)
  k.box(0,.274,center,.072,.112,.065,rubber,"steel",field?0:.009)
  k.box(0,.282,center,.061,.081,.07,bevel,"steel",field?0:.008)
  // Relief through the cheek and a tapered pry pick behind the eye.
  plate(k,field)
  facet(k,[
    [.18,-.137,-.137,0],[.197,-.144,-.128,.007],[.218,-.151,-.112,.013],
    [.242,-.156,-.113,.015],[.273,-.16,-.115,.016],[.32,-.166,-.12,.016],
    [.351,-.175,-.127,.015],[.361,-.18,-.141,.011],[.375,-.187,-.187,0]
  ],field ? [[0,0,silver],[.45,.8,bevel],[.8,1,gunmetal],[1,0,0]] : [
    [0,0,0xf5f6fa],[.083,.22,0xbcc9d9],[.41,.75,0x6a819a],[.53,.9,0x28313b],
    [.67,.96,red],[.745,.985,0x74231d],[.82,1,gunmetal],[1,0,0]
  ],field)
  facet(k,[[.218,.116,.116,0],[.238,.073,.106,.016],[.253,.041,.073,.016],[.259,.036,.039,.015]],
    [[0,0,silver],[.29,1.09,bevel],[.55,1.08,gunmetal],[1,0,0]],field)
  k.tube(0,.212,center,.035,.011,bevel)
  k.box(0,.333,center,.066,.011,.06,red,"steel",field?0:.004)
  if(field) return
  rivet(k,0,.3,.035,.0135)
  rivet(k,0,.265,.035,.011)
  for (const s of [-1,1]) {
    k.box(0,.124,center+s*.023,.022,.191,.009,rubber,"matte",.002)
    k.box(0,.155,center+s*.0275,.005,.074,.001,red,"steel")
    for (let i=0;i<4;i++) k.box(0,.055+i*.014,center+s*.0275,.02,.006,.001,bevel,"steel",0,[0,0,-.32])
    for (let i=0;i<3;i++) {
      k.box(-.088+i*.013,.33-i*.003,center+s*.016,.006,.014,.001,i===2?silver:red,"steel",0,[0,0,-.67])
    }
    k.box(.059,.269,center+s*.016,.04,.009,.001,red,"steel",0,[0,0,-.66])
  }
  shell(k,[0,.016,center],[[-.006,.034,.03],[.006,.034,.03]],rubber,"steel",12,.55)
  k.box(.01,-.194,center,.087,.023,.059,gunmetal,"steel",.007,[0,0,.17])
  k.box(-.018,-.201,center,.036,.015,.046,red,"steel",.004,[0,0,.17])
}
