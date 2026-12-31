import * as T from "three"
import { half, type Kit, type Surface } from "./kit"

const black=0x11151b, graphite=0x303946, nickel=0x939da5

// The local longitudinal axis runs from muzzle (-z) to shoulder (+z).
// A beveled side profile gives the machined parts a continuous edge highlight.
export function profile(k:Kit,outline:[number,number][],width:number,color:number,finish:Surface,edge=.0016,x=0) {
  const shape=new T.Shape(outline.map(([z,y])=>new T.Vector2(-z,y)))
  const panel=new T.ExtrudeGeometry(shape,{
    depth:width-2*edge,bevelEnabled:edge>0,bevelSegments:1,bevelThickness:edge,bevelSize:edge
  })
  k.add(panel,[x-width/2+edge,0,0],color,finish,[0,half,0])
}

function fastener(k:Kit,x:number,y:number,z:number,size:number) {
  const axis:[number,number,number]=[0,0,half]
  k.tube(x,y,z,size,.004,nickel,"steel",axis,size,12)
  k.tube(x+Math.sign(x)*.002,y,z,size*.56,.001,black,"matte",axis,size*.56,6)
}

export function stock(k:Kit,index:number,surface:Surface,accent:number) {
  const compact=index===2, precision=index===3
  const end=compact?.264:.333
  const toe=compact?-.097:-.133
  const tone=index===1 ? 0x59121b : 0x414b59
  k.tube(0,-.005,.191,.029,.17,black,"steel",[half,0,0])
  for(const z of [.115,.132,.176]) k.tube(0,-.005,z,.035,.009,graphite,"steel",[half,0,0])
  profile(k,[[.16,.016],[.19,.031],[end-.011,.031],[end-.018,-.061],[.201,-.033],[.16,-.023]],.075,tone,surface,.005)
  profile(k,[[.162,-.035],[.187,-.042],[end-.013,toe+.021],[end-.014,toe],[end-.038,toe+.005],[.165,-.059]],.049,graphite,"matte")
  profile(k,[[end-.036,.027],[end-.011,.034],[end+.006,toe],[end-.031,toe]],.078,tone,surface,.004)
  profile(k,[[end-.008,.028],[end+.009,.028],[end+.026,toe],[end+.008,toe]],.085,black,"matte",.004)
  for(let i=1;i<9;i++)
    k.box(0,.027+(toe-.027)*i/9,end+.011+.017*i/9,.077,.007,.007,graphite)
  if (precision) {
    k.box(0,.042,.243,.074,.027,.151,black,"matte",.009)
    k.box(0,.051,.248,.086,.021,.165,graphite,"matte",.009)
  }
  for (const s of [-1,1]) {
    k.box(.038*s,-.007,end-.077,.004,.012,.082,black,"matte",.002)
    k.box(.04*s,-.007,end-.077,.001,.003,.064,accent,"lacquer")
    k.box(.039*s,-.007,end-.098,.005,.014,.009,nickel,"steel")
    for (let i=0;i<3;i++) k.box(.039*s,.012,end-.07+i*.009,.002,.014,.004,black,"matte",0,[.35,0,0])
    fastener(k,.04*s,toe+.031,end-.014,.007)
  }
}

export function receiver(k:Kit,index:number,shell:number,finish:Surface,accent:number) {
  profile(k,[[-.155,.028],[-.133,.039],[.079,.039],[.11,.022],[.11,-.017],[.081,-.036],[-.151,-.036]],.076,shell,finish,.004)
  profile(k,[[-.152,-.031],[.084,-.031],[.053,-.066],[.015,-.066],[.001,-.048],[-.051,-.048],[-.07,-.078],[-.145,-.083]],.068,graphite,"steel",.003)
  profile(k,[[-.152,-.042],[-.069,-.042],[-.064,-.079],[-.152,-.086]],.077,shell,finish,.003)
  k.box(0,-.083,-.11,.081,.012,.102,black,"matte",.003,[.076,0,0])
  k.box(0,.025,-.011,.078,.007,.193,graphite,"steel",.002)
  k.box(0,.011,.096,.079,.041,.018,black,"matte",.004)
  k.box(0,.032,.1,.101,.014,.023,black,"steel",.004)
  k.box(0,.032,.112,.039,.009,.003,graphite,"steel",.001)
  for (const s of [-1,1]) {
    for(let n=0;n<6;n++) k.box(s*(.025+n*.004),.033,.112,.002,.01,.003,0x53606b,"steel")
    k.box(.046*s,.031,.097,.017,.011,.023,graphite,"steel",.002)
    k.tube(.046*s,.037,.096,.003,.002,nickel,"steel")
  }
  k.box(0,.032,.114,.018,.003,.002,accent,"matte")
  for (const s of [-1,1]) {
    for(const z of [-.124,.062]) fastener(k,s*.039,-.011,z,.0064)
    for(const z of [-.136,-.119,-.102]) k.box(.039*s,-.06,z,.003,.022,.006,graphite,"steel",0,[.26,0,0])
    k.box(.04*s,.023,.091,.004,.007,.02,accent,"lacquer")
    k.tube(.035*s,-.046,.038,.012,.005,black,"matte",[0,0,half])
    k.box(.04*s,-.05,.021,.006,.012,.041,graphite,"steel",.002,[.23,0,0])
    k.box(.043*s,-.048,.032,.001,.004,.014,accent,"lacquer",0,[.23,0,0])
    fastener(k,.044*s,-.046,.038,.005)
  }
  // A recessed carrier can travel behind the fixed rear edge of the port.
  k.box(.039,.002,-.024,.005,.034,.127,black,"matte",.002)
  k.box(.044,-.016,-.024,.014,.008,.126,graphite,"steel",.002)
  if(index<3) k.box(-.039,.004,-.103,.006,.014,.079,black,"matte",.002)
}

export function carrier(k:Kit,index:number) {
  k.box(.042,.003,-.046,.003,.024,.071,0x838d91,"steel",.001)
  k.box(.044,.002,-.072,.003,.021,.009,graphite,"steel")
  k.box(.045,.002,-.028,.003,.01,.018,0x202632,"steel")
  k.tube(-.047,.004,-.134,.005,.015,nickel,"steel",[0,0,half])
  k.box(-.057,.004,-.129,.014,.016,index===2?.027:.032,black,"steel",.004)
  for (let j=-1;j<=1;j++) k.box(-.064,.004,-.129+j*.006,.002,.012,.002,0x555d60,"steel")
}
