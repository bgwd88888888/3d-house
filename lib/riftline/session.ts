import type { WebGLRenderer } from "three"
import type { Setup } from "./catalog"
import { createMatch, advance, tick } from "./battle/simulation"
import type { Match } from "./battle/types"
import { controls, type Action } from "./controls"
import { killReplay, type Replay } from "./replay"
import { guestView } from "./net/view"
import type { Room } from "./net/room"
import { createWorld } from "./render/world"
import { node } from "./ui/dom"
import { hud } from "./ui/hud"
import { showBoard } from "./ui/score"

type Callbacks = {
  done:(game:Match,id:number)=>void
  sound:(game:Match,id:number,replay?:Replay)=>void
  action:(cmd:Action)=>void
  error:()=>void
}
export type Session = ReturnType<typeof session>
export function session(renderer:WebGLRenderer, setup:Setup, room:Room|undefined, cb:Callbacks) {
  const id = room?.id ?? 0, guest = room && !room.host
  const game = createMatch(room?.rules ?? setup,setup.gun,setup.nickname)
  const guestCamera=guest ? guestView(game,id) : undefined
  const view=guestCamera?.view ?? game
  const roles:(number|undefined)[]=[]
  if (room) {
    for (const member of room.members) roles[member.id]=member.role
  } else roles[id]=setup.role
  const world = createWorld(renderer,view,setup.quality,setup.skin,roles,id)
  const display = hud(node<HTMLCanvasElement>("hud"),view,setup,id,world.project)
  const input = controls(game,id,setup,cb.action)
  const sample = killReplay(id), stage=node("battle")
  let frame=0, last=0, accumulator=0, stopped=false, loaded=false
  room?.attach(game)
  if (!guest) input.resume()
  function settle() {
    if (stopped || !game.finished) return
    stopped=true
    input.pause()
    showBoard(game,id,false)
    cb.done(game,id)
  }
  function run(now:number) {
    if (stopped) return
    const dt = Math.min(.12,Math.max(0,(now-last)/1000))
    last=now
    if (input.active() || room) {
      if (!guest) {
        accumulator+=dt
        while (accumulator>=tick && !game.finished) {
          advance(game)
          accumulator-=tick
        }
      }
      guestCamera?.update(dt)
      room?.transmit()
      input.syncMelee()
      const replay=sample(view,setup.replay && !game.finished)
      stage.classList.toggle("replaying",!!replay)
      const inspecting=world.draw(replay?.killer ?? id,dt,replay?.frame,!replay && input.inspecting())
      cb.sound(view,id,replay)
      display.decay(dt)
      display.draw(replay,input.showMap(),inspecting)
      showBoard(game,id,input.showBoard())
      game.events.length=0
    }
    if (game.finished) return settle()
    frame=requestAnimationFrame(run)
  }
  world.ready.then(()=>{
    if (stopped) return
    guestCamera?.update(tick)
    world.draw(id,tick)
    display.draw()
    node("loading").hidden=true
    loaded=true
    if (guest || !input.active()) cb.action("pause")
    last=performance.now()
    frame=requestAnimationFrame(run)
  }).catch(()=>{if (!stopped) cb.error()})
  function pause() {
    input.pause()
    showBoard(game,id,false)
  }
  function dispose() {
    stopped=true
    cancelAnimationFrame(frame)
    stage.classList.remove("replaying")
    input.dispose()
    world.dispose()
  }
  function equip(gun:number) {
    game.fighters[id].nextGun=gun
  }
  function equipMelee(melee:number) {
    game.fighters[id].nextMelee=melee
  }
  return { pause, resume:input.resume, dispose, settle, equip, equipMelee, active:input.active, get loaded(){return loaded}, rules:game.rules }
}
