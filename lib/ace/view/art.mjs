import cover from '../art/cover.webp'
import title from '../art/title.webp'
import jets from '../art/jets.webp'
import royal from '../art/royal.webp'
import enemies from '../art/enemies.webp'
import bosses from '../art/bosses.webp'
import surface from '../art/surface.webp'
import clouds from '../art/clouds.webp'
import blast from '../art/blast.webp'
import reef from '../art/reef.webp'
import port from '../art/port.webp'
import mesa from '../art/mesa.webp'
import storm from '../art/storm.webp'
import city from '../art/city.webp'
import { ctx, sprite } from './canvas.mjs'

const landscapes=[reef,port,mesa,storm,city]
export const art={}
function decode(url) {
  return new Promise((resolve,reject)=>{
    const img=new Image()
    img.onload=()=>resolve(img)
    img.onerror=()=>reject(new Error('无法解码战场图像'))
    img.src=url
  })
}
// Each region uses the bounds of the model, so the center lines up with its hit box.
function extract(sheet,bounds,width) {
  const k=sheet.width/(sheet===art.bosses?1536:1024)
  const [x,y,w,h,mask]=bounds
  const height=Math.round(width*h/w)
  return sprite(width,height,1,()=>{
    ctx.translate(-width/2,-height/2)
    ctx.scale(width/w,height/h)
    if(mask) ctx.clip(new Path2D(mask))
    ctx.drawImage(sheet,x*k,y*k,w*k,h*k,0,0,w,h)
  })
}
const foes=[
  [37,133,442,286],[506,95,518,332],[24,568,470,359],[507,554,517,387],
  [3,1036,505,390],[514,985,509,501]
]
const chiefs=[
  [7,1,777,280],[801,5,735,284],[19,284,764,326,'M0 0H764V326H488L382 253L266 326H0Z'],
  [786,289,750,307,'M0 0H750V307H600L412 277L194 307H0Z'],
  [2,564,872,452,'M0 53H363L435 0L506 53H872V452H0Z']
]
const targets=[
  [150,7,211,501],[553,3,405,478],[83,520,343,482],
  [542,523,456,437],[48,1064,422,439],[650,982,241,549]
]

// Fold the last few rows over the top edge once, instead of mirroring every island.
function terrainTile(img) {
  const w=img.width,h=img.height-66
  return sprite(w,h,1,()=>{
    ctx.translate(-w/2,-h/2)
    ctx.drawImage(img,0,0)
    const fade=ctx.createLinearGradient(0,0,0,66)
    fade.addColorStop(0,'#000')
    fade.addColorStop(1,'#0000')
    ctx.globalCompositeOperation='destination-out'
    ctx.fillStyle=fade
    ctx.fillRect(0,0,w,66)
    ctx.globalCompositeOperation='destination-over'
    ctx.drawImage(img,0,-h)
  })
}
function explosionFrames(img) {
  const size=img.width/4
  return sprite(img.width,img.height,1,()=>{
    ctx.translate(-img.width/2,-img.height/2)
    ctx.drawImage(img,0,0)
    ctx.globalCompositeOperation='destination-out'
    for(let i=0;i<8;i++) {
      const x=(i%4+.5)*size,y=(Math.floor(i/4)+.5)*size
      const edge=ctx.createRadialGradient(x,y,size*.39,x,y,size*.5)
      edge.addColorStop(0,'#0000')
      edge.addColorStop(1,'#000')
      ctx.fillStyle=edge
      ctx.fillRect(x-size/2,y-size/2,size,size)
    }
  })
}
export async function loadArt() {
  await Promise.all(Object.entries({cover,title,jets,royal,enemies,bosses,surface,clouds,blast,land:reef}).map(async ([id,url])=>{
    art[id]=await decode(url)
  }))
  art.land=terrainTile(art.land)
  art.blast=explosionFrames(art.blast)
  art.targets=targets.map(rect=>extract(art.surface,rect,Math.floor(rect[2]*.56)))
  art.foes=foes.map((rect,i)=>extract(art.enemies,rect,[127,148,156,248,286,384][i]))
  art.chiefs=chiefs.map(rect=>extract(art.bosses,rect,rect[2]))
  delete art.surface
  delete art.enemies
  delete art.bosses
}
let requested=0
export function selectTerrain(stage) {
  if(stage===requested) return
  requested=stage
  decode(landscapes[stage]).then(img=>{
    if(requested===stage) art.land=terrainTile(img)
  }).catch(()=>{ requested=-1 })
}

export function tile(img,index,columns,rows,x,y,w,h) {
  const sw=img.width/columns,sh=img.height/rows
  ctx.drawImage(img,(index%columns)*sw,Math.floor(index/columns)*sh,sw,sh,x-w/2,y-h/2,w,h)
}
