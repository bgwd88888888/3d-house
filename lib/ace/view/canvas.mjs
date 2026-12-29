import { TAU } from '../rules.mjs'

export const canvas=document.getElementById('screen')
export const controls=document.getElementById('controls')
export const buttons=Object.fromEntries([...controls.children].map(b=>[b.id,b]))
export const coarse=matchMedia('(pointer: coarse)').matches
export const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches
export const viewport={scale:1,left:0,top:0,margin:0,above:0,below:0,density:1}
export let ctx=canvas.getContext('2d',{alpha:false})
export const ink='#05172f', gold='#ffd557', cyan='#6ef4ff'

export function paint(fill, stroke, size = 1) {
  if (fill) { ctx.fillStyle = fill; ctx.fill() }
  if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = size; ctx.stroke() }
}
const paths=new Map()
export function shape(d, fill, stroke, size = 1) {
  let path=paths.get(d)
  if(!path) {
    path=new Path2D(d)
    if(paths.size<120) paths.set(d,path)
  }
  if (fill) { ctx.fillStyle = fill; ctx.fill(path) }
  if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = size; ctx.stroke(path) }
}
export function box(x,y,w,h,r,fill,stroke,size) {
  ctx.beginPath()
  ctx.roundRect(x,y,w,h,r)
  paint(fill,stroke,size)
}
export function oval(x,y,w,h,fill,stroke,size) {
  ctx.beginPath()
  ctx.ellipse(x,y,w,h,0,0,TAU)
  paint(fill,stroke,size)
}
export function ramp(x,y,xx,yy,...colors) {
  const g = ctx.createLinearGradient(x,y,xx,yy)
  colors.forEach((color,i) => g.addColorStop(i / (colors.length - 1), color))
  return g
}
export function glow(x,y,r,color) {
  const g = ctx.createRadialGradient(x,y,0,x,y,r)
  g.addColorStop(0,color)
  g.addColorStop(1,color.slice(0,7)+'00')
  oval(x,y,r,r,g)
}
export function place(x,y,s = 1,angle = 0,sy = s) {
  ctx.save()
  ctx.translate(x,y)
  if (angle) ctx.rotate(angle)
  ctx.scale(s,sy)
}
export function mirror(draw) {
  for (const sign of [-1,1]) {
    place(0,0,sign,0,1)
    draw(sign)
    ctx.restore()
  }
}
export function sprite(w,h,res,draw) {
  const surface = document.createElement('canvas')
  surface.width = w*res
  surface.height = h*res
  const original = ctx
  ctx = surface.getContext('2d')
  ctx.scale(res,res)
  ctx.translate(w/2,h/2)
  ctx.lineJoin = ctx.lineCap = 'round'
  draw()
  ctx = original
  return surface
}
export function stamp(img,x,y,w,h = w*img.height/img.width) {
  ctx.drawImage(img,x-w/2,y-h/2,w,h)
}
export function star(x,y,r,fill,edge,size) {
  ctx.beginPath()
  for (let i=0;i<10;i++) {
    const a = i*Math.PI/5, d = i%2 ? r*.46 : r
    ctx.lineTo(x+Math.sin(a)*d,y-Math.cos(a)*d)
  }
  ctx.closePath()
  paint(fill,edge,size)
}
export const fonts='"PingFang SC","Microsoft YaHei","Hiragino Sans GB",system-ui,sans-serif'
export function text(value,x,y,size,color='white',weight=800,align='center',stroke=null,line=3) {
  ctx.font=weight+' '+size+'px '+fonts
  ctx.textAlign=align
  ctx.textBaseline='middle'
  if(stroke) {
    ctx.strokeStyle=stroke
    ctx.lineWidth=line
    ctx.strokeText(value,x,y)
  }
  ctx.fillStyle=color
  ctx.fillText(value,x,y)
}

export function segment(x1,y1,x2,y2,color,line=1) {
  ctx.beginPath()
  ctx.moveTo(x1,y1)
  ctx.lineTo(x2,y2)
  paint(null,color,line)
}
export function slab(x,y,w,h,fill,stroke,size=1,cut=9) {
  ctx.beginPath()
  ctx.moveTo(x+cut,y)
  ctx.lineTo(x+w,y)
  ctx.lineTo(x+w,y+h-cut)
  ctx.lineTo(x+w-cut,y+h)
  ctx.lineTo(x,y+h)
  ctx.lineTo(x,y+cut)
  ctx.closePath()
  paint(fill,stroke,size)
}
export function numeral(value,x,y,size,color='white',align='center') {
  place(x,y)
  ctx.transform(1,0,-.14,1,0,0)
  ctx.font='900 '+size+'px "Arial Black", Arial, system-ui, sans-serif'
  ctx.textAlign=align
  ctx.textBaseline='middle'
  ctx.fillStyle=color
  ctx.fillText(value,0,0)
  ctx.restore()
}
