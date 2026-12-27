import type { Fighter, Match } from "./types"

function compare(a:Fighter,b:Fighter) {
  return b.kills-a.kills || b.assists-a.assists || a.deaths-b.deaths || b.heads-a.heads || a.id-b.id
}

export function rankTeam(game:Match,team:number) {
  return game.fighters.filter(p=>p.team===team).sort(compare)
}

export function matchMvp(game:Match) {
  const winner=game.score[0]===game.score[1] ? -1 : Number(game.score[0]<game.score[1])
  const [top]=winner<0 ? [...game.fighters].sort(compare) : rankTeam(game,winner)
  return top.kills ? top : null
}
