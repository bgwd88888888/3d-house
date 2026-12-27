import { blade, equipped, weapons } from "../catalog"
import { along, clamp, direction, origin, trace, visible } from "./geometry"
import type { Fighter, Input, Match, Point } from "./types"

export function applyHit(game: Match, attacker: Fighter, p: Fighter, damage: number, head: boolean, pos: Point, weapon: number) {
  if (!p.hp || p.shield || game.finished) return
  const value = Math.min(p.hp, Math.max(1, Math.round(damage)))
  p.hp -= value
  p.lastHit = 0
  game.credit[p.id][attacker.id] = game.time
  game.events.push({ type: "hit", from: attacker.id, target: p.id, value, head, pos })
  if (p.hp > 0) return
  p.deaths++
  p.dead = 2.6
  p.killer = attacker.id
  p.reload = p.flash = 0
  p.aim = false
  attacker.kills++
  attacker.streak++
  attacker.best = Math.max(attacker.best, attacker.streak)
  if (head) attacker.heads++
  for (const a of game.fighters) {
    if (a.id !== attacker.id && game.credit[p.id][a.id] >= game.time - 6) a.assists++
  }
  game.events.push({ type: "kill", from: attacker.id, target: p.id, head, weapon })
  game.score[attacker.team]++
  game.finished = game.score[attacker.team] >= game.rules.goal
}

export function spread(p: Fighter, level: number) {
  const w = weapons[p.gun]
  if (!p.human) return (p.gun === 4 ? .044 : 0) + [.078,.048,.028][level] * (p.gun === 3 ? .65 : 1)
  const accuracy = (p.crouch ? .62 : 1)*(p.aim ? (p.gun === 3 ? .007 : .45) : 1)
  return (p.gun === 4 ? w.spread : (w.spread + p.heat*.014)*accuracy)
    + (p.grounded ? p.speed*.00083*(p.aim ? .35 : 1) : .045)
}

function shoot(game: Match, p: Fighter) {
  const w = weapons[p.gun], a = origin(p)
  const level = game.rules.level
  const cone = spread(p, level)
  p.shield = 0
  p.cooldown = w.delay
  p.clips[p.slot]--
  p.heat = Math.min(1, p.heat+.23)
  p.flash = .063
  p.shots++
  let hit = false
  for (let i = 0; i < w.pellets; i++) {
    const theta = game.random()*2*Math.PI
    const offset = Math.sqrt(game.random())*cone
    const v = direction(p.yaw + Math.cos(theta)*offset, p.pitch + p.recoil + Math.sin(theta)*offset)
    const result = trace(a, v, p.team, game.fighters, game.map.solids)
    const { victim, pos, head, t, legs } = result
    if (i === 0) game.events.push({ type: "shot", from: p.id, pos, weapon: p.gun, target: victim?.id })
    if (!victim || victim.shield) continue
    const scale = p.human ? 1 : [.5,.68,.86][level] * (victim.human ? [.8,1,1.08][level] : 1)
    const decay = clamp(1 - (t - w.reach)*.016, .52, 1)
    const damage = w.damage * (head ? w.head : legs ? .77 : 1) * scale * decay
    applyHit(game, p, victim, damage, head, pos, p.gun)
    hit = true
  }
  if (p.human) p.recoil = Math.min(.067,p.recoil+w.kick*(p.aim?.48:.8)*(p.crouch?.66:1))
  if (hit) p.hits++
}

function slash(game: Match, p: Fighter, heavy: boolean) {
  const w=weapons[blade], eye=origin(p), forward=direction(p.yaw,p.pitch)
  p.shield=0
  p.cooldown=heavy ? .92 : w.delay
  p.flash=heavy ? .36 : .22
  game.events.push({type:"slash",from:p.id,heavy})
  let best:number=w.reach, victim:Fighter|undefined, pos=eye
  for(const enemy of game.fighters) {
    if (!enemy.hp || enemy.team===p.team) continue
    const point=origin(enemy)
    point.y-=.22
    const dx=point.x-eye.x,dy=point.y-eye.y,dz=point.z-eye.z
    const range=Math.hypot(dx,dy,dz)
    if (range>best || (dx*forward.x+dy*forward.y+dz*forward.z)<range*(heavy?.79:.57)-.16) continue
    if (!visible(eye,point,game.map.solids)) continue
    victim=enemy
    pos=point
    best=range
  }
  if (victim) applyHit(game,p,victim,heavy?110:w.damage,false,pos,blade)
}

function throwFrag(game: Match, p: Fighter) {
  const a = origin(p)
  const v = direction(p.yaw, clamp(p.pitch+.22, -1.3, 1.4))
  const velocity = along({ x: 0, y: 1.8, z: 0 }, v, 17)
  p.shield = 0
  p.frag = false
  p.cooldown = .55
  game.frags.push({ ...a, life: 1.85, owner: p.id, v: velocity })
  game.events.push({ type: "throw", from: p.id })
}

export function updateWeapon(game: Match, p: Fighter, cmd: Input, dt: number) {
  p.cooldown = Math.max(0, p.cooldown - dt)
  p.recoil *= Math.exp(-dt*9.8)
  p.flash = Math.max(0, p.flash - dt)
  p.heat = Math.max(0, p.heat - dt*1.17)
  if (!game.rules.mode && cmd.slot >= 0 && cmd.slot !== p.slot) {
    p.slot = cmd.slot
    p.gun = equipped(p.slot,p.primary)
    p.aim=false
    p.flash=p.recoil=0
    p.reload = p.heat = 0
    p.cooldown = .25
    game.events.push({ type: "swap", from: p.id })
  }
  const w = weapons[p.gun], s = p.slot
  if (p.reload) {
    p.reload = Math.max(0, p.reload - dt)
    if (!p.reload) {
      const n = Math.min(w.cap - p.clips[s], p.reserves[s])
      if (game.rules.mode!==1) p.reserves[s] -= n
      p.clips[s] += n
    }
    return
  }
  if (cmd.grenade && !p.cooldown && p.frag) return throwFrag(game, p)
  if (s===2) {
    if (!p.cooldown && (cmd.shoot || cmd.tap || cmd.aim || cmd.altTap)) slash(game,p,cmd.aim || cmd.altTap)
    return
  }
  if ((cmd.reload || (!p.clips[s] && !p.cooldown)) && p.clips[s] < w.cap && p.reserves[s]) {
    p.reload = w.reload
    game.events.push({ type: "reload", from: p.id })
  } else if ((cmd.shoot || cmd.tap) && !p.cooldown && p.clips[s]) shoot(game, p)
}
