import { Color } from "three"
import { shell } from "./armorShape"
import { fabric, garment, type Panel } from "./garment"
import type { Kit, Vec } from "./kit"
import type { Operator } from "./operators"
import { drape, textile } from "./textile"

const sides=[-1,1], dark=0x171b21, iron=0x727778
const tint=(color:number,level:number)=>new Color(color).multiplyScalar(level).getHex()

// Follow the two moving thighs below the waistband. The centre seam recedes
// between them instead of forming a separate convex cap over the trousers.
function trouserTop(k:Kit,look:Operator) {
  const shade:number[]=[]
  const cut=[[-130,62,36,17],[-109,116,66,23],[-94,147,87,25],[-75,169,104,24],
    [-58,178,114,18],[-41,176,114,10],[-24,169,113,3],[-12,166,111,0],[28,145,99,0]]
  const rows=cut.map(([y,w,d,dart])=>Array.from({length:24},(_,j):Vec=>{
    const a=j*Math.PI/12
    const x=w*Math.sin(a)*(look.female?.955:1)
    const tuck=Math.exp(-((x/43)**2))
    const radius=d+dart*(.12-1.37*tuck)
    shade.push(.98-.07*tuck+.08*Math.sin(a*4+y*.13))
    return [x,y+Math.sin(a*3+y*.1)*3,8+Math.cos(a)*radius]
  }))
  const cloth=fabric(k,rows,look.pants,textile(k,look.camo),shade)
  const pos=cloth.getAttribute("position"), normal=cloth.getAttribute("normal")
  // Smooth the shading where the cloth turns inward under the hip joints.
  for(let i=0;i<normal.count;i++) {
    const blend=Math.max(0,1-Math.abs(pos.getX(i))/.126)
    normal.setY(i,normal.getY(i)*(1-.88*blend))
  }
  cloth.normalizeNormals()
  drape(cloth,1,.183,-.43,.048)
  const seam=tint(look.pants,.54)
  const fly:Vec[]=[[.012,-.011,-.106],[.012,-.032,-.102],[.011,-.055,-.09],[0,-.073,-.071]]
  for(let i=1;i<fly.length;i++) k.beam(fly[i-1],fly[i],.0025,seam,"cloth")
  for(const s of sides) {
    const x=.078*s
    const edge:Vec=[x+s*.034,-.039,.099]
    const inner:Vec=[x-s*.034,-.051,.122]
    k.beam(inner,edge,.004,seam,"cloth")
    k.beam([inner[0],inner[1]+.006,inner[2]],[edge[0],edge[1]+.006,edge[2]],.003,look.pants,"cloth")
  }
}

function waist(k:Kit,look:Operator) {
  const w=look.female?.147:.161
  trouserTop(k,look)
  shell(k,[0,0,0],[
    [-.016,w+.011,.11,.005],[-.01,w+.014,.117,.005],[.038,w+.004,.115,.004],[.044,w,.107,.004]
  ],dark,"cloth",16,.91)
  shell(k,[0,0,-.115],[
    [-.006,.036,.005],[0,.042,.008],[.031,.042,.008],[.037,.036,.005]
  ],iron,"cloth",8,.58)
  k.box(0,.015,-.123,.058,.025,.006,dark,"cloth")
  for(const s of sides) {
    for(const end of sides) {
      k.box(s*w*.56,.014,end*.1+.005,.019,.06,.011,look.webbing,"cloth",0,[0,s*end*.41,0])
    }
    if(s<0 && look.female) continue
    const x=s*(w+.01)
    shell(k,[x,0,.015],[
      [-.066,.019,.029],[-.057,.031,.047],[.019,.032,.049],[.045,.026,.039]
    ],look.webbing,"cloth",8,.65)
    shell(k,[x,0,.015],[[.004,.034,.05],[.027,.035,.051],[.046,.028,.041]],tint(look.webbing,.64),"cloth",8,.65)
    k.box(x+s*.033,.001,.015,.006,.042,.018,dark,"cloth")
  }
}

function neck(k:Kit,look:Operator) {
  // The head stays upright as the shoulders lean. Taper the upper attachment
  // behind the jaw, with a soft occlusion gradient underneath the chin.
  const r=look.female?.039:.046, d=look.female?.042:.046
  const skin=shell(k,[0,0,.002],[
    [.476,r+.031,d+.017,.005],[.507,r+.016,d+.012,.004],
    [.528,r+.005,d+.004,.002],[.548,r,d],[.566,r-.001,d,-.001],
    [.585,r-.002,d-.001,-.002],[.603,r-.006,d-.004,-.003],[.655,.019,.021,-.005]
  ],look.skin,"matte",16)
  const positions=skin.getAttribute("position"), colors=skin.getAttribute("color")
  for(let i=0;i<colors.count;i++) {
    const y=positions.getY(i)
    const front=Math.max(0,-positions.getZ(i)/d)
    const shadow=Math.min(1,Math.max(0,(y-.516)/.071))
    const factor=.89-(.21+.31*front)*shadow
    colors.setXYZ(i,colors.getX(i)*factor,colors.getY(i)*factor,colors.getZ(i)*factor)
  }
}

function collar(k:Kit,look:Operator,panel:Panel) {
  if(look.id===5) {
    shell(k,[0,0,-.017],[
      [.43,.09,.104,-.014],[.469,.136,.121,-.012],[.483,.127,.097],
      [.502,.116,.102,-.005],[.518,.105,.086],[.536,.109,.095],[.542,.083,.069]
    ],look.webbing,"cloth",14)
    return
  }
  if (look.id===4 || look.id===3 || look.id===0) {
    const v=look.id===3, y=v?401:look.id===4?432:458
    const opening:[number,number,number][]=[[y,0,6],[y+7,0,v?13:35],[(y+491)/2,0,v?37:57],
      [482,0,66],[491,0,69],[498,0,68]]
    panel(-1,opening.map(([y,x,w])=>[y-4,x,w+7]),tint(look.shirt,.45),3,12)
    panel(-1,opening,tint(look.skin,.87),6,12)
    shell(k,[0,0,-.006],[[.486,.07,.06],[.495,.071,.072],[.502,.065,.065],[.513,.055,.053],[.531,.043,.044]],tint(look.skin,.83),"matte",18)
    return
  }
  const top=look.id===1?.527:.516
  const collar=shell(k,[0,0,-.006],[
    [.464,.098,.064],[.477,.12,.08],[.489,.106,.076],[top-.014,.089,.074],[top-.007,.081,.072],[top,.068,.064]
  ],tint(look.shirt,.6),"cloth",14)
  const pos=collar.getAttribute("position")
  for(let i=0;i<pos.count;i++) pos.setY(i,pos.getY(i)+pos.getZ(i)*.081)
  collar.computeVertexNormals()
}

function identification(panel:Panel,face:number,look:Operator,height:number,offset:number) {
  const w=face===1?84:62
  panel(face,[[height-24,0,w-5],[height-20,0,w],[height+20,0,w],[height+24,0,w-5]],dark,offset,8,offset)
  panel(face,[[height-18,0,w-6],[height+18,0,w-6]],look.accent,offset+2,8)
  for(const s of sides) panel(face,[[height-8,s*22,5],[height+7,s*4,5]],0xdfdfcd,offset+4,2)
  for(const s of sides) panel(face,[[height-12,s*(w-16),3],[height+12,s*(w-16),3]],dark,offset+4,2)
}

function pockets(panel:Panel,look:Operator,height:number) {
  for(let i=-1;i<=1;i++) {
    if(i===1 && look.id===3) continue
    const x=i*72
    panel(-1,[[height-57,x,25],[height-48,x,34,12],[height+29,x,34,14],[height+49,x,30]],look.webbing,20,6,35)
    panel(-1,[[height+2,x,28],[height+10,x,34],[height+41,x,34],[height+52,x,29,-17]],tint(look.webbing,1.28),37)
    panel(-1,[[height-21,x,8],[height+18,x,8]],dark,39,2)
    panel(-1,[[height-14,x,5],[height-5,x,5]],iron,41,2)
  }
}

function radio(k:Kit,look:Operator) {
  const x=look.female?-.098:-.128
  const y=look.id===0?.256:.141
  const z=look.id===0?.092:.077
  shell(k,[x,y,z],[[-.074,.023,.017],[-.065,.036,.029],[.063,.036,.029],[.072,.031,.024]],dark,"cloth",8,.64)
  shell(k,[x,y,z],[[-.076,.028,.024],[-.064,.04,.034],[.014,.039,.033],[.022,.036,.031]],look.webbing,"cloth",8,.62)
  k.box(x,y+.032,z+.029,.051,.039,.005,0x34393a,"cloth")
  for(let i=0;i<3;i++) k.box(x,y+.027+i*.008,z+.033,.042,.004,.004,dark,"cloth")
  k.tube(x+.016,y+.083,z,.009,.026,dark,"cloth",undefined,.009,8)
  k.beam([x-.016,y+.07,z],[x-.025,y+.205,z-.008],.005,dark,"cloth",.0035)
}

function seams(panel:Panel,look:Operator,face:number) {
  const shade=tint(look.shirt,.52)
  const thread=tint(look.shirt,1.34)
  for(const s of sides) {
    const edges=[103,141,210,238,258,285,315,351,392,431,454]
    const path=(y:number)=>s*(y>390?158-(y-390)*.67:86+.18*y)
    panel(face,edges.map(y=>[y,path(y),2.7]),shade,6,2,7)
    panel(face,edges.map(y=>[y,path(y)-s*1.6,1]),thread,6,2)
  }
}

function rig(k:Kit,panel:Panel,look:Operator) {
  const {id,webbing,female}=look
  const vest=id===0 || id===2 || id===5
  const single=id===3 || id===4
  const thread=tint(webbing,1.57)
  const scale=female?.855:1
  for(const face of sides) {
    seams(panel,look,face)
    if(vest) {
      const low=face>0 && id!==0?213:139
      panel(face,[[low,0,104],[low+19,0,124,5],[267,0,131,6],[344,0,124,7],[397,0,96,3],[413,0,80]],webbing,9,10,21)
      for(let y=low+35;y<300;y+=37) {
        panel(face,[[y,0,108],[y+18,0,108]],tint(webbing,.65),20,10)
        for(let i=-2;i<=2;i++) panel(face,[[y,i*39,2],[y+18,i*39,2]],thread,22,2)
      }
    } else if(face<0 && id!==4) {
      panel(face,[[43,0,3],[100,0,3],[205,0,3],[320,0,3],[388,0,3],[id===3?397:486,0,3]],tint(look.shirt,.56),8,2,8)
    }
    for(const s of sides) {
      if(single && s===(id===3?1:-1)) continue
      const top=s*114
      const cross=single || (face>0 && id===2)
      const path=(y:number)=>cross?s*(y*.556-148):s*(114-(465-y)*.058)
      const start=vest && !cross?325:26
      const rows=[start,46,62,89,135,173,208,268,319,371,415,446,465,476,481].filter(y=>y>=start)
      const width=single?26:21
      const lift=(y:number)=>y<42?3:y>420?10:vest?20:11
      panel(face,rows.map(y=>[y,path(y),width,lift(y)]),webbing,0,4,17)
      panel(face,rows.map(y=>[y,path(y)-s*(width-6),1.4,lift(y)]),thread,2,2)
      if(face<0) {
        const depth=lift(377)+4
        panel(face,[[377,path(377),width+3],[409,path(409),width+3]],dark,depth,4,7)
        panel(face,[[383,path(383),width-4],[389,path(389),width-4]],iron,depth+2)
      }
      if(single || (!vest && face>0)) {
        for(let i=0;i<3;i++) {
          const y=look.id===4?108+i*24:201+i*25
          panel(face,[[y,path(y),width+2],[y+16,path(y+16),width+2]],tint(webbing,.68),13)
        }
      }
      if(face>0) {
        shell(k,[top*scale/1000,0,-.004],[
          [.454,.022,.069],[.472,.022,.062],[.487,.02,.036],[.492,.017,.016]
        ],webbing,"cloth",8,.71)
      }
    }
    identification(panel,face,look,vest?349:face>0?382:321,vest?25:17)
  }
  if(!female) pockets(panel,look,id===3?146:218)
  if(id===0 || id===1) radio(k,look)
}

export function carrier(k:Kit,look:Operator) {
  waist(k,look)
  const panel=garment(k,look)
  rig(k,panel,look)
  neck(k,look)
  collar(k,look,panel)
}
