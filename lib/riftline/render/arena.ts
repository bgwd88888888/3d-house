import * as T from "three"
import type { Arena, Solid } from "../battle/maps"
import { bitmap, Kit, Palette, pi, half } from "./kit"
import { structure, eaves } from "./buildings"
import { facade, sign as neonSign } from "./facades"
import { cladding, outerFace } from "./frontage"
import { exterior } from "./exterior"
import { floor } from "./paving"
import { snowFence } from "./station"
import { portico } from "./terraces"
import { reflections } from "./reflections"
import { landmarks } from "./landmarks"
import { atmosphere } from "./light"

function signboard(kit: Kit, x: number, y: number, z: number, yaw: number, text: string, color: string) {
  const surface = kit.palette.material(text+color, () => {
    const map = bitmap(512,160,c => {
      c.fillStyle = "#16222c"
      c.fillRect(0,0,512,160)
      c.fillStyle = color
      c.fillRect(0,0,16,160)
      c.fillStyle = "#fbfcff"
      c.font = "900 75px sans-serif"
      c.textAlign = "center"
      c.fillText(text,260,108,450)
    })
    return new T.MeshBasicMaterial({ map })
  })
  kit.plane(x,y,z,3.3,1.05,yaw,surface)
}

function border(kit: Kit, b: Solid, map: Arena) {
  const side = b.w < b.d, sign = Math.sign(b.x || b.z)
  const yaw = side ? -sign*half : sign>0 ? pi : 0
  const count = side ? 7 : 5, width = (side ? map.d : map.w)/count
  const id = map.index
  for (let i = 0; i<count; i++) {
    const shift = width*(i-(count-1)/2)
    const x = side ? b.x : shift, z = side ? shift : b.z
    const rules = side ? [1.02,4,1.4,8,3.7,1.03] : [4.6,5.1,4.8,6.2,4.9,4.7]
    const h = rules[id] + (id===3 || id===1 ? (i%3)*1.2 : 0)
    const w = side ? .9 : width, d = side ? width : .9
    const col = [0x8b949c,0xeaad6f,0xcbd1d7,0x344458,0xfbf7e8,0xfff3dc][id]
    const g = kit.box(x,h/2,z,w,h,d,col,kit.palette.surface("concrete",true))
    kit.tile(g,w,h,d,4)
    const px = x + Math.sin(yaw)*.47, pz = z + Math.cos(yaw)*.47
    if (side && h<2) {
      if (id===2) snowFence(kit,px,pz,width,yaw,i)
      if (id===0) for (let j=0; j<5; j++) kit.panel(px,h*.5,z+(j-2)*width*.2,width*.2,h,yaw,"props",5)
      for (const a of [-1,0,1]) kit.box(x,h+.3,z+a*width/3,.08,.65,.08,0x39373a,"steel")
      kit.box(x,h+.62,z,.09,.09,width,0x646060,"steel")
      kit.box(x,h+.31,z,.05,.05,width,0x555861,"steel")
      continue
    }
    if (id===4) {
      eaves(kit,x,h,z,w,d)
      cladding(kit,px,h/2,pz,width,h,yaw,id,outerFace(id,i,yaw))
      kit.box(x+w/2-.2,h/2,z+d/2-.2,side?.52:.24,h,side?.24:.52,0x6b2517)
    } else if (id===5) {
      kit.box(x,2.72,z,w+.06,2.15,d+.06,0x295060,"glass")
      portico(kit,px,pz,width,yaw,h,i)
      kit.box(x,h,z,w+.4,.3,d+.4,0xc6ab84)
      kit.box(x,h-.2,z,w+.2,.06,d+.2,0xffdaa1,"lit")
      if (i%2) facade(kit,px,pz,width,yaw,1.65,h-.24,id,i)
    } else {
      cladding(kit,px,1.93,pz,width-.04,3.86,yaw,id,outerFace(id,i,yaw))
      kit.box(x,h,z,w+.3,.24,d+.3,id===1?0xb0713e:id===2?0xf2faff:0x25333d)
      if (id!==0) facade(kit,px,pz,width,yaw,4,h-.18,id,i)
      if (id===3) {
        kit.box(px,4,pz,width,.06,.22,i%2 ? 0xff26ad : 0x55eeff,"lit",0,[0,yaw,0])
        if (i%3) neonSign(kit,px+Math.cos(yaw)*width*.35,4.46,pz-Math.sin(yaw)*width*.35,yaw,i+(sign>0?3:0))
      }
    }
    if (!side && i===2) {
      const name = sign>0 ? "01   //   BLUE" : "02   //   RED"
      const depth=id===5 ? .42 : .133
      kit.box(px+Math.sin(yaw)*depth,3.27,pz+Math.cos(yaw)*depth,3.46,1.21,.11,0x222629,"steel")
      signboard(kit,px+Math.sin(yaw)*(depth+.061),3.27,pz+Math.cos(yaw)*(depth+.061),yaw,name,sign>0 ? "#39ccff" : "#ff5a3d")
    }
  }
}

export function buildArena(scene: T.Scene, map: Arena, palette: Palette, quality: number) {
  const kit = new Kit(palette)
  const sky = atmosphere(scene,map,palette,quality)
  const ground=floor(kit,map)
  for(const b of map.solids) {
    if (b.kind === "wall") border(kit,b,map)
    else structure(kit,b,map)
  }
  exterior(kit,map)
  landmarks(kit,map)
  const buildings=kit.finish(scene)
  if (map.index === 3) {
    for (const s of [-1,1]) {
      const lamp = new T.PointLight(s > 0 ? 0xff197c : 0x18beff,72,16)
      lamp.position.set(7*s,3.9,-2*s)
      scene.add(lamp)
    }
  }
  const wet=map.index===3 && quality ? reflections(buildings,ground,quality) : undefined
  return {...sky,wet}
}
