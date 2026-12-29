import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { test } from 'node:test'
import { g, movePilot } from '../../lib/ace/flight.mjs'
import { startRun, ui } from '../../lib/ace/session.mjs'

const html=readFileSync(new URL('../../lib/ace/index.html',import.meta.url),'utf8')
const controls=new EventTarget(), screen=new EventTarget()
controls.children=Array.from(html.matchAll(/<button id="(.*?)"/g),m=>({id:m[1]}))
screen.getContext=()=>({})
screen.setPointerCapture=()=>{}
globalThis.matchMedia=()=>({matches:true})
globalThis.window=new EventTarget()
globalThis.document=Object.assign(new EventTarget(),{getElementById:id=>id==='screen'?screen:controls})
const {buttons,viewport}=await import('../../lib/ace/view/canvas.mjs')
const {bindControls,resetDrag}=await import('../../lib/ace/input.mjs')
viewport.scale=.8
bindControls(()=>{})

function touch(type,x,y,at,id=1) {
  const event=new Event('pointer'+type)
  Object.defineProperty(event,'timeStamp',{value:at})
  Object.assign(event,{pointerId:id,pointerType:'touch',clientX:x,clientY:y})
  screen.dispatchEvent(event)
}
function launch() {
  startRun()
  resetDrag()
  g.energy=100
}

test('touch is relative, ignores other fingers and preserves a quick horizontal swipe',()=>{
  launch()
  touch('down',80,580,0)
  assert.equal(g.target,240)
  touch('move',120,581,40)
  touch('move',275,290,64,2)
  touch('up',120,581,70)
  assert.equal(g.target,308)
  movePilot(.1)
  assert.deepEqual([g.energy,g.x],[100,308])
})
test('a quick upward flick after holding fires once, a slow drift does not',()=>{
  launch()
  touch('down',180,570,0)
  for(let i=1;i<=8;i++) touch('move',180,570-12*i,120*i)
  assert.equal(g.energy,100)
  touch('move',182,435,2050)
  touch('move',181,394,2090)
  assert.equal(g.energy,0)
  assert.ok(g.strike>0)
  touch('cancel',181,394,2100)
  assert.equal(g.target,g.x)
})
test('a second thumb can bomb while steering and a backgrounded game resumes safely',()=>{
  launch()
  touch('down',60,600,0)
  buttons.strike.onpointerdown()
  touch('move',110,602,20)
  assert.equal(g.energy,0)
  assert.ok(g.target>g.x)
  window.dispatchEvent(new Event('pagehide'))
  assert.equal(ui.mode,'paused')
  assert.equal(g.target,g.x)
  buttons.play.onclick()
  assert.equal(ui.countdown,2)
  touch('down',142,431,450,3)
  assert.equal(ui.countdown,0)
  assert.equal(g.target,g.x)
})
