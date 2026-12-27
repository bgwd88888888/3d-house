import type { Fighter } from "../battle/types"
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

export function reticle(c: CanvasRenderingContext2D, p:Fighter, x:number, y:number, color:number, mark:number, kill:boolean) {
  c.save()
  c.translate(x,y)
  if (p.gun===3 && p.aim) {
    const r = Math.min(x,y)*.95
    scope(c,x,y,r)
  } else if(!p.aim) {
    c.shadowBlur = 2
    c.shadowColor = "#06161e"
    c.fillStyle = crosshair[color]
    const gap = Math.min(35,3+spread(p,1)*y*.82)
    for(let j=0;j<4;j++) {
      c.rotate(Math.PI/2)
      c.fillRect(-1,gap,2,7)
    }
    c.fillRect(-1,-1,2,2)
  }
  if (mark>0) {
    c.rotate(Math.PI/4)
    c.fillStyle = kill ? "#ff5d32" : "white"
    c.shadowColor = "black"
    c.shadowBlur = 3
    for(let i=0;i<4;i++) {
      c.rotate(Math.PI/2)
      c.fillRect(-1.4,5+mark*12,2.8,kill ? 14 : 9)
    }
  }
  c.restore()
}
