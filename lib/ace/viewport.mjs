import { resizeFlight } from './flight.mjs'
import { W } from './rules.mjs'
import { canvas, controls, viewport } from './view/canvas.mjs'

let maxDensity=3
export function resize() {
  const rect=controls.getBoundingClientRect()
  if(!rect.width || !rect.height) return
  const w=canvas.clientWidth, h=canvas.clientHeight
  const density=Math.min(maxDensity,window.devicePixelRatio||1,Math.sqrt(2600000/(w*h)))
  const scale=Math.min(rect.width/W,rect.height/820)
  const left=(rect.width-W*scale)/2
  Object.assign(viewport,{scale,density,left,top:rect.top,above:rect.top/scale,
    below:Math.max(0,(h-rect.top-rect.height)/scale),margin:left/scale})
  canvas.width=Math.round(w*density)
  canvas.height=Math.round(h*density)
  resizeFlight(rect.height/scale)
}

// Only reduce the backing resolution after sustained slow frames in combat.
let slow=0
export function monitorFrames(seconds) {
  if(viewport.density<=1.5) return
  slow=seconds>.024?slow+seconds:Math.max(0,slow-seconds*2)
  if(slow<1.75) return
  slow=0
  maxDensity=Math.max(1.5,viewport.density-.5)
  resize()
}
