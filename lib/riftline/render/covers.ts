import type { Solid } from "../battle/maps"
import { wallTools } from "./details"
import { half, type Kit } from "./kit"

export function crateFace(k:Kit,b:Solid,x:number,z:number,width:number,yaw:number,vending:boolean) {
  const {style,h}=b
  const {box,point}=wallTools(k,x,z,yaw)
  const wood=style===0, side=width/2
  const metal=0x48494a
  if (vending && Math.abs(yaw)===half) {
    box(0,h/2,.017,width-.07,h,.032,0x18405e)
    for(let i=0;i<6;i++)box(0,.112+i*.074,.042,width*.67,.036,.011,0x19222e)
    for(let i=-2;i<=2;i++)box(i*.13,h*.6,.039,.061,.59-Math.abs(i)*.13,.016,0x30d9ff,"lit")
    box(0,h-.045,.032,width-.125,.034,.07,0x49d2ff,"lit")
    return
  }
  k.panel(x,h/2,z,width,h,yaw,"props",vending ? 8 : style,vending)
  if(vending) {
    box(0,h-.078,.053,width-.02,.145,.145,0x0f3243)
    box(0,h-.16,.109,width-.06,.043,.041,0xd7ffff,"lit")
    box(0,.185,.03,width*.7,.269,.083,0x18242b)
    box(0,.192,.077,width*.592,.132,.03,0x081521)
    return
  }
  if(wood){
    const diagonal=Math.hypot(width-.244,h-.24)
    k.box(...point(0,h/2,.033),diagonal,.114,.064,0x93623a,"matte",0,[0,yaw,Math.atan2(h-.24,width-.244)])
  }
  for(const s of [-1,1]){
    box(s*(side-.057),h/2,.013,.093,h,.046,wood ? 0x815732:metal,"matte")
    box(0,h*.5+s*(h*.5-.074),.022,width-.034,.122,.065,wood?0x9a6d48:metal,"matte")
    if(!wood) {
      box(s*.27*width,h*.5,.023,.029,h,.043,0x282a28)
      box(s*.27*width,h*.8,.053,.141,.24,.053,metal)
      box(s*.27*width,h*.799,.095,.11,.124,.03,0x9a9a88)
      box(s*.27*width,h*.775,.113,.063,.023,.03,metal)
    }
    for(const j of [-1,1]) {
      const px=s*(side-.106),y=h*.5+j*(h*.5-.074)
      box(px,y,.064,.22,.132,.031,wood?0x54433a:0x808486)
      k.tube(...point(px,y,.087),.033,.026,0xbbbdbe,"steel",[half,yaw,0],.033,6)
    }
  }
}
