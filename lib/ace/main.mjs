import { step } from './battle/step.mjs'
import { canStrike } from './battle/weapons.mjs'
import { g, tickClock } from './flight.mjs'
import { bindControls, resetDrag } from './input.mjs'
import { finishRun, saveRun, ui } from './session.mjs'
import { layoutControls } from './ui/layout.mjs'
import { loadArt } from './view/art.mjs'
import { buttons, controls, reduced } from './view/canvas.mjs'
import { render } from './view/render.mjs'
import { monitorFrames, resize } from './viewport.mjs'

let lastFrame=0, redraw=true
function refresh() {
  redraw=true
  layoutControls()
}
function resizeScreen() {
  resetDrag()
  resize()
  if(ui.mode==='paused') saveRun(true)
  refresh()
}
function advance(seconds) {
  if(ui.countdown>0) {
    ui.countdown=Math.max(0,ui.countdown-seconds)
    return
  }
  monitorFrames(seconds)
  while(seconds>0) {
    const dt=Math.min(seconds,1/60)
    step(dt)
    if(!g.life || g.won) {
      resetDrag()
      finishRun()
      refresh()
      return
    }
    seconds-=dt
  }
  saveRun()
}
function updateStrikeButton() {
  const inert=!canStrike()
  if(buttons.strike.disabled!==inert) {
    buttons.strike.disabled=inert
    buttons.strike.style.pointerEvents=inert?'none':'auto'
  }
}
function frame(now) {
  const seconds=Math.min(.08,Math.max(0,(now-lastFrame)/1000))
  lastFrame=now
  if(ui.mode==='play') {
    advance(seconds)
    updateStrikeButton()
  }
  const animated=(ui.mode==='menu' || ui.mode==='hangar') && !reduced
  if(animated) tickClock(seconds,false)
  if(redraw || ui.mode==='play' || animated) render()
  redraw=false
  requestAnimationFrame(frame)
}
const status=document.getElementById('status')
loadArt().then(()=>{
  controls.hidden=false
  status.hidden=true
  resizeScreen()
  bindControls(refresh)
  window.addEventListener('resize',resizeScreen)
  requestAnimationFrame(frame)
}).catch(()=>{
  status.textContent='战场载入失败，请刷新重试'
})
