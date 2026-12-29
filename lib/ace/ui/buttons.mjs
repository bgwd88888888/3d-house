import { time } from '../flight.mjs'
import { buttons, ctx, cyan, ink, place, ramp, segment, shape, slab, text } from '../view/canvas.mjs'
import { icon } from '../view/symbols.mjs'
import { playX, playWidth } from './layout.mjs'

export function panel(x,y,w,h,r=10) {
  slab(x,y,w,h,'#041730da','#a5e7ff59',1.4,Math.min(r,10))
}
export function squareButton(id,x,y) {
  slab(x-24,y-24,48,48,'#031532b8','#8edfff82',1.4)
  icon(id,x,y,26)
}
export function primaryButton(y,title,detail) {
  const w=playWidth(),left=-w/2
  place(playX(),y+(buttons.play.matches(':active')?3:0))
  slab(left, -32,w,73,'#021127','#062352',2,15)
  slab(left,-35,w,72,'#e36a0a','#ffad2e',1.3,15)
  slab(left+1,-35,w-2,67,ramp(0,-35,0,32,'#fff69b','#ffce30','#ffa619'),'#fff8b0',2,15)
  segment(left+17,-31,-left-4,-31,'#fff8cf')
  ctx.save()
  ctx.clip(new Path2D('M'+(left+17)+' -29 H'+(-left-5)+' V15 L'+(-left-17)+' 28 H'+(left+5)+' V-15Z'))
  ctx.translate(((time*.45)%2-1)*w,0)
  shape('M-30 36 L6 -35 H37 L1 36Z M11 36 L47 -35 H54 L18 36Z','#ffffff37')
  ctx.restore()
  const dy=detail?-10:-1
  icon('play',-75,dy,25,ink)
  text(title,14,dy,28,ink,900)
  if(detail) text(detail,0,17,16,'#4a2b08',800)
  ctx.restore()
}
export function secondaryButton(x,y,w,h,title,color=cyan) {
  slab(x-w/2,y-h/2,w,h,'#09284bda',color,1.4)
  text(title,x,y,18,color,900)
}
