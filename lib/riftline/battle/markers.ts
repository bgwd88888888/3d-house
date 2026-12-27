import { along, clamp, direction, distance, origin, trace } from "./geometry"
import type { Event, Fighter, Match } from "./types"

const lifetime=5.5

export function currentMarker(game:Match,team:number) {
  const mark=game.markers[team]
  return mark && mark.until>game.time ? mark : undefined
}

export function receiveMarker(game:Match,e:Event) {
  const team=game.fighters[e.from].team
  if (!e.pos) return
  const helpers=game.fighters.filter(q=>q.team===team && q.hp && !q.human && game.brains[q.id].target<0)
    .sort((a,b)=>distance(a,e.pos!)-distance(b,e.pos!)).slice(0,2)
  game.markers[team]={pos:e.pos,from:e.from,until:game.time+lifetime,enemy:e.target!==undefined,helpers:helpers.map(q=>q.id)}
  for (const bot of helpers) game.brains[bot.id].decision=0
}

export function markAim(game:Match,p:Fighter) {
  const current=currentMarker(game,p.team)
  if (current && current.until>game.time+lifetime-1.2) return
  const eye=origin(p), ray=direction(p.yaw,p.pitch+p.recoil)
  const hit=trace(eye,ray,p.team,game.fighters,game.map.solids)
  const pos=along(eye,ray,Math.max(0,Math.min(43,hit.t)-.08))
  pos.x=clamp(pos.x,-game.map.w/2,game.map.w/2)
  pos.z=clamp(pos.z,-game.map.d/2,game.map.d/2)
  pos.y=clamp(pos.y,.14,3.8)
  const target=hit.t<=43 && !hit.victim?.shield ? hit.victim?.id : undefined
  const event:Event={type:"ping",from:p.id,pos,target}
  receiveMarker(game,event)
  game.events.push(event)
}
