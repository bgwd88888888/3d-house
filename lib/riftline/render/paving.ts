import * as T from "three"
import { markings } from "./markings"
import type { Arena } from "../battle/maps"
import { bitmap, half, Kit, seeded } from "./kit"

export function floor(kit: Kit, map: Arena) {
  const { w, d, zone, index } = map
  const yard = zone.theme === "garden" || zone.theme === "sand"
  const night = zone.theme === "neon"
  const snow = zone.theme === "snow"
  const surface = (kit.palette.surface(yard ? "paving" : "concrete", true) as T.MeshStandardMaterial).clone()
  const color = [0xb6b8b9,0xffd199,0xf5fcff,0x686b89,0xb2afac,0xf5ece0][index]
  surface.roughness = night ? .28 : .74
  if (snow) {
    surface.emissive.setHex(0x899cb2)
    surface.normalScale.set(.43,.43)
    surface.roughness=.95
  }
  const g = kit.box(0,-.11,0,w+2,.22,d+2,color,surface)
  kit.tile(g,w+2,.22,d+2,yard ? 3.7 : 5.4)
  const random = seeded(131)
  const layer = bitmap(1536,2048,c => {
    c.scale(1536/w,2048/d)
    c.translate(w/2,d/2)
    if (index === 0 || night || snow) {
      c.fillStyle = snow ? "#d77129a8" : "#f9c763cb"
      for (const s of [-1,1]) {
        c.fillRect(3.9*s,-d/2,.13,d)
        c.fillRect(4.15*s,-d/2,.045,d)
        c.fillRect((w/2-1)*s,-d/2,.1,d)
        for (let z = -d/2; z < d/2; z+=1.3) c.fillRect((w/2-1.5)*s,z,.28,.65)
      }
      c.fillStyle = "#f0eee3af"
      for (let z = -d/2+6.5; z<d/2-8; z+=3.2) c.fillRect(-.06,z,.12,1.7)
      c.save()
      for (let i=0; i<2; i++) {
        c.rotate(Math.PI)
        c.font = "900 1.65px sans-serif"
        c.textAlign="center"
        c.fillText(night ? "止まれ" : snow ? "BASE" : "SLOW", 0, d/2-5.45)
        for(let n=0; n<8; n++) c.fillRect(-3.45+n*.92, d/2-8.6, .46, 1.4)
        c.fillStyle = "#13151833"
        for (const s of [-1,1]) {
          c.save()
          c.translate(s*1.1,d/2-8)
          c.rotate(.12)
          c.fillRect(0,-10,.21,12)
          c.restore()
        }
        c.fillStyle = "#f0eee3af"
      }
      c.restore()
    }
    if (index === 5) {
      c.fillStyle = "#34272548"
      for (let j=-22; j<=22; j+=2) c.fillRect(j,-27,.017,54)
      for (let j=-26; j<=26; j+=2) c.fillRect(-23,j,46,.017)
    }
    markings(c,map)
    for (let i=0; i<1100; i++) {
      const x = (random()-.5)*w, z = (random()-.5)*d
      c.fillStyle = index === 4 ? (random()>.5 ? "#d84917de" : "#8e2710cf") : "#372e2235"
      c.beginPath()
      c.ellipse(x,z,.02+random()*.06,.01+random()*.02,random()*Math.PI,0,7)
      c.fill()
    }
    for (const b of map.solids) {
      if (b.kind === "step") continue
      if (night && b.kind === "block") {
        const light = c.createRadialGradient(b.x,b.z,0,b.x,b.z,7)
        light.addColorStop(.1,b.x > 0 ? "#ef2d92ce" : "#0085fcb0")
        light.addColorStop(1,"#31388c00")
        c.fillStyle = light
        c.fillRect(b.x-7,b.z-7,14,14)
      }
      for (const [blur,pad,alpha] of [[25,.22,.39],[8,.05,.44]]) {
        c.shadowBlur = blur
        c.shadowColor = "rgba(10,14,25,"+alpha+")"
        c.fillStyle = "#0a0c12cf"
        c.shadowOffsetX = 4096
        c.fillRect(b.x-b.w/2-pad-4096*w/1536,b.z-b.d/2-pad,b.w+pad*2,b.d+pad*2)
        c.shadowOffsetX = 0
      }
      c.shadowBlur = 0
    }
  })
  const marks = new T.MeshBasicMaterial({ map: layer, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -2 })
  kit.add(new T.PlaneGeometry(w,d),[0,.003,0],0xffffff,marks,[-half,0,0])
  return surface
}
