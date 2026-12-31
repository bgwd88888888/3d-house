import type { Fighter } from "../battle/types"
import { knifeArc, knifeColor } from "./knife"
import { spread } from "../battle/weapons"

export const crosshair = ["#62ffbb","#f5fafc","#ff8838"]
function scope(c:CanvasRenderingContext2D,x:number,y:number,r:number) {
  const lens=c.createRadialGradient(0,0,r*.43,0,0,r)
  lens.addColorStop(0,"#194f6300")
  lens.addColorStop(.8,"#112d4070")
  lens.addColorStop(.94,"#102937c2")
  lens.addColorStop(1,"#020409")
  c.fillStyle=lens
  c.fillRect(-x,-y,x*2,y*2)
  c.lineWidth=3
  c.strokeStyle="#48515c"
  c.beginPath()
  c.arc(0,0,r,0,Math.PI*2)
  c.stroke()
  c.fillStyle="#091018"
  for (let j=0;j<4;j++) {
    c.fillRect(5,-.64,r*.7,1.28)
    c.fillRect(r*.64,-2.6,r*.36,5.2)
    for (let i=1;i<=8;i++) {
      const len=i%2===0 ? 5 : 2.6
      c.fillRect(r*i/14,-len,1.3,len*2)
    }
    c.rotate(Math.PI/2)
  }
  for (let j=1;j<=4;j++) {
    const n=j*4
    c.fillRect(-n,r*j/7,n*2,1)
  }
  c.font="bold "+Math.max(10,r*.036)+"px monospace"
  c.textAlign="center"
  c.fillStyle="#e9f6ffb8"
  c.fillText("LR-90   /   4.8×",0,r*.81)
  c.shadowColor="#ff3810"
  c.shadowBlur=5
  c.fillStyle="#ff4019"
  c.beginPath()
  c.arc(0,0,1.95,0,Math.PI*2)
  c.fill()
}

function sightRing(c:CanvasRenderingContext2D,radius:number,color:string) {
  c.beginPath()
  c.arc(0,0,radius,0,2*Math.PI)
  c.strokeStyle="#02101dd9"
  c.lineWidth=3.6
  c.stroke()
  c.strokeStyle=color
  c.lineWidth=1.8
  c.stroke()
}

export function reticle(c: CanvasRenderingContext2D, p:Fighter, x:number, y:number, color:number, mark:number, kill:boolean, headshot:boolean, focus="") {
  c.save()
  c.translate(x,y)
  let radius=0
  if (p.slot===2) {
    radius=focus?6:9
    sightRing(c,radius,knifeColor(focus,p.guard))
    knifeArc(c,p)
  } else if (p.gun===3 && p.aim) {
    const r = Math.min(x,y)*.95
    scope(c,x,y,r)
  } else if (!p.aim) {
    radius=Math.min(22,5+spread(p,1)*y*.82)
    sightRing(c,radius,crosshair[color])
  }
  if (mark>0) {
    const gap=Math.max(6,radius+3)+mark*15
    c.rotate(Math.PI/4)
    c.globalAlpha = Math.min(1,mark*14)
    c.fillStyle = headshot ? "#ffcf67" : kill ? "#ff5d32" : "white"
    c.shadowColor = "black"
    c.shadowBlur = 3
    for(let i=0;i<4;i++) {
      c.rotate(Math.PI/2)
      c.fillRect(-1.3,gap,2.6,kill ? 13 : 8)
      if (headshot) c.fillRect(-2,gap+1+(kill?15:10),4,2)
    }
  }
  c.restore()
}

export function damageArc(c:CanvasRenderingContext2D,x:number,y:number,angle:number,strength:number) {
  const r=Math.min(y*.46,123)
  c.save()
  c.translate(x,y)
  c.rotate(angle)
  c.globalAlpha=strength
  const ring=c.createLinearGradient(0,-r-6,0,-r+15)
  ring.addColorStop(0,"#fff1c6")
  ring.addColorStop(.28,"#ff4117")
  ring.addColorStop(1,"#c80f0700")
  c.fillStyle=ring
  c.beginPath()
  c.arc(0,0,r,-2.06,-1.08)
  c.quadraticCurveTo(0,-r+8,-r*.47,-r*.88)
  c.fill()
  c.beginPath()
  c.moveTo(-6,-r-4)
  c.lineTo(0,-r-11)
  c.lineTo(6,-r-4)
  c.fillStyle="#ff6e3e"
  c.fill()
  c.restore()
}
