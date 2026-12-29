import { g, H, keys, loadFlight, newGame, resizeFlight, scroll, time } from './flight.mjs'
import { difficulties, frames, tierOf } from './rules.mjs'
import { archiveRun, clearCheckpoint, read, readCheckpoint, save, saveCheckpoint } from './storage.mjs'
import { chime, muted, setMuted, tone, unlockSound } from './sound.mjs'

const selected=read('level')
const paint=read('skin')
setMuted(read('mute')==='yes')
export const ui={
  mode:'menu', level:Math.max(0,difficulties.findIndex(d=>d.id===selected)),
  skin:frames.findIndex((_,i)=>String(i)===paint),
  statsTab:'ranking', statsPage:0, countdown:0, run:null, rush:null,
}
export const livery=state=>ui.skin<0?(state?tierOf(state):0):ui.skin
let savedAt=0
function refresh() {
  ui.run=readCheckpoint(ui.level)
  ui.rush=readCheckpoint(ui.level,true)
}
refresh()

export function saveRun(force=false) {
  if(ui.mode!=='play' && ui.mode!=='paused') return
  if(force || g.elapsed-savedAt>=1) {
    saveCheckpoint(g,H,time,scroll)
    savedAt=g.elapsed
  }
}
export function setMode(next) {
  keys.clear()
  g.target=g.x
  ui.mode=next
  ui.countdown=0
  if(next==='paused') saveRun(true)
  if(next==='menu') refresh()
}
export function pauseGame() {
  if(ui.mode==='play') setMode('paused')
  else if(ui.mode==='paused') {
    setMode('play')
    ui.countdown=2
  }
}
export function selectLevel(i) {
  if(ui.mode!=='menu') return
  ui.level=i
  save('level',difficulties[i].id)
  refresh()
  unlockSound()
  tone(330+i*110,550+i*110,.13,.05,'triangle')
}
export function startRun(rush=false) {
  unlockSound()
  if(ui.mode==='paused') archiveRun(g,true)
  if(ui.mode==='replace') archiveRun(ui.run.state,true)
  loadFlight(newGame(ui.level,rush))
  setMode('play')
  saveRun(true)
  chime()
}
export function resumeOrStart(rush) {
  const data=rush?ui.rush:ui.run
  if(!data) return startRun(rush)
  unlockSound()
  loadFlight(data.state,data.time,data.scroll)
  resizeFlight(H,data.height,data.line)
  savedAt=g.elapsed
  setMode('play')
  ui.countdown=2
}
export function finishRun() {
  archiveRun(g,false)
  clearCheckpoint(g)
  setMode('over')
}
export function mainAction() {
  if(ui.mode==='help' || ui.mode==='stats' || ui.mode==='hangar') return setMode('menu')
  if(ui.mode==='paused') return pauseGame()
  if(ui.mode==='menu') return resumeOrStart(false)
  if(ui.mode==='over') return startRun(g.rush)
  if(ui.mode==='replace') startRun()
}
export function chooseSkin(index) {
  if(ui.mode!=='hangar' || (index!==-1 && !frames[index])) return
  ui.skin=index
  save('skin',index===-1?null:index)
  unlockSound()
  tone(460,820,.18,.055,'triangle')
}
export function showStats(tab,page=0) {
  ui.statsTab=tab
  ui.statsPage=page
  setMode('stats')
}
export function mute() {
  setMuted(!muted)
  save('mute',muted?'yes':'no')
  if(!muted) { unlockSound(); tone(540,760,.18,.08) }
}
