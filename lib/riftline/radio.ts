import type { Match } from "./battle/types"

const cues = {
  start:[.12,.84], first:[1.54,2.64], precision:[3.34,4.47],
  double:[5.24,6.39], triple:[7.12,8.43], fourth:[9.15,10.47], streak:[11.22,12.62],
  five:[13.27,14.53], last:[15.29,16.51], won:[17.2,18.74], lost:[19.46,20.74],
  draw:[21.5,22.47], grenade:[23.39,24.54]
} as const

const streaks = ["first","double","triple","fourth","streak"] as const
export function announcement(game: Match, id: number, previous: number) {
  const player=game.fighters[id], team=player.team
  const score=game.score[team], gap=game.rules.goal-score
  if (game.finished) {
    const lead=score-game.score[1-team]
    return lead>0 ? "won" : lead<0 ? "lost" : "draw"
  }
  const kill=game.events.find(e=>e.type==="kill" && e.from===id)
  if (kill && player.streak>=2 && player.streak<=5) return streaks[player.streak-1]
  if (gap===1 && score>previous) return "last"
  if (kill && player.kills===1) return "first"
  if (kill?.head) return "precision"
  if (gap===5 && score>previous) return "five"
  if (game.events.some(e=>e.type==="throw" && e.from===id)) return "grenade"
  if (previous===-1 && game.time<2) return "start"
}

export function radio() {
  let active: AudioBufferSourceNode|undefined, previous=-1
  function reset() {
    previous=-1
    active?.stop()
    active=undefined
  }
  function tick(ctx: AudioContext, bus: AudioNode, buffer: AudioBuffer, game: Match, id: number) {
    const line=announcement(game,id,previous)
    previous=game.score[game.fighters[id].team]
    if (!line || (active && (line==="grenade" || line==="five"))) return
    const [from,to]=cues[line]
    active?.stop()
    const clip=ctx.createBufferSource()
    clip.buffer=buffer
    clip.playbackRate.value=.96
    clip.onended=()=>{ if (active===clip) active=undefined }
    clip.connect(bus)
    clip.start(ctx.currentTime+.045,from,to-from)
    active=clip
  }
  return { tick,reset }
}
