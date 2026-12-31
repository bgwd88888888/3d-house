import * as T from "three"
import { bitmap, half, type Kit, type Surface } from "./kit"

const steel=0x414854, metal=0x828d96, black=0x10141b, dark=0x22282e
const axis:[number,number,number]=[half,0,0]
const center=.115

function dial(k:Kit,x:number,z:number,r:number,accent:number) {
  const side=Math.sign(x)
  k.tube(x,center,z,r,.019,black,"matte",[0,0,half],r,24)
  k.tube(x+side*.01,center,z,r*.79,.005,steel,"steel",[0,0,half],r*.79,24)
  k.tube(x+side*.013,center,z,r*.52,.003,dark,"steel",[0,0,half])
  k.box(x+side*.015,center,z,.001,.003,r*.78,0x080910,"matte",0,[.62,0,0])
  k.box(x+side*.011,center+r*.625,z,.002,r*.23,.002,0xe5dabb,"matte")
  for(let i=0;i<16;i++) {
    const a=i*Math.PI/8
    k.box(x,center+r*Math.cos(a),z+r*Math.sin(a),.015,.002,.002,i===0?accent:steel,"steel",0,[a,0,0])
  }
}

function lens(k:Kit,round:boolean,red:number) {
  const mat=k.palette.material("sight"+round,()=>{
    const map=bitmap(256,256,c=>{
      const tint=c.createLinearGradient(62,0,186,256)
      tint.addColorStop(0,"#54e7ff61")
      tint.addColorStop(.24,"#4484f51a")
      tint.addColorStop(.66,"#2475ae0c")
      tint.addColorStop(1,"#ffbd5937")
      c.fillStyle=tint
      c.fillRect(0,0,256,256)
      const coat=c.createRadialGradient(128,128,32,128,128,161)
      coat.addColorStop(0,"#65cdf900")
      coat.addColorStop(.73,"#a1cbff12")
      coat.addColorStop(1,"#78def683")
      c.fillStyle=coat
      c.fillRect(0,0,256,256)
      c.fillStyle="#b6ebff21"
      c.beginPath()
      c.moveTo(0,83)
      c.quadraticCurveTo(97,11,256,34)
      c.lineTo(256,19)
      c.quadraticCurveTo(104,-3,0,62)
      c.fill()
      const flare=c.createRadialGradient(128,128,3,128,128,21)
      flare.addColorStop(0,"#ff5422ac")
      flare.addColorStop(1,"#fe2c0800")
      c.fillStyle=flare
      c.fillRect(106,106,44,44)
      c.strokeStyle="#fd5625bf"
      c.lineWidth=2.5
      for(let i=0;i<4;i++) {
        const a=i*half
        c.beginPath()
        c.arc(128,128,round?31:28,a+.23,a+half-.23)
        c.stroke()
      }
    })
    return new T.MeshBasicMaterial({map,transparent:true,depthWrite:false})
  })
  k.add(round ? new T.CircleGeometry(.046,32) : new T.PlaneGeometry(.081,.079),[0,center,.012],0xffffff,mat)
  k.oval(0,center,.016,.0037,.0037,.0037,red,"lit")
}

function scope(k:Kit,accent:number,finish:Surface) {
  k.tube(0,center,0,.043,.37,steel,finish,axis,.043,28)
  for(const s of [-1,1]) {
    k.tube(0,center,s*.16,.063,.087,dark,finish,axis,.063,36)
    for(let i=0;i<4;i++) k.tube(0,center,s*(.145+i*.013),.065,.007,i===0?accent:steel,"steel",axis,.065,36)
    k.tube(0,center,s*.205,.056,.005,0x24496a,"glass",axis,.056,36)
    k.tube(0,center,.064*s,.049,.035,black,"steel",axis,.049,28)
    k.box(0,.078,.064*s,.08,.04,.031,metal,"steel",.002)
    for (let i=0;i<24;i++){
      const a=i*Math.PI/12
      k.box(.063*Math.cos(a),center+.063*Math.sin(a),s*.172,.004,.004,.026,black,"matte",0,[0,0,a])
    }
    k.box(-.046,center,s*.064,.018,.016,.033,dark,"steel",.003)
    for (const t of [-1,1]) k.tube(-.056,center,s*.064+t*.009,.004,.003,metal,"steel",[0,0,half],.004,6)
  }
  k.tube(0,center+.059,0,.034,.043,dark,"steel",undefined,.034,28)
  k.tube(0,center+.065,0,.035,.004,black,"matte",undefined,.035,28)
  for(let i=0;i<32;i++) {
    const a=i*Math.PI/16
    k.box(.034*Math.cos(a),center+.056,.034*Math.sin(a),.002,i%4?.005:.011,.0012,i===0?accent:0xd5d8d4,"matte",0,[0,-a,0])
  }
  dial(k,-.055,0,.03,accent)
}

function tubular(k:Kit,color:number,finish:Surface) {
  const tube=new T.CylinderGeometry(.052,.052,.109,40,1,true)
  k.add(tube,[0,center,.002],steel,finish,axis)
  for(const z of [-.051,-.027,.031,.056]) {
    k.add(new T.TorusGeometry(.048,.006,8,40),[0,center,z],z===-.027?color:black,"steel")
    k.add(new T.RingGeometry(.042,.051,40),[0,center,z+.002],0x20242b,"matte")
  }
  k.add(new T.TorusGeometry(.0434,.0014,6,40),[0,center,.057],metal,"steel")
  k.tube(0,.171,.003,.016,.012,dark,"steel")
  k.tube(0,.177,.003,.017,.004,black,"matte")
  for (let i=-2;i<=2;i++) k.box(i*.005,.173,.018,.002,.006,.002,steel,"steel")
  dial(k,-.058,.003,.021,color)
  lens(k,true,0xff361b)
}

function openSight(k:Kit,compact:boolean,color:number,finish:Surface) {
  for (const s of [-1,1]) {
    const w=compact?.007:.012, depth=compact?.032:.066
    k.box(s*.044,.108,.005,w,.082,depth,steel,finish,w*.41)
    k.box(s*.035,.149,.005,w,.03,depth,steel,finish,w*.33,[0,0,s*.73])
    k.box(s*.044,.089,depth/2+.006,w*.91,.012,.003,color,"lacquer",.001)
    k.box(s*.044,.083,.005,w*1.7,.027,depth+.01,dark,"steel",.003)
    k.tube(s*.043,.084,depth/2+.011,.004,.003,metal,"steel",axis,.004,6)
    k.tube(s*.043,.084,depth/2+.013,.002,.002,black,"matte",axis,.002,6)
    k.box(s*.044,.114,depth/2+.006,.002,.017,.001,0x75808b,"steel")
    if (!compact) dial(k,s*.054,-.004,.016,color)
    else k.box(s*.034,.077,.024,.009,.005,.004,0x6dfff9,"lit")
  }
  k.box(0,.158,.005,.058,compact?.007:.011,compact?.029:.066,steel,finish,.003)
  k.box(0,.072,.021,.075,.012,.063,dark,"steel",.003)
  if (!compact) {
    k.box(0,.164,.004,.036,.002,.033,black,"matte")
    for (let i=-2;i<=2;i++) k.box(i*.006,.165,.005,.003,.002,.022,dark,"steel")
    for (const z of [-.007,.01,.027]) k.box(-.05,.136,z,.001,.006,.01,color,"lacquer",0,[-.34,0,0])
    for(let i=-2;i<=2;i++) k.box(0,.072+i*.0027,.053,.04-.004*Math.abs(i),.002,.002,0x696f70,"steel")
  }
  lens(k,false,compact?0xff6034:0xff2311)
}

function ghostRing(k:Kit) {
  k.add(new T.TorusGeometry(.041,.0055,8,32),[0,center,.041],0x151c26,"steel")
  k.box(0,.078,.041,.039,.017,.015,dark,"steel",.002)
  for (const s of [-1,1]) {
    k.box(s*.044,.094,.037,.011,.068,.039,steel,"steel",.004,[0,0,-s*.16])
    k.tube(s*.045,center,.058,.0022,.003,0xa9fc60,"lit",axis)
  }
  k.box(0,.081,-.478,.01,.064,.048,dark,"steel",.003)
  k.tube(0,center,-.478,.0044,.051,0xff381b,"lit",axis)
}

export function optic(k:Kit,index:number,color:number,finish:Surface) {
  const compact=index===2 || index===4
  k.box(0,.056,0,.078,.029,compact?.123:.17,0x20242b,"steel",.007)
  const rear=compact?.062:.086
  k.box(0,.056,rear,.052,.017,.004,black,"matte",.002)
  for(const s of [-1,1]) {
    k.box(s*.015,.056,rear+.002,.016,.008,.003,steel,"steel",.001)
    k.box(s*.015,.056,rear+.004,.007,.001,.001,0xc7d1d9,"matte")
    k.box(s*.038,.051,.001,.008,.022,.093,black,"matte",.003)
    for (const z of [-.03,.03]) {
      k.tube(.043*s,.051,z,.009,.012,steel,"steel",[0,0,half],.009,8)
      k.tube(.05*s,.051,z,.005,.003,black,"matte",[0,0,half],.005,6)
    }
  }
  k.box(.015,.056,rear+.004,.001,.005,.001,0xc7d1d9,"matte")
  k.box(0,.056,rear+.004,.003,.003,.001,index===3?0x88b6ce:color,"lit")
  if (index===3) scope(k,color,finish)
  else if (index===1) tubular(k,color,finish)
  else if (index===4) ghostRing(k)
  else openSight(k,index===2,color,finish)
}
