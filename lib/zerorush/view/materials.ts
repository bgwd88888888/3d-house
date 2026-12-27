export type Ctx = CanvasRenderingContext2D
declare global {interface Window {zrFiles?:Record<string,string>}}
export const url = (name:string)=>window.zrFiles?.[name]??'./art/'+name
const images = new Map<string, HTMLImageElement>()
export function pic(id:string){
  const loaded=images.get(id)
  if(loaded) return loaded
  const img=new Image()
  img.src=url(id+'.webp')
  images.set(id,img)
  return img
}
async function decode(id:string){
  for(const delay of [0,200,760,1500]){
    if(delay)await new Promise(resolve=>setTimeout(resolve,delay))
    const image=pic(id)
    try{
      await image.decode()
      return
    }catch{
      if(image.complete && image.naturalWidth)return
      images.delete(id)
    }
  }
  throw new Error('素材加载失败 '+id)
}
export async function loadArt(progress:(percent:number)=>void){
  let loaded=0
  const ids=['skills','spells','gear']
  for(let i=0;i<4;i++) ids.push('hero'+i,'key'+i,'face'+i)
  for(let i=0;i<6;i++) ids.push('foes'+i)
  for(let i=0;i<8;i++) ids.push('stage'+i)
  const count=ids.length
  const load=async()=>{
    while(ids.length){
      const id=ids.shift()!
      await decode(id)
      progress(Math.round(++loaded*100/count))
    }
  }
  await Promise.all(Array.from({length:5},load))
}

export const tau=Math.PI*2
export function oval(c:Ctx,x:number,y:number,a:number,b:number,color:string,weight=0){
  c.beginPath();c.ellipse(x,y,Math.max(.1,a),Math.max(.1,b),0,0,tau)
  if(weight){c.strokeStyle=color;c.lineWidth=weight;c.stroke()}
  else {c.fillStyle=color;c.fill()}
}
export function line(c:Ctx,color:string,w:number,...coords:number[]){
  c.strokeStyle=color;c.lineWidth=w;c.beginPath()
  c.moveTo(coords[0],coords[1])
  for(let i=2;i<coords.length;i+=2)c.lineTo(coords[i],coords[i+1])
  c.stroke()
}
export function poly(c:Ctx,color:string,...coords:number[]){
  c.fillStyle=color;c.beginPath();c.moveTo(coords[0],coords[1])
  for(let i=2;i<coords.length;i+=2)c.lineTo(coords[i],coords[i+1])
  c.closePath();c.fill()
}
const lights=new Map<string,HTMLCanvasElement>()
export function light(c:Ctx,x:number,y:number,r:number,color:string,h=r){
  if(!lights.has(color)){
    const a=document.createElement('canvas')
    a.width=192;a.height=192
    const t=a.getContext('2d')!,g=t.createRadialGradient(96,96,0,96,96,96)
    g.addColorStop(0,color);g.addColorStop(.4,color+'72');g.addColorStop(1,color+'00')
    t.fillStyle=g;t.fillRect(0,0,192,192);lights.set(color,a)
  }
  c.drawImage(lights.get(color)!,x-r,y-h,r*2,h*2)
}
export function label(c:Ctx,text:string,x:number,y:number,size:number,fill:string,align:CanvasTextAlign='center',stroke=5){
  c.lineJoin='round'
  c.font='1000 '+size+'px "Arial Black", "PingFang SC", "Microsoft YaHei", sans-serif'
  c.textAlign=align;c.textBaseline='middle'
  if(stroke){c.lineWidth=stroke;c.strokeStyle='#09081d';c.strokeText(text,x,y)}
  c.fillStyle=fill;c.fillText(text,x,y)
}
