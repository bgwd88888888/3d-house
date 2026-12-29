import { airstrike } from './battle/weapons.mjs'
import { g, keys } from './flight.mjs'
import { clampPilot, difficulties, frames } from './rules.mjs'
import { chooseSkin, mainAction, mute, pauseGame, resumeOrStart, selectLevel, setMode, showStats, startRun, ui } from './session.mjs'
import { unlockSound } from './sound.mjs'
import { buttons, canvas, controls, viewport } from './view/canvas.mjs'

let finger=null
export function resetDrag() {
  finger=null
  g.target=g.x
}
function point(event) {
  return clampPilot((event.clientX-viewport.left)/viewport.scale)
}
function beginDrag(event) {
  if(ui.mode!=='play' || finger) return
  unlockSound()
  ui.countdown=0
  if(event.pointerType==='mouse') {
    g.target=point(event)
    return
  }
  finger={id:event.pointerId,x:event.clientX,y:event.clientY,since:event.timeStamp,climb:0}
  canvas.setPointerCapture(finger.id)
  g.target=g.x
}
function move(event) {
  if(ui.mode!=='play') return
  if(finger && event.pointerId===finger.id) {
    const delta=(event.clientX-finger.x)/viewport.scale
    const up=(finger.y-event.clientY)/viewport.scale
    // A short upward flick fires without taking the steering thumb off the screen.
    if(event.timeStamp-finger.since>245 || up<Math.abs(delta)*.8) finger.climb=0
    if(!finger.climb) finger.since=event.timeStamp
    if(up>=Math.abs(delta)*.8) finger.climb+=up
    if(finger.climb>83) {
      strike()
      finger.climb=0
    }
    finger.x=event.clientX
    finger.y=event.clientY
    g.target=clampPilot(g.target+delta*1.36)
  } else if(!finger && event.pointerType==='mouse') {
    ui.countdown=0
    g.target=point(event)
  }
}
function endDrag(event) {
  if(finger?.id!==event.pointerId) return
  if(event.type==='pointerup') finger=null
  else resetDrag()
}
function strike() {
  if(ui.mode!=='play') return
  ui.countdown=0
  airstrike()
}
function keyDown(event) {
  if(event.ctrlKey || event.metaKey || event.altKey) return
  if(event.target.tagName==='BUTTON' && ['Space','Enter'].includes(event.code)) return
  if(ui.mode==='menu' && ['Digit1','Digit2','Digit3'].includes(event.code)) return selectLevel(Number(event.code.slice(-1))-1)
  if(['ArrowLeft','ArrowRight','KeyA','KeyD'].includes(event.code)){
    event.preventDefault()
    ui.countdown=0
    keys.add(event.code)
    return
  }
  if(event.repeat) return
  if(event.code==='Space'||event.code==='Enter') {
    event.preventDefault()
    if(ui.mode==='play') strike()
    else mainAction()
  } else if(event.code==='KeyP'||event.code==='Escape') {
    if(['help','stats','replace','hangar'].includes(ui.mode)) setMode('menu')
    else pauseGame()
  } else if(event.code==='KeyM') mute()
}
function autoPause() {
  if(ui.mode==='play') setMode('paused')
}
export function bindControls(update) {
  const act=fn=>event=>{
    const was=ui.mode
    fn(event)
    if(ui.mode!==was) resetDrag()
    update()
  }
  difficulties.forEach(({id},i)=>{buttons[id].onclick=act(()=>selectLevel(i))})
  buttons.play.onclick=act(mainAction)
  buttons.rush.onclick=act(()=>resumeOrStart(true))
  buttons.hangar.onclick=act(()=>setMode('hangar'))
  buttons.evolve.onclick=act(()=>chooseSkin(-1))
  frames.forEach((_,i)=>{buttons['skin'+i].onclick=act(()=>chooseSkin(i))})
  buttons.restart.onclick=act(()=>ui.mode==='menu'?setMode('replace'):startRun(g.rush))
  buttons.ranking.onclick=act(()=>showStats('ranking'))
  buttons.recent.onclick=act(()=>showStats('recent'))
  buttons.prev.onclick=act(()=>showStats(ui.statsTab,ui.statsPage-1))
  buttons.next.onclick=act(()=>showStats(ui.statsTab,ui.statsPage+1))
  buttons.strike.onpointerdown=strike
  buttons.strike.onclick=event=>{ if(!event.detail) strike() }
  buttons.audio.onclick=act(mute)
  buttons.pause.onclick=act(pauseGame)
  buttons.home.onclick=act(()=>setMode('menu'))
  buttons.info.onclick=act(()=>setMode('help'))
  controls.addEventListener('click',event=>event.target.blur())
  window.addEventListener('keydown',act(keyDown))
  window.addEventListener('keyup',event=>keys.delete(event.code))
  canvas.addEventListener('pointerdown',beginDrag)
  canvas.addEventListener('pointermove',move)
  for(const type of ['pointerup','pointercancel','lostpointercapture']) canvas.addEventListener(type,endDrag)
  window.addEventListener('blur',act(autoPause))
  window.addEventListener('pagehide',act(autoPause))
  document.addEventListener('visibilitychange',act(()=>{if(document.hidden) autoPause()}))
}
