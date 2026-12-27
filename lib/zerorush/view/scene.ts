import type { Display } from '../viewport'
import type { World } from '../combat/model'
import { actor } from './actors'
import { numbers, paintEffect, paintHit } from './effects'
import { hud } from './hud'
import { backdrop } from './scenery'
import type { Ctx } from './materials'

export function draw(c:Ctx,w:World,low:boolean,shake:number,width:number,height:number,display:Display){
  const {touch,left,right,top}=display
  const narrow=Math.min(1,2*height/width)
  const padding=left+(touch?Math.round(138*narrow):0)
  const column=right+(touch?Math.round(253*narrow):0)
  const scale=(1280-padding-column)/1280
  const vertical=Math.min(1,width/(height*1.68))
  const aspect=2*height/width*vertical/scale
  c.setTransform(width/1280,0,0,height/640,0,0)
  c.imageSmoothingEnabled=false
  c.save()
  const j=Math.min(10,w.shake*shake)
  if(j>0){
    c.translate(Math.sin(w.clock*347)*j,Math.cos(w.clock*276)*j*.61)
    c.translate(-11,-7);c.scale(1.018,1.023)
  }
  if(touch)c.translate(0,-41)
  backdrop(c,w,low)
  c.translate(padding-w.offset*scale,410*(1-vertical))
  c.scale(scale,vertical)
  for(const v of w.effects) if(v.type==='crack' || v.type==='shadow') paintEffect(c,v,aspect,low)
  for(const s of w.hits) if(s.delay>0) paintHit(c,s)
  const visible=w.units.slice().sort((a,b)=>a.y-b.y)
  for(const u of visible) if(u.ai && u.role!=='hero') actor(c,w,u,aspect,low)
  for(const s of w.hits) if(s.delay<=0) paintHit(c,s)
  for(const e of w.effects) if(e.type!=='crack' && e.type!=='shadow') paintEffect(c,e,aspect,low)
  for(const u of visible) if(u.role==='hero') actor(c,w,u,aspect,low)
  numbers(c,w,aspect)
  c.restore()
  if(w.fade>0 && !low){
    c.fillStyle='rgba(247,235,255,'+w.fade*3+')'
    c.fillRect(0,0,1280,640)
  }
  const safeWidth=1-(left+right)/1280
  c.translate(left,top)
  c.scale(safeWidth,Math.min(1.12,safeWidth*width/(height*2)))
  hud(c,w)
}
