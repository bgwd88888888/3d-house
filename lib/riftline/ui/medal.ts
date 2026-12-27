import { asset } from "../assets"
import { node } from "./dom"

export function medalOverlay(canvas:HTMLCanvasElement) {
  const award = node("medal")
  award.style.backgroundImage = 'url("'+asset("medals.webp")+'")'
  const c = canvas.getContext("2d")!
  return function update(age:number, streak:number, head:boolean, size:number) {
    award.hidden = age>=1.6
    if (award.hidden) return
    const column = streak>=3 || (head && streak<2) ? 100 : 0
    const row = streak>=2 ? 88 : 0
    const opacity = Math.min(1,(1.6-age)*4)
    const scale = 1 + Math.exp(-age*12)*.34
    award.style.width = size+"px"
    award.style.backgroundPosition = column+"% "+row+"%"
    award.style.opacity = String(opacity)
    award.style.transform = "translate(-50%,-50%) scale("+scale+")"
    c.save()
    c.translate(innerWidth/2,innerHeight*.73)
    c.scale(size*scale,size*scale)
    c.globalAlpha = opacity
    const shade = c.createRadialGradient(0,0,0,0,0,.61)
    shade.addColorStop(0,"#000e1af8")
    shade.addColorStop(1,"#00162800")
    c.fillStyle=shade
    c.fillRect(-.64,-.64,1.28,1.28)
    c.restore()
  }
}
