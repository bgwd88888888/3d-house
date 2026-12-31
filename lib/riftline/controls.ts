import { type Setup, weapons } from "./catalog"
import { clamp } from "./battle/geometry"
import { idle, type Match } from "./battle/types"
import { margins, overAmmo } from "./ui/hudLayout"
import { hasSiteToolbar, node } from "./ui/dom"
import { labelMeleeButtons, touchPad } from "./ui/touch"

export type Action = "pause" | "armory" | "resume"
export function controls(game: Match, id: number, setup: Setup, action: (cmd:Action)=>void) {
  const canvas = node<HTMLCanvasElement>("world"), mobile = node("touch")
  const touch = matchMedia("(pointer:coarse)").matches
  let active = false, drag = false, fallback = false, board = false, map = false
  let inspection:{pointer:number; x:number; y:number; start:number}|undefined
  let previousSlot=1
  const keys = new Set<string>()
  const abort = new AbortController()
  const options = { signal:abort.signal }
  const current = () => game.inputs[id]
  const player = () => game.fighters[id]
  function selectSlot(slot:number) {
    if (game.rules.mode || player().slot===slot) return
    previousSlot=player().slot
    current().slot=slot
    if (touch) current().aim=false
  }
  function clear() {
    const { yaw, pitch } = current()
    Object.assign(current(),idle(),{yaw,pitch})
    keys.clear()
    inspection=undefined
    drag = board = map = false
    if (touch) node("knob").style.transform = ""
  }
  function look(dx:number,dy:number) {
    const cmd = current()
    const sensitivity = (.00052+setup.sensitivity*.000038)*(touch?1.86:1)
    const multiplier = sensitivity/(cmd.aim?weapons[player().gun].zoom:1)
    cmd.yaw += dx*multiplier
    cmd.pitch = clamp(cmd.pitch-dy*multiplier,-1.48,1.48)
  }
  document.addEventListener("pointerlockchange",()=>{
    if (!document.pointerLockElement && active && !fallback && !touch) action("pause")
    if (document.pointerLockElement===canvas) {
      if (!active) document.exitPointerLock()
      fallback = false
    }
  },options)
  document.addEventListener("pointerlockerror",()=>{ fallback = true },options)
  function lock() {
    if (touch || document.pointerLockElement===canvas) return
    if (!canvas.requestPointerLock) { fallback = true; return }
    try { canvas.requestPointerLock()?.catch(()=>{ fallback = true }) }
    catch { fallback = true }
  }
  const movement = () =>{
    const cmd=current()
    cmd.forward = Number(keys.has("KeyW"))-Number(keys.has("KeyS"))
    cmd.right = Number(keys.has("KeyD"))-Number(keys.has("KeyA"))
    cmd.sprint = keys.has("ShiftLeft") || keys.has("ShiftRight")
    cmd.crouch = keys.has("KeyC") || keys.has("ControlLeft")
    board = keys.has("Tab")
    map = keys.has("KeyM")
  }
  window.addEventListener("keydown",e=>{
    if (!active || e.metaKey || e.altKey) return
    if (e.code==="Escape" || e.code==="KeyP" || e.code==="KeyB") {
      if (!e.repeat) action(e.code==="KeyB" ? "armory" : "pause")
      return
    }
    const grenade=e.code==="Digit4" || e.code==="Numpad4" || e.code==="KeyG"
    if (!grenade && !["KeyW","KeyA","KeyS","KeyD","KeyC","ShiftLeft","ShiftRight","ControlLeft","Space","Tab","KeyF","KeyM","KeyH","KeyR","KeyQ","Digit1","Digit2","Digit3","Numpad3"].includes(e.code)) return
    e.preventDefault()
    if (e.repeat) return
    const cmd = current()
    keys.add(e.code)
    movement()
    if (e.code==="KeyR") cmd.reload=true
    if (e.code==="Space") cmd.jump=true
    if (e.code==="KeyF") cmd.ping=true
    if (e.code==="KeyQ") selectSlot(previousSlot===player().slot ? (player().slot===0 ? 1 : 0) : previousSlot)
    if (grenade) cmd.grenade=true
    else if (e.code.startsWith("Digit") || e.code==="Numpad3") selectSlot(Number(e.code.slice(-1))-1)
  },options)
  window.addEventListener("keyup",e=>{
    if (active && keys.delete(e.code)) movement()
  },options)
  window.addEventListener("blur",()=>{ if (active) action("pause") },options)
  canvas.addEventListener("contextmenu",e=>e.preventDefault(),options)
  canvas.addEventListener("wheel",e=>{
    if (active && Math.abs(e.deltaY)>2 && !player().cooldown) selectSlot((player().slot+(e.deltaY>0 ? 1 : 2))%3)
  },options)
  canvas.addEventListener("mousedown",e=>{
    if (!active || touch) return
    if (document.pointerLockElement!==canvas) lock()
    drag = true
    if (e.button===0) current().shoot=current().tap=true
    if (e.button===1) { e.preventDefault();current().ping=true }
    if (e.button===2) {
      current().aim=true
      if (player().slot===2) current().altTap=true
    }
  },options)
  window.addEventListener("mouseup",e=>{
    if (!active || touch) return
    drag=false
    if (e.button===0) current().shoot=false
    if (e.button===2) current().aim=false
  },options)
  window.addEventListener("mousemove",e=>{
    if (!active || touch) return
    if (Math.abs(e.movementX)>innerWidth*.31 || Math.abs(e.movementY)>innerHeight*.43) return
    if (document.pointerLockElement===canvas || drag || fallback) look(e.movementX,e.movementY)
  },options)
  const drawnMelee=()=>player().slot===2 ? player().melee??0 : undefined
  let melee=drawnMelee()
  function syncMelee() {
    if (!touch) return
    const drawn=drawnMelee()
    if (melee===drawn) return
    melee=drawn
    labelMeleeButtons(mobile,melee,game.rules.mode)
  }
  if (touch) {
    mobile.innerHTML = touchPad(game.rules.mode,melee)
    mobile.hidden=false
    const stick = node("stick")
    const fingers = new Map<number,{key:string;x:number;y:number}>()
    for(const control of [canvas,stick,...mobile.querySelectorAll("button")]) {
      control.addEventListener("pointerdown",e=>{
        if (!active) return
        e.preventDefault()
        control.setPointerCapture(e.pointerId)
        const key = control.dataset.key || (control===stick ? "stick" : "look")
        if (key==="look" && player().slot!==2 && overAmmo(e.clientX,e.clientY,margins(innerWidth,innerHeight,true,hasSiteToolbar)))
          inspection={pointer:e.pointerId,x:e.clientX,y:e.clientY,start:performance.now()}
        const cmd = current()
        fingers.set(e.pointerId,{key,x:e.clientX,y:e.clientY})
        if (key==="shoot" || key==="jump" || key==="reload" || key==="grenade" || key==="ping") cmd[key]=true
        if (key==="shoot") cmd.tap=true
        if (key==="board") board=true
        if (key==="map") map=true
        if (key==="aim" && player().slot===2) cmd.altTap=true
        else if (key==="aim" || key==="crouch") cmd[key]=!cmd[key]
        if (key==="slot") selectSlot((player().slot+1)%3)
      },options)
      control.addEventListener("pointermove",e=>{
        const touch = fingers.get(e.pointerId)
        if (!active || !touch) return
        if (touch.key==="stick") {
          const box = stick.getBoundingClientRect()
          const x=e.clientX-box.x-box.width/2, y=e.clientY-box.y-box.height/2
          const r = Math.max(37,Math.hypot(x,y)), cmd=current()
          cmd.right=x/r
          cmd.forward=-y/r
          cmd.sprint=-y>40
          node("knob").style.transform = "translate("+(x*37/r)+"px,"+(y*37/r)+"px)"
        } else if (touch.key==="look" || touch.key==="shoot" || (player().slot===2 && touch.key==="aim")) {
          if (inspection?.pointer===e.pointerId) {
            if (Math.hypot(e.clientX-inspection.x,e.clientY-inspection.y)<10) return
            inspection=undefined
          }
          look(e.clientX-touch.x,e.clientY-touch.y)
          touch.x=e.clientX
          touch.y=e.clientY
        }
      },options)
      control.addEventListener("lostpointercapture",e=>{
        const touch = fingers.get(e.pointerId), cmd=current()
        if (touch?.key==="stick") {
          cmd.right=cmd.forward=0
          cmd.sprint=false
          node("knob").style.transform = ""
        }
        if (touch?.key==="shoot") cmd.shoot=false
        if (touch?.key==="board") board=false
        if (touch?.key==="map") map=false
        if (inspection?.pointer===e.pointerId) inspection=undefined
        fingers.delete(e.pointerId)
      },options)
    }
  }
  function pause() {
    active=false
    clear()
    if (document.pointerLockElement===canvas) document.exitPointerLock()
  }
  function resume() {
    active=true
    clear()
    lock()
  }
  function dispose() {
    pause()
    abort.abort()
    mobile.hidden=true
    mobile.replaceChildren()
  }
  return { pause,resume,dispose,syncMelee,showBoard:()=>board,showMap:()=>map,inspecting:()=>keys.has("KeyH") || (!!inspection && performance.now()-inspection.start>=230),active:()=>active }
}
