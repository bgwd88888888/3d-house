import { MeshBasicMaterial } from "three"
import { bitmap, half, type Kit } from "./kit"

export function facade(kit:Kit,x:number,z:number,width:number,yaw:number,bottom:number,top:number,theme:number,variant:number) {
  const gap=top-bottom
  if (gap<.82) return
  const forwardX=Math.sin(yaw), forwardZ=Math.cos(yaw)
  const height=Math.min(gap,width*.53)
  const tiles=[0,2,4,0,6,7]
  const index=tiles[theme]+(theme>3 ? 0 : Math.abs(variant)%2)
  const px=x+forwardX*.07, pz=z+forwardZ*.07
  const lit=theme===3 || theme===5
  kit.panel(px,top-height/2,pz,width-.13,height,yaw,"facades",index,lit)
  kit.box(px,top-height,pz,width+.04,.092,.24,theme===1 ? 0xb18055 : theme===4 ? 0x5a301e : 0x2a303d,"steel",0,[0,yaw,0])
  if (theme===3) {
    kit.box(px,top-.1,pz,width*.92,.031,.21,index ? 0xc763ff : 0x4ac8ef,"lit",0,[0,yaw,0])
    if (gap-height>1.05) kit.panel(px,top-height-.66,pz,1.23,.95,yaw,"props",7)
  }
}

export function sign(kit:Kit,x:number,y:number,z:number,yaw:number,variant:number) {
  const copy=["電玩","深夜食堂","音樂","茶屋","珈琲","百貨"]
  const n=variant%copy.length
  const mat=kit.palette.material("night-"+n,()=>{
    const texture=bitmap(128,512,c=>{
      const hue=["#ff4098","#23edff","#fa625c","#e7a9ff","#ffd157","#45fbda"][n]
      c.fillStyle="#15112c"
      c.fillRect(0,0,128,512)
      c.strokeStyle=c.shadowColor=hue
      c.shadowBlur=17
      c.lineWidth=6
      c.strokeRect(9,9,110,494)
      c.font="900 80px sans-serif"
      c.fillStyle=hue
      c.textAlign="center"
      c.textBaseline="middle"
      const label=copy[n]
      for(let i=0;i<label.length;i++) c.fillText(label[i],64,74+364*(i+.5)/label.length,96)
      c.fillRect(48,44,32,6)
      c.fillRect(48,462,32,6)
    })
    return new MeshBasicMaterial({ map:texture })
  })
  const px=x+Math.sin(yaw)*.44, pz=z+Math.cos(yaw)*.44
  kit.box(px,y,pz,.78,2.76,.21,0x191529,"steel",0,[0,yaw,0])
  for(const s of [-1,1]) {
    kit.box(x+Math.sin(yaw)*.19,y+s*.95,z+Math.cos(yaw)*.19,.1,.09,.54,0x201c29,"steel",0,[0,yaw,0])
  }
  kit.plane(px+Math.sin(yaw)*.11,y,pz+Math.cos(yaw)*.11,.69,2.69,yaw,mat)
}

export function canopy(kit:Kit,x:number,y:number,z:number,width:number,yaw:number) {
  const strips=Math.ceil(width/.53)
  const u=Math.sin(yaw),v=Math.cos(yaw)
  for(let i=0;i<strips;i++) {
    const shift=(i-(strips-1)/2)*width/strips
    const px=x+shift*v,pz=z-shift*u
    const fabric = i%2 ? 0xb03625 : 0xf4db9f
    kit.box(px+.47*u,y,pz+.47*v,width/strips,.034,1.02,fabric,"cloth",0,[.29,yaw,0])
    kit.box(px+.94*u,y-.23,pz+.94*v,width/strips,.18,.049,fabric,"cloth",0,[0,yaw,0])
  }
  kit.tube(x+.92*u,y-.14,z+.92*v,.046,width+.18,0x51332a,"steel",[0,yaw,half])
}
