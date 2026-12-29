import { H } from '../flight.mjs'
import { difficulties, frames } from '../rules.mjs'
import { muted } from '../sound.mjs'
import { ui } from '../session.mjs'
import { logs } from '../storage.mjs'
import { buttons, canvas, coarse, viewport } from '../view/canvas.mjs'

export const pageSize=5
export const levelX=i=>240+(i-1)*129
export const levelY=()=>H-221
export const rushY=()=>H-56
export const hangarY=()=>H-297
export const skinX=i=>240+(i%3-1)*142
export const skinY=i=>H-320+Math.floor(i/3)*132
export const buttonY=()=>ui.mode==='hangar'?H-69:ui.mode==='menu'?H-139:H/2+({help:282,over:137,paused:14,stats:265,replace:57}[ui.mode]||0)
export const homeY=()=>H/2+(ui.mode==='over'?211:166)
export const playX=()=>ui.mode==='hangar'?334:ui.mode==='menu' && ui.run ? 190 : 240
export const playWidth=()=>ui.mode==='hangar'?226:ui.mode==='menu'?(ui.run?287:388):315
export const strikeBox=()=>[399,H-53,150,92]

function position(id,show,x,y,w,h,title) {
  const b=buttons[id]
  b.hidden=!show
  if(!show) return
  const {left,scale}=viewport
  b.setAttribute('aria-label',title)
  b.style.left=left+(x-w/2)*scale+'px'
  b.style.top=(y-h/2)*scale+'px'
  b.style.width=w*scale+'px'
  b.style.height=h*scale+'px'
}
export function layoutControls() {
  const {mode,level,statsTab,statsPage}=ui
  const menu=mode==='menu', play=mode==='play', stats=mode==='stats'
  const canResume=menu && !!ui.run
  difficulties.forEach(({id,name},i)=>{
    position(id,menu,levelX(i),levelY(),128,62,name)
    buttons[id].setAttribute('aria-pressed',String(i===level))
  })
  const playTitle={menu:canResume?'继续游戏':'开始游戏',paused:'继续游戏',over:'再来一局',help:'知道了',stats:'返回首页',replace:'确认重开',hangar:'返回首页'}
  position('play',!play,playX(),buttonY(),playWidth(),76,playTitle[mode])
  position('rush',menu,240,rushY(),388,65,ui.rush?'继续连战':'满配首领连战')
  position('hangar',menu,365,hangarY(),140,62,'战机机库')
  position('evolve',mode==='hangar',120,buttonY(),174,72,'自动进化')
  buttons.evolve.setAttribute('aria-pressed',String(ui.skin<0))
  frames.forEach((name,i)=>{
    position('skin'+i,mode==='hangar',skinX(i),skinY(i),132,120,name)
    buttons['skin'+i].setAttribute('aria-pressed',String(ui.skin===i))
  })
  if(canResume) position('restart',true,389,buttonY(),92,74,'新开一局')
  else position('restart',mode==='paused',240,H/2+92,290,56,'重新开始')
  position('ranking',menu||stats,stats?147:109,stats?H/2-230:42,stats?178:184,52,'积分榜')
  position('recent',menu||stats,stats?333:269,stats?H/2-230:42,stats?178:118,52,'对局记录')
  position('prev',stats && statsPage>0,118,H/2+191,110,48,'上一页')
  position('next',stats && (statsPage+1)*pageSize<logs[level][statsTab].length,362,H/2+191,110,48,'下一页')
  position('audio',play||menu,menu?437:373,42,56,56,muted?'开启声音':'静音')
  position('info',menu,368,42,56,56,'游戏说明')
  position('pause',play,437,42,56,56,'暂停')
  position('strike',play,...strikeBox(),'地毯轰炸')
  position('home',['over','paused','replace'].includes(mode),240,homeY(),230,52,mode==='replace'?'取消':'返回首页')
  canvas.style.cursor=play&&!coarse?'crosshair':'default'
}
