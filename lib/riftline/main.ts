import { sound } from "./audio"
import { type Match } from "./battle/types"
import { defaultSetup, goals, zones } from "./catalog"
import { meleeWeapon, validMelee } from "./meleeCatalog"
import { type Room, connectRoom } from "./net/room"
import { finishProgress, newFinishes } from "./progress"
import { inspect } from "./render/inspect"
import { meleePreview } from "./render/meleePreview"
import { lineup } from "./render/lineup"
import { createRenderer } from "./render/world"
import { type Session, session } from "./session"
import { career, cleanName, save, settings, updateRecord } from "./storage"
import { dismiss, hasSiteToolbar, node, toast } from "./ui/dom"
import { meleePanel } from "./ui/meleeArmory"
import { gunPanel } from "./ui/armory"
import { helpPanel, labelLobby, lobby, recordsPanel, rulePanel, setupPanel, zonePicture } from "./ui/lobby"
import { labelRole, rolePanel } from "./ui/operators"
import { invitation, roomPanel } from "./ui/room"
import { endPanel, pausePanel, roomStatus } from "./ui/score"

const setup = settings(), audio = sound(setup)
let play:Session|undefined, renderer:ReturnType<typeof createRenderer>|undefined
let room:Room|undefined, disposePreview:(()=>void)|undefined
let cast:ReturnType<typeof lineup>|undefined, role=setup.role, closeUp=false
let melee=setup.melee
let weapon=setup.gun, skin=setup.skin, lastVolume=setup.volume || 58, done=false

function store() {
  save("setup",setup)
  labelLobby(setup)
}
function hidePreview() {
  disposePreview?.()
  disposePreview=undefined
  cast=undefined
}
function disconnect() {
  room?.exit()
  room=undefined
}
function leave() {
  hidePreview()
  disconnect()
  play?.dispose()
  play=undefined
  node("loading").hidden=node("battle").hidden=true
  node("lobby").hidden=false
  done=false
  dismiss()
  audio.update(true)
}
function completed(game:Match,id:number) {
  done=true
  hidePreview()
  const previous=career(), record=updateRecord(previous,game,id)
  save("career",record)
  endPanel(game,id,room,newFinishes(previous,record))
  audio.update(true)
}
function renderError() {
  leave()
  toast("无法启动 3D 场景，请使用支持 WebGL 2 的浏览器并打开硬件加速。")
}
function start() {
  // A background guest may receive the rematch before drawing the final frame.
  play?.settle()
  play?.dispose()
  done=false
  dismiss()
  node("lobby").hidden=true
  node("battle").hidden=false
  node("loading").hidden=false
  const map=room?.rules.map ?? setup.map
  node("loadingImage").setAttribute("style",zonePicture(map))
  node("loading").querySelector("h2")!.textContent=zones[map].name
  node("loading").querySelector("p")!.textContent=zones[map].hint
  audio.update(false)
  audio.reset()
  try {
    renderer ??= createRenderer(node<HTMLCanvasElement>("world"))
    play=session(renderer,setup,room,{ done:completed,action,sound:audio.tick,error:renderError })
  } catch (error) {
    console.error(error)
    renderError()
  }
}
function openGun(selected=setup.gun, selectedSkin=setup.skin) {
  hidePreview()
  weapon=selected
  skin=selectedSkin
  gunPanel(play?{...setup,...play.rules}:setup,weapon,!!play,skin,career())
  try { disposePreview=inspect(node<HTMLCanvasElement>("gun"),weapon,skin) }
  catch { toast("当前设备不支持 3D 预览") }
}
function openMelee(id=setup.melee) {
  if (!validMelee(id)) return
  hidePreview()
  melee=id
  meleePanel(id,setup.melee,!!play,play?.rules.mode??setup.mode)
  try { disposePreview=meleePreview(node<HTMLCanvasElement>("gun"),id) }
  catch { toast("当前设备不支持 3D 预览") }
}
function equipMelee(id:number) {
  if (!validMelee(id)) return
  setup.melee=id
  play?.equipMelee(id)
  store()
}
function openRoles() {
  hidePreview()
  role=setup.role
  closeUp=false
  rolePanel(role)
  try {
    cast=lineup(node<HTMLCanvasElement>("operators"),role,setup.gun,setup.skin)
    disposePreview=cast.dispose
  } catch { toast("当前设备不支持 3D 预览") }
}
function pause(showMenu=true) {
  if (!play || done) return
  play.pause()
  if (!room) audio.pause()
  if (showMenu && play.loaded) pausePanel({...setup,...play.rules},!!room)
}
function connect(code="",team=0) {
  disconnect()
  room=connectRoom(setup,{
    change:()=>{
      if (!play) roomPanel(room)
      else if (done && room) roomStatus(room)
    },
    start,
    end:msg=>{
      if (done) return
      leave()
      toast(msg)
    }
  },code,team)
  roomPanel(room)
  room.open()
}
function saveSettings() {
  setup.nickname=cleanName(node<HTMLInputElement>("nickname").value)
  setup.volume=Number(node<HTMLInputElement>("volume").value)
  setup.sensitivity=Number(node<HTMLInputElement>("sensitivity").value)
  setup.music=node<HTMLInputElement>("music").checked
  setup.ambient=node<HTMLInputElement>("ambient").checked
  setup.voice=node<HTMLInputElement>("voice").checked
  setup.replay=node<HTMLInputElement>("replay").checked
  setup.color=node<HTMLSelectElement>("color").selectedIndex
  setup.quality=node<HTMLSelectElement>("quality").selectedIndex
  if (setup.volume) lastVolume=setup.volume
  store()
  audio.update(!play)
  action("close")
  if (play) toast(room ? "画质将在下一局生效，重新进房后更新呼号" : "已保存，画质与呼号在下一局生效")
}
function action(name:string,value=0) {
  switch (name) {
    case "home": case "close":
      hidePreview()
      if (play) pause()
      else dismiss()
      break
    case "start": case "online": start(); break
    case "again": case "next":
      if (room) room.rematch(name==="next")
      else {
        if (name==="next") { setup.map=(setup.map+1)%zones.length; store() }
        start()
      }
      break
    case "pause": pause(); break
    case "resume": dismiss(); play?.resume(); break
    case "leave": leave(); break
    case "settings": setupPanel(setup); break
    case "reset": setupPanel(defaultSetup); break
    case "save": saveSettings(); break
    case "help": helpPanel(); break
    case "records": recordsPanel(career(),setup.nickname); break
    case "operators": openRoles(); break
    case "role":
      role=value
      cast?.select(role)
      labelRole(role,setup.role,closeUp)
      break
    case "focusRole":
      closeUp=!closeUp
      cast?.focus(closeUp)
      labelRole(role,setup.role,closeUp)
      break
    case "equipRole":
      setup.role=role
      store()
      action("close")
      break
    case "armory":
      if (play?.rules.mode===1) return toast("本局使用固定武器")
      pause(false)
      if ((play?.rules.mode??setup.mode)===2) openMelee()
      else openGun()
      break
    case "meleeArmory": openMelee(); break
    case "weaponGroup":
      if (value===1) openMelee()
      else openGun()
      break
    case "melee": openMelee(value); break
    case "quickMelee": equipMelee(value); rulePanel(setup); break
    case "equipMelee": {
      const changed=melee!==setup.melee
      equipMelee(melee)
      hidePreview()
      if (play) {
        action("resume")
        if (changed) toast(play.rules.mode===2?"已选择近战武器，下次复活时装备":"已装备"+meleeWeapon(melee).name+"，按 3 或点切枪切换")
      } else dismiss()
      break
    }
    case "weapon": openGun(value,skin); break
    case "skin": if (!play) openGun(weapon,value); break
    case "equip":
      if (!finishProgress(skin,career()).unlocked) return
      setup.skin=skin
      setup.gun=weapon
      play?.equip(weapon)
      store()
      action("close")
      break
    case "map": setup.map=value; store(); break
    case "random": setup.map=(setup.map+1+Math.floor(Math.random()*(zones.length-1)))%zones.length; store(); break
    case "rules": case "level": case "goal": rulePanel(setup); break
    case "mode": setup.mode=value; store(); rulePanel(setup); break
    case "difficulty": setup.level=value; store(); rulePanel(setup); break
    case "target": setup.goal=goals[value]; store(); rulePanel(setup); break
    case "fullscreen":
      if (document.fullscreenElement) void document.exitFullscreen()
      else if (document.fullscreenEnabled) document.documentElement.requestFullscreen().catch(()=>toast("浏览器未允许全屏"))
      else toast("此浏览器不支持全屏")
      break
    case "sound":
      setup.volume=setup.volume?0:lastVolume
      audio.update(!play)
      store()
      break
    case "room": roomPanel(); break
    case "host": connect(); break
    case "join": {
      const {code,team}=invitation()
      if (/^\d{6}$/.test(code)) connect(code,team)
      else toast("请输入 6 位数字房间号")
      break
    }
    case "copy":
      if (room) navigator.clipboard?.writeText(room.code).then(()=>toast("房间号已复制")).catch(()=>toast("请手动复制房间号"))
      break
    case "disconnect": disconnect(); dismiss(); break
  }
}
if (hasSiteToolbar) document.documentElement.classList.add("hosted")
lobby()
labelLobby(setup)
document.addEventListener("click",e=>{
  const target=(e.target as Element).closest<HTMLElement>("[data-action]")
  if (!target) return
  audio.unlock()
  action(target.dataset.action!,Number(target.dataset.value))
  audio.click()
})
document.addEventListener("keydown",e=>{
  if (e.repeat || e.defaultPrevented) return
  if (e.code==="Escape" && !node("modal").hidden) {
    const exit=node("panel").querySelector<HTMLButtonElement>(".panelTitle > button")
    if (exit?.dataset.action!=="resume") exit?.click()
    return
  }
  if (e.code==="Enter" && !play && node("modal").hidden && document.activeElement===document.body) {
    audio.unlock()
    start()
  }
})
node("world").addEventListener("webglcontextlost",e=>{
  e.preventDefault()
  leave()
  toast("显卡连接中断，请刷新页面后重新进入")
})
