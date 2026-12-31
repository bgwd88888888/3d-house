import { angle, clamp } from "./battle/geometry"
import type { Event, Fighter, Match } from "./battle/types"

export type SceneFrame = Pick<Match,"time"|"fighters"|"events"|"frags">
export type Replay = { frame:SceneFrame; killer:number; weapon:number; head:boolean; progress:number }

function capture(game: SceneFrame): SceneFrame {
  return {
    time:game.time, events:game.events.slice(),
    fighters:game.fighters.map(p=>({...p,clips:p.clips.slice(),reserves:p.reserves.slice()})),
    frags:game.frags.map(g=>({...g,v:{...g.v}}))
  }
}

function between(a:Fighter,b:Fighter,t:number) {
  if (!a.hp || a.deaths!==b.deaths) return a
  const flash=a.slot===2 && b.slot===2 && b.flash>0 && a.flash>b.flash ? a.flash+(b.flash-a.flash)*t : a.flash
  return {
    ...a,flash,x:a.x+(b.x-a.x)*t,y:a.y+(b.y-a.y)*t,z:a.z+(b.z-a.z)*t,
    yaw:a.yaw+angle(b.yaw-a.yaw)*t,pitch:a.pitch+(b.pitch-a.pitch)*t
  }
}

function clip(history:SceneFrame[],kill:Event) {
  const end=history.length-1, killer=kill.from
  const stop=history[end].time
  let start=end
  while (start>0 && history[start-1].fighters[killer].hp && stop-history[start-1].time<1.88 &&
    history[start].time-history[start-1].time<.22) start--
  const duration=stop-history[start].time
  if (duration<.44 || !history[end].fighters[killer].hp) return
  let index=start, next=start
  return (remaining:number):Replay=>{
    const progress=clamp((2.38-remaining)/2.13,0,1)
    const time=progress===1 ? stop : history[start].time+progress*duration
    while (index<end && history[index+1].time<=time) index++
    const events:Event[]=[]
    while(next<=index) events.push(...history[next++].events)
    const a=history[index], b=history[index+1]
    const alpha=b ? clamp((time-a.time)/(b.time-a.time),0,1) : 0
    const fighters=b ? a.fighters.map((p,i)=>between(p,b.fighters[i],alpha)) : a.fighters
    return { frame:{time,fighters,events,frags:a.frags}, killer,weapon:kill.weapon!,head:!!kill.head,progress }
  }
}

// The recorded view is local only. The match and its network clock keep advancing.
export function killReplay(id:number) {
  const history:SceneFrame[]=[]
  let playback:ReturnType<typeof clip>
  return function sample(game:SceneFrame,enabled:boolean) {
    const player=game.fighters[id]
    if (!enabled || (playback && player.hp)) {
      history.length=0
      playback=undefined
      if (!enabled) return
    }
    if (player.hp) {
      while(history.length && (game.time-history[0].time>2 || history.length>=144)) history.shift()
      if (!history.length || game.time>history[history.length-1].time+.015 || game.events.length) history.push(capture(game))
      return
    }
    if (!playback && history.length) {
      const kill=game.events.find(e=>e.type==="kill" && e.target===id)
      if (kill) {
        history.push(capture(game))
        playback=clip(history,kill)
      }
      if (!playback) history.length=0
    }
    if (playback && player.dead<=2.38) return playback(player.dead)
  }
}
