import * as T from "three"
import { bitmap, type Palette, seeded, type Surface } from "./kit"

function paint(id:number) {
  return bitmap(1024,512,c=>{
    const random=seeded(137)
    c.fillStyle=["","#eff5f7","#791915","#131440","#171c25"][id]
    c.fillRect(0,0,1024,512)
    if (id===1) {
      for (let i=0;i<175;i++) {
        const x=random()*1174-75,y=random()*642-65,w=34+random()*148
        c.fillStyle=["#3475a1","#83c9ec","#e3f1ff","#cedae7","#ffffff","#2c455f"][i%6]
        c.beginPath()
        c.moveTo(x,y)
        c.lineTo(x+w,y+random()*40)
        c.lineTo(x+w*.31,y+w*(random()-.4))
        c.fill()
      }
    }
    if (id===2) {
      for(let i=0;i<20;i++){
        c.lineWidth=i%5===0?4:1.4
        c.strokeStyle=i%5===0?"#ffb059":"#c73c2e"
        c.beginPath()
        c.moveTo(-30,i*34-110)
        c.bezierCurveTo(360,i*34+14,580,i*34-225,1040,i*34-32)
        c.stroke()
      }
      for (let i=0;i<94;i++) {
        c.save()
        c.translate(random()*1024,random()*512)
        c.rotate(random()*6.28)
        const size=.41+random()*.88
        c.scale(size,size)
        c.fillStyle=["#2e1724","#ec4323","#ff9634","#bf2019","#ffd282"][i%5]
        c.beginPath()
        c.moveTo(0,12)
        for (const [x,y] of [[-26,9],[-14,2],[-34,-14],[-11,-9],[-18,-35],[-5,-18],[0,-43],[5,-18],[18,-35],[11,-9],[34,-14],[14,2],[26,9],[0,12]])
          c.lineTo(x,y)
        c.fill()
        c.fillRect(-1,7,2,17)
        c.restore()
      }
    }
    if(id===3) {
      c.globalCompositeOperation="lighter"
      for (let i=-2;i<6;i++) {
        const grad=c.createLinearGradient(0,0,940,312)
        grad.addColorStop(0,"#2656c333")
        grad.addColorStop(.34,"#20feb944")
        grad.addColorStop(.68,"#6330fe51")
        grad.addColorStop(1,"#fc5be655")
        c.strokeStyle=grad
        for(let j=0;j<21;j++){
          c.lineWidth=3
          c.beginPath()
          c.moveTo(-5,175+i*115-j*5)
          c.bezierCurveTo(372,37+i*115+j,601,316+i*115-j*8,1030,i*115-j*3)
          c.stroke()
        }
      }
      c.fillStyle="#dfe7ff"
      for (let i=0;i<840;i++) c.fillRect(random()*1024,random()*512,random()*3,random()*3)
    }
    if (id===4) {
      const gold=c.createLinearGradient(0,0,1024,440)
      for (const [t,color] of [[0,"#a85e21"],[.29,"#ffc056"],[.49,"#fff2b0"],[.77,"#e9982a"],[1,"#ffda7c"]] as const) gold.addColorStop(t,color)
      c.strokeStyle=gold
      for(let i=0;i<=10;i++) for(let j=-1;j<9;j++) {
        const x=(i%2)*64+j*128,y=i*54
        for (let k=0;k<6;k++) {
          c.lineWidth=k===5 ? 6 : 2
          c.beginPath()
          c.arc(x,y,12+k*9.6,Math.PI,Math.PI*2)
          c.stroke()
        }
      }
      c.fillStyle=gold
      for (let j=0;j<6;j++) c.fillRect(j*220-42,0,21,512)
    }
    c.globalCompositeOperation="source-over"
    c.fillStyle="#16203240"
    for(let j=0;j<13900;j++) c.fillRect(random()*1024,random()*512,1+random()*2,.81)
  })
}

export function finishMaterial(palette:Palette,id:number):Surface {
  if (!id) return "steel"
  return palette.material("skin"+id,()=>{
    const map=paint(id)
    map.wrapS=map.wrapT=T.RepeatWrapping
    const material=new T.MeshStandardMaterial({map,roughness:id===4?.25:.42,metalness:id===4?.71:.33})
    material.onBeforeCompile=shader=>{
      shader.vertexShader=shader.vertexShader.replace("#include <uv_vertex>",`
        #include <uv_vertex>
        vMapUv=vec2(.57-position.z*1.83+position.x*.9,.5+position.y*3.66+position.x*1.8);
      `)
    }
    return material
  })
}
