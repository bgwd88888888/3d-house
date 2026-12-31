import { asset } from "../assets"
import type { medalLayout } from "./hudLayout"
import { medalDuration, type KillMedal } from "./killMedal"
import { crests, ribbon, wings } from "./medalArt"

type Context=CanvasRenderingContext2D

function sparks(c:Context,age:number,color:string,streak:number) {
  if (age>=.46) return
  c.save()
  c.globalAlpha*=1-(age/.46)**2
  c.globalCompositeOperation="lighter"
  for (let i=0;i<12+Math.min(6,streak)*3;i++) {
    const vx=(i%2?-1:1)*(230+(i*83)%385), vy=(i*137)%300-258
    const x=Math.sign(vx)*58+vx*age, y=-20+vy*age+age*age*380
    c.lineWidth=i%3===0 ? 2.1 : 1.2
    c.strokeStyle=i%4===0 ? "#fff6ce" : color
    c.beginPath()
    c.moveTo(x,y)
    c.lineTo(x-vx*.036,y-(vy+760*age)*.036)
    c.stroke()
  }
  c.restore()
}

function glint(c:Context,x:number,y:number,color:string,strength:number) {
  if (strength<=0) return
  c.save()
  c.translate(x,y)
  c.scale(strength,strength)
  c.globalCompositeOperation="lighter"
  const halo=c.createRadialGradient(0,0,0,0,0,22)
  halo.addColorStop(0,"white")
  halo.addColorStop(.24,color+"bb")
  halo.addColorStop(1,color+"00")
  c.fillStyle=halo
  c.fillRect(-22,-22,44,44)
  c.scale(2.5,.12)
  c.fillRect(-22,-22,44,44)
  c.restore()
}

export function medalOverlay(c:Context) {
  const sheet=new Image()
  sheet.src=asset("medals.webp")
  return function draw(award:KillMedal,age:number,x:number,layout:ReturnType<typeof medalLayout>) {
    const [sx,sy,sw,sh,color]=crests[award.icon]
    const opacity=Math.min(1,(medalDuration-age)*4)
    const punch=1+.14*Math.exp(-age*12)*Math.cos(age*25)
    const height=(award.streak<2?102:award.streak<4?110:120)*punch
    const width=height*sw/sh
    c.save()
    c.translate(x,layout.y)
    c.scale(layout.scale,layout.scale)
    c.globalAlpha=opacity
    const glow=c.createRadialGradient(0,0,15,0,0,97)
    glow.addColorStop(0,"#010710ee")
    glow.addColorStop(.52,color+"77")
    glow.addColorStop(1,color+"00")
    c.fillStyle=glow
    c.fillRect(-97,-97,194,194)
    sparks(c,age,color,award.streak)
    wings(c,award.streak,color,age)
    if (sheet.naturalWidth) {
      c.save()
      c.imageSmoothingQuality="high"
      c.drawImage(sheet,sx,sy,sw,sh,-width/2,-15-height/2,width,height)
      c.restore()
    }
    glint(c,0,-12,color,1.9-age*10)
    glint(c,-29,-49,color,1-Math.abs(age-.32)*6)
    glint(c,40,-8,color,.78-Math.abs(age-.54)*5)
    if (award.streak>=4) {
      const sweep=1-Math.abs(age-.24)*7
      for (const side of [-1,1]) glint(c,side*(66+age*260),-37-age*65,color,sweep)
    }
    ribbon(c,award,color,layout.captionSize)
    c.restore()
  }
}
