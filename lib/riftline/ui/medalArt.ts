import type { KillMedal } from "./killMedal"

type Context=CanvasRenderingContext2D
// The transparent atlas has uneven gutters. Keep each crop inside its own silhouette.
export const crests={
  skull:   [24,25,396,360,"#42eaff"],
  scope:   [430,4,394,384,"#ff4136"],
  blades:  [848,12,398,375,"#32ff99"],
  frag:    [20,410,404,355,"#ffad1e"],
  wolf:    [430,402,395,365,"#3a94ff"],
  eagle:   [837,400,416,365,"#ffc448"],
  oni:     [6,769,416,448,"#ce63ff"],
  phoenix: [422,769,414,448,"#ff5625"],
  dragon:  [837,769,417,448,"#ffb319"]
} as const

function polish(c:Context,y:number,end:number,...colors:string[]) {
  const ink=c.createLinearGradient(0,y,0,end)
  colors.forEach((color,i)=>ink.addColorStop(i/(colors.length-1),color))
  return ink
}

function facet(c:Context,fill:string|CanvasGradient,...points:number[]) {
  c.fillStyle=fill
  c.beginPath()
  c.moveTo(points[0],points[1])
  for (let i=2;i<points.length;i+=2) c.lineTo(points[i],points[i+1])
  c.closePath()
  c.fill()
}

export function wings(c:Context,streak:number,color:string,age:number) {
  const gold=streak===3 || streak>=5
  const rim=gold ? "#fff3b1" : "#e5faff"
  const alloy=gold ? "#fca626" : "#a3bcd5"
  const shade=gold ? "#693000" : "#253349"
  const steel=polish(c,-14,17,rim,alloy,shade,"#0a101d",alloy)
  const open=1-Math.pow(Math.max(0,1-age/.24),3)
  const span=1+Math.min(streak-1,5)*.072
  for (const sign of [-1,1]) {
    c.save()
    c.scale(sign*span,1)
    c.translate(-39*(1-open),0)
    c.rotate(.38*(1-open))
    for (let i=0;i<(streak>=4?3:2);i++) {
      c.save()
      c.translate(0,17-i*15)
      c.rotate(-i*.12)
      const tip=80+i*18
      facet(c,"#050910",17,-6,tip+7,-19,tip-12,5,24,22)
      facet(c,steel,18,-5,tip+4,-17,tip-14,3,24,19)
      facet(c,rim,19,-5,tip+4,-17,tip-10,-12,19,-2)
      facet(c,shade,28,1,tip-8,-10,tip-16,0,24,13)
      facet(c,color,30,1,tip-9,-9,tip-20,-3,28,7)
      facet(c,"#fff9",30,1,tip-10,-9,30,3)
      c.restore()
    }
    c.restore()
  }
}

export function ribbon(c:Context,award:KillMedal,color:string,size:number) {
  const dim="#030815", light="#f2fbff"
  const metal=polish(c,23,58,light,"#516177",dim,color,dim,light)
  facet(c,dim,-99,23,99,23,72,58,0,61,-72,58)
  facet(c,metal,-97,24,97,24,71,57,0,60,-71,57)
  facet(c,polish(c,26,55,"#34445b","#0c1524",dim,"#15243b"),-91,26,91,26,69,55,0,58,-69,55)
  for (const side of [-1,1]) {
    c.save()
    c.scale(side,1)
    for (let i=0;i<3;i++) {
      const x=91-i*9
      facet(c,i===0 ? light : color,x,27,x-6,27,x-24,52,x-19,52)
    }
    c.restore()
  }
  c.textAlign="center"
  c.textBaseline="middle"
  c.save()
  c.translate(0,41)
  c.transform(1,0,-.16,1,0,0)
  c.font='900 26px Arial, "PingFang SC", sans-serif'
  c.fillStyle=dim
  c.fillText(award.title,0,2.5,101)
  c.fillStyle=polish(c,-10,13,light,"#ffffff",color)
  c.fillText(award.title,0,0,101)
  c.restore()
  const fade=c.createLinearGradient(-116,0,116,0)
  fade.addColorStop(0,"#00091600")
  fade.addColorStop(.3,"#000916ce")
  fade.addColorStop(.7,"#000916ce")
  fade.addColorStop(1,"#00091600")
  c.fillStyle=fade
  c.fillRect(-116,59,232,size+7)
  c.font='700 '+size+'px Arial, "PingFang SC", sans-serif'
  c.fillStyle=light
  c.shadowColor=dim
  c.shadowBlur=3
  c.fillText(award.caption,0,63+size/2,190)
}
