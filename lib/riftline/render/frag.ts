import * as T from "three"
import { half, Kit, type Palette, pi, type Vec } from "./kit"
import { facets, quad } from "./shell"

const dark=0x222a2d,steel=0x788080,amber=0xff621a

// Each raised pad has four sloping edges over a dark, continuous shell.
// Leave the centre groove open for a band visible at any rotation.
function casing(k:Kit) {
  const profile=[
    [0,-.108],[.047,-.108],[.078,-.084],[.087,-.044],[.087,-.012],
    [.087,.004],[.081,.038],[.057,.063],[.037,.068],[0,.068]
  ]
  k.add(new T.LatheGeometry(profile.map(([r,y])=>new T.Vector2(r,y)),12),[0,0,0],dark,"steel")
  const pads:number[][]=[[],[]]
  const at=(a:number,y:number,r:number):Vec=>[r*Math.sin(a),y,r*Math.cos(a)]
  const span=pi/6
  for(const row of [2,3,5,6]) {
    const [r0,y0]=profile[row],[r1,y1]=profile[row+1]
    for(let i=0;i<12;i++){
      const lo=i*span,hi=lo+span
      const vertices=pads[(i+row)%2]
      const rim=[at(lo,y0,r0),at(hi,y0,r0),at(hi,y1,r1),at(lo,y1,r1)]
      const face=[at(lo+.039,y0+.003,r0+.008),at(hi-.039,y0+.003,r0+.008),
        at(hi-.039,y1-.003,r1+.008),at(lo+.039,y1-.003,r1+.008)]
      quad(vertices,face[0],face[1],face[2],face[3])
      for(let j=0;j<4;j++) {
        const next=(j+1)%4
        quad(vertices,rim[j],rim[next],face[next],face[j])
      }
    }
  }
  pads.forEach((tiles,i)=>facets(k,[0,0,0],tiles,i?0x667452:0x576445,"steel"))
  k.add(new T.CylinderGeometry(.089,.089,.013,12,1,true),[0,-.004,0],amber,"lit")
  k.tube(0,-.09,0,.075,.009,0xb89951,"steel",undefined,.067)
}

export function fragModel(palette:Palette):T.Group {
  const k=new Kit(palette)
  casing(k)
  k.tube(0,.071,0,.043,.015,steel,"steel",undefined,.047,8)
  k.box(0,.089,0,.057,.028,.044,dark,"steel")
  k.box(.009,.106,0,.086,.012,.039,steel,"steel")
  k.tube(-.017,.092,0,.009,.059,0xb59c6a,"steel",[half,0,0],.009,8)
  k.add(new T.TorusGeometry(.018,.003,4,10),[-.041,.084,0],0xb5b6aa,"steel")
  k.box(.074,.071,0,.013,.091,.039,steel,"steel",0,[0,0,.662])
  k.box(.103,.004,0,.013,.077,.039,steel,"steel",0,[0,0,.079])
  k.box(.105,-.016,0,.015,.012,.041,amber,"lit",0,[0,0,.079])
  k.box(.011,.113,0,.038,.004,.018,amber,"lit")
  return k.finish(new T.Group(),false).removeFromParent()
}
