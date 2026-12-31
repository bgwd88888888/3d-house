import { duration, type Rules } from "../catalog"
import { meleeWeapons } from "../meleeCatalog"
import { decide } from "./bots"
import { along, distance, origin, visible, wallHit } from "./geometry"
import { buildMap } from "./maps"
import { markAim } from "./markers"
import { move } from "./motion"
import { buildNavigation } from "./navigation"
import { brain, fighter, spawn } from "./players"
import { clearPresses, idle, type Match } from "./types"
import { applyHit, resolveBlade, updateWeapon } from "./weapons"

export function createMatch(rules: Rules & {melee?:number}, gun: number, nickname: string, random = Math.random): Match {
  const map = buildMap(rules.map)
  const fighters = [gun, 0, 2, 1, 3, 0, 0, 2, 1, 3].map((g,i) => fighter(i,g,i===0))
  fighters[0].name = nickname
  if (rules.mode===2) {
    // Seats 1–4 on either team each show a different weapon.
    for (const p of fighters) {
      const seat=p.id%5
      p.nextMelee=seat ? (seat-1)%meleeWeapons.length : 0
    }
  }
  if (rules.mode!==1) fighters[0].nextMelee=rules.melee??0
  const game: Match = {
    rules: { map: rules.map, level: rules.level, goal: rules.goal, mode: rules.mode }, map, fighters, random, nav: buildNavigation(map),
    credit: fighters.map(() => fighters.map(() => -10)), time: 0, score: [0,0],
    finished: false, shoves:[], knifeQueue:[], markers: [], frags: [], events: [], inputs: fighters.map(idle), brains: fighters.map(brain)
  }
  for (const p of fighters) spawn(game, p, true)
  return game
}

function grenades(game: Match, dt: number) {
  for (const g of game.frags) {
    g.life -= dt
    g.v.y -= dt*16
    for (const axis of ["x","z","y"] as const) {
      const delta = { x: 0, y: 0, z: 0 }
      delta[axis] = g.v[axis]*dt
      if (wallHit(g, delta, game.map.solids, 1) < 1) {
        g.v[axis] *= -.45
        if (Math.abs(g.v[axis])>1.25) game.events.push({type:"bounce",from:g.owner,pos:{x:g.x,y:g.y,z:g.z}})
        if (axis === "y") {
          g.v.x *= .85
          g.v.z *= .85
        }
      } else g[axis] += delta[axis]
    }
    if (g.life > 0) continue
    const a = game.fighters[g.owner], pos = along(g, { x: 0, y: 1, z: 0 }, .06)
    game.events.push({ type: "blast", from: a.id, pos })
    for (const p of game.fighters) {
      const body = origin(p)
      body.y -= .55
      const range = Math.hypot(distance(pos, body), pos.y - body.y)
      if (range < 6.5 && p.team !== a.team && visible(pos, body, game.map.solids)) {
        applyHit(game, a, p, 166 - 25*range, false, body, -1)
      }
    }
  }
  game.frags = game.frags.filter(g => g.life > 0)
}

export const tick = 1/60

export function advance(game: Match) {
  if (game.finished) return
  game.time += tick
  let contacts:Match["fighters"]|undefined
  const first = Math.floor(game.time/tick)%game.fighters.length
  for (let i = 0; i < game.fighters.length && !game.finished; i++) {
    const p = game.fighters[(i+first)%game.fighters.length]
    if (!p.hp) {
      clearPresses(game.inputs[p.id])
      p.dead -= tick
      if (p.dead <= 0) spawn(game, p)
      continue
    }
    p.shield = Math.max(0, p.shield - tick)
    p.lastHit += tick
    if (p.lastHit >= 5 && p.hp < 100) p.hp = Math.min(100, p.hp + tick*14)
    const cmd = p.human ? game.inputs[p.id] : decide(game, p, tick)
    move(p, cmd, game.map, tick,game.fighters,game.shoves[p.id])
    if (cmd.ping) markAim(game,p)
    if (updateWeapon(game,p,cmd,tick)) (contacts??=[]).push(p)
    clearPresses(cmd)
  }
  if (contacts) for (const p of contacts) if (p.hp && !game.finished) resolveBlade(game,p)
  if (game.frags.length) grenades(game, tick)
  if (game.time >= duration(game.rules.goal)) game.finished = true
}
