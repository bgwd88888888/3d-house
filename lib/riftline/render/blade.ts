import * as T from "three"
import { half, Kit, Palette } from "./kit"
import { glove, openGlove } from "./hands"

function bladeModel(palette:Palette, simple:boolean) {
  const kit=new Kit(palette)
  const profile=new T.Shape()
  profile.moveTo(-.036,0)
  profile.lineTo(-.036,.147)
  profile.lineTo(-.026,.183)
  profile.lineTo(.016,.269)
  profile.lineTo(.027,.17)
  profile.lineTo(.027,.022)
  profile.lineTo(.034,.01)
  profile.lineTo(.034,0)
  profile.closePath()
  kit.add(new T.ExtrudeGeometry(profile,{depth:.008,bevelEnabled:!simple,bevelThickness:.002,bevelSize:.0015,bevelSegments:1}),[0,0,.061],0x455361,"steel")
  kit.box(0,-.097,.065,.054,.178,.055,0x21252d,"steel",.012)
  kit.box(0,-.008,.065,.126,.019,.056,0x232832,"steel",.006)
  if (!simple) {
    const edge=new T.Shape()
    edge.moveTo(-.037,.027)
    edge.lineTo(-.037,.147)
    edge.lineTo(-.027,.183)
    edge.lineTo(.016,.269)
    edge.lineTo(-.012,.172)
    edge.lineTo(-.019,.027)
    edge.closePath()
    kit.add(new T.ShapeGeometry(edge),[0,0,.0716],0xf2fdff,"chrome")
    kit.box(.009,.102,.071,.009,.177,.002,0x1a222b,"steel",.0007)
    kit.box(.009,.099,.072,.003,.13,.001,0xff842e,"lit")
    for(let i=0;i<8;i++) {
      kit.box(.029,.032+i*.009,.065,.009,.004,.01,0x141c23,"steel",0,[0,0,.32])
      kit.box(0,-.031-i*.019,.065,.059,.01,.059,0x101822,"matte",.004,[0,0,.18])
    }
    for(let i=0;i<3;i++) kit.box(-.003+i*.01,.015,.071,.005,.014,.002,0xec612a,"lit",0,[0,0,-.36])
    kit.box(0,-.02,.065,.071,.008,.059,0xf27430,"lacquer",.003)
    kit.tube(.048,-.008,.065,.012,.058,0xd7d7ce,"chrome",[half,0,0])
  }
  return kit.finish(new T.Group(),false)
}

export function fieldBlade(palette:Palette) {
  const model=bladeModel(palette,true)
  model.rotation.set(-half,.35,-.42)
  model.position.set(.03,-.142,.009)
  return model
}

export function heldBlade(palette:Palette) {
  const root=new T.Group(), right=bladeModel(palette,false), left=openGlove(palette)
  right.add(glove(palette,false,false))
  root.add(right,left)
  let remaining=0, heavy=false
  function strike(strong:boolean) {
    heavy=strong
    remaining=heavy?.62:.36
  }
  function pose(time:number,dt:number,sway:number,sprint:number,lower:number) {
    remaining=Math.max(0,remaining-dt)
    const phase=remaining/(heavy?.62:.36)
    const reach=Math.sin(Math.PI*Math.pow(phase,1.8))
    const slash=heavy?0:reach
    const swing=Math.sin(time*13.5)*sway
    const lift=Math.sin(time*3)*.008+Math.sin(time*27)*.008*sway
    right.position.set(.257-.425*slash+.032*swing-(heavy?.113*reach:0),
      -.234+lift-.255*lower+.076*reach,-.59+.044*swing-(heavy?.27*reach:.06*reach))
    right.rotation.set(-.11-.21*sprint-(heavy?reach:0),.25+slash*.61,.81+slash*.93+.095*swing)
    left.position.set(-.166-.054*reach,-.185+lift-.06*reach-.25*lower,-.635-.061*swing)
    left.rotation.set(.04,-.29,.38-.15*swing)
  }
  return {root,strike,pose}
}
