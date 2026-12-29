import { H, time } from '../flight.mjs'
import { frames, mod, TAU, W } from '../rules.mjs'
import { livery, ui } from '../session.mjs'
import { cyan, ctx, glow, gold, ink, paint, place, ramp, reduced, segment, shape, slab, text, viewport } from '../view/canvas.mjs'
import { aura, drawHero, hull } from '../view/hero.mjs'
import { primaryButton } from './buttons.mjs'
import { buttonY, skinX, skinY } from './layout.mjs'

function dais(y,size,color,t) {
  const {above,below,margin}=viewport
  ctx.fillStyle=ramp(0,-above,0,H,'#020b21','#0a2c4d','#010d22','#020818')
  ctx.fillRect(-margin,-above,W+2*margin,H+above+below)
  glow(240,y,size*.85,color+'77')
  for(let i=0;i<75;i++) {
    const x=mod(i*253,480), yy=mod(i*113+t*(12+4*(i%5)),H)
    segment(x,yy,x,yy+i%4,'#fff6cd80',i%5===0?2:1)
  }
  place(240,y,size/300)
  for(let i=0;i<3;i++) {
    const r=134+i*18
    ctx.rotate((i===1?-1:1)*t*.26)
    ctx.beginPath()
    for(let j=0;j<12;j++) {
      const a=j*TAU/12
      ctx.moveTo(r*Math.cos(a),r*Math.sin(a))
      ctx.arc(0,0,r,a,a+.44)
    }
    paint(null,i===1?'#fae18d85':color+'c9',i===1?2:1)
    if(i===2) {
      for(let j=0;j<72;j++) {
        ctx.rotate(TAU/72)
        segment(0,-r-4,0,-r-(j%6===0?17:8),'#98e7ff72')
      }
    }
  }
  ctx.restore()
}
function option(name,i) {
  const x=skinX(i), y=skinY(i), active=ui.skin===i
  const fill=ramp(x,y-58,x,y+58,active?'#6b461c':'#153350','#05142b')
  slab(x-66,y-59,132,118,fill,active?gold:'#4478a5',active?2.5:1.2)
  glow(x,y-10,60,aura[i]+'70')
  hull(i,x,y-12,89)
  text(name,x,y+41,17,active?gold:'white',850)
  if(active) {
    place(x+48,y-42)
    shape('M-8 0 L-2 6 L8 -6',null,gold,3.5)
    ctx.restore()
  }
}
export function hangar() {
  const auto=ui.skin<0
  const tier=livery(ui.run?.state)
  const t=reduced?0:time
  const center=(H-428)/2+23, w=Math.min(303,(H-410)*.58)
  dais(center,w,aura[tier],t)
  const y=H-440
  drawHero(240,center+Math.sin(t*2.5)*4,w,Math.sin(t*.94)*.25,tier,true)
  ctx.fillStyle=ramp(0,y-64,0,y+51,'#04132800','#041127f0','#041127')
  ctx.fillRect(0,y-64,W,H-y+64)
  text('战 机 机 库',240,44,26,'white',900,'center',ink,4)
  for(const sign of [-1,1]) {
    place(240,44,sign,0,1)
    shape('M87 -6 H149 L144 -1 H87Z M87 3 H127 L122 8 H87Z',gold)
    ctx.restore()
  }
  text(frames[tier],240,y-6,31,gold,900,'center',ink,4)
  text(auto?'随装备升级自动变换机体':'已固定外观，装备升级照常生效',240,y+27,17,'#c9eaff',700)
  frames.forEach(option)
  const color=auto?cyan:'#b2dafb'
  slab(33,buttonY()-34,174,68,auto?'#0d435f':'#09203b',color,1.5)
  text('自动进化',120,buttonY(),22,color)
  primaryButton(buttonY(),'返回首页')
}
