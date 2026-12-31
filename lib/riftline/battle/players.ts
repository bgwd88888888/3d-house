import { equipped, names, weapons, secondary } from "../catalog"
import { validMelee } from "../meleeCatalog"
import type { Fighter, Match } from "./types"
import { distance, origin, visible } from "./geometry"

export function brain() {
  return { target: -1, waypoint: -1, decision: 0, burst: 0, reaction: 0, strafe: 0, sight: 0 }
}

export function equipBlade(p:Fighter) {
  p.melee=p.nextMelee=validMelee(p.nextMelee) ? p.nextMelee : 0
  p.knifeSide=0
  p.knifeHeavy=false
}

export function arm(p: Fighter, mode:number) {
  p.primary = mode===1 ? 3 : p.nextGun
  p.slot = mode===2 ? 2 : 0
  p.gun = equipped(p.slot,p.primary)
  p.frag = !mode
  if (mode!==1) equipBlade(p)
  if (mode===2) {
    p.guard=p.guardCooldown=p.parryFlash=0
    p.parries??=0
    p.backstabs??=0
  }
  const cap = weapons[p.primary].cap
  p.clips = [cap, weapons[secondary].cap]
  p.reserves = [cap*4, weapons[secondary].cap*4]
  p.cooldown = .23
  p.recoil = p.reload = p.heat = p.flash = 0
}

export function fighter(id: number, gun: number, human: boolean): Fighter {
  return {
    id, name: names[id], team: id < 5 ? 0 : 1, human,
    x: 0, y: 0, z: 0, vy: 0, speed: 0, yaw: 0, pitch: 0, aim: false, crouch: false, sprint: false, grounded: true,
    hp: 0, shield: 0, dead: 0, lastHit: 0, killer: -1, streak: 0,
    primary: gun, nextGun: gun, gun, slot: 0, clips: [], reserves: [], frag: true, cooldown: 0, heat: 0, recoil: 0, reload: 0, flash: 0,
    kills: 0, deaths: 0, assists: 0, heads: 0, shots: 0, hits: 0, best: 0
  }
}

export const openingShield=3

export function spawn(game: Match, p: Fighter, initial = false) {
  const sign = p.team ? -1 : 1
  const { w, d, solids } = game.map
  const points = [game.map.index === 2 ? -.158 : game.map.index === 3 ? -.095 : 0, -.28, .28, .13, game.map.index===2 || game.map.index===3 ? 0 : -.13, -.4, .4].map(k =>
    ({ x: k*w*sign, y: 0, z: (d/2 - 2.5)*sign }))
  function safety(pos: typeof points[number]) {
    let rank = 0
    for (const other of game.fighters) {
      if (!other.hp || other.id === p.id) continue
      const dist = distance(other, pos)
      if (dist < 2) rank -= 160
      if (other.team !== p.team) {
        rank += Math.min(dist, 14)
        if (visible(origin(other), { ...pos, y: 1.5 }, solids)) rank -= 12
      }
    }
    return rank + game.random()*2
  }
  const point = initial ? points[p.id%5] : points.map(pos => ({ pos, value: safety(pos) })).sort((a,b) => b.value-a.value)[0].pos
  Object.assign(p, point)
  p.hp = 100
  p.vy = p.speed = p.dead = p.lastHit = p.pitch = p.streak = 0
  p.crouch = p.aim = p.sprint = false
  p.grounded = true
  p.shield = initial ? (p.human ? openingShield : 1.2) : 2
  p.yaw = (p.team ? Math.PI : 0) - sign*point.x*.016
  game.inputs[p.id].yaw = p.yaw
  game.inputs[p.id].pitch = 0
  game.credit[p.id].fill(-10)
  game.brains[p.id] = brain()
  game.knifeQueue[p.id]=undefined
  game.shoves[p.id]=undefined
  arm(p,game.rules.mode)
  if (!initial) game.events.push({ type: "spawn", from: p.id })
}
