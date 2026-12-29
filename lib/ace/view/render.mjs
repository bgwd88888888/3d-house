import { H } from '../flight.mjs'
import { ui } from '../session.mjs'
import { storageIssue } from '../storage.mjs'
import { drawHud } from '../ui/hud.mjs'
import { hangar } from '../ui/hangar.mjs'
import { menu } from '../ui/menu.mjs'
import { overlay } from '../ui/overlay.mjs'
import { drawBattle } from './battle.mjs'
import { ctx, ink, text, viewport } from './canvas.mjs'
import { coverScene, scenery } from './sky.mjs'

export function render() {
  const {density,scale,left,top}=viewport
  const {mode}=ui
  ctx.setTransform(density*scale,0,0,density*scale,density*left,density*top)
  ctx.lineJoin=ctx.lineCap='round'
  if(mode==='hangar') hangar()
  else if(['menu','help','stats','replace'].includes(mode)) {
    coverScene()
    if(mode==='menu') menu()
  } else {
    scenery()
    drawBattle(mode==='play')
    drawHud()
  }
  if(mode!=='menu' && mode!=='play' && mode!=='hangar') overlay()
  if(storageIssue) text('本地存储不可用，退出后可能丢失进度',240,H-9,14,'#ffde83',800,'center',ink,4)
}
