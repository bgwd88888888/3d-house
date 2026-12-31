import { angle, bearing, clamp, distance, origin, visible } from "./geometry"
import { coverForReload } from "./cover"
import { knifeDecision } from "./knifeBots"
import { currentMarker } from "./markers"
import { idle, type Fighter, type Input, type Match, type Point } from "./types"

function chooseTarget(game: Match, bot: Fighter) {
  let target = -1, best = Infinity
  const a = origin(bot)
  for (const enemy of game.fighters) {
    if (bot.team === enemy.team || !enemy.hp || enemy.shield) continue
    const d = distance(bot, enemy)
    if (d > 43) continue
    const b = origin(enemy)
    const heard = game.time-game.credit[bot.id][enemy.id]<1.4 || enemy.heat>.01 || (!enemy.crouch && enemy.speed>2 && d<(enemy.sprint ? 12 : 7))
    if (!heard && d>2.2 && Math.abs(angle(bearing(a,b).yaw-bot.yaw))>1.35+game.rules.level*.12) continue
    if (!visible(a, b, game.map.solids)) continue
    const score = d * (enemy.id === game.brains[bot.id].target ? .65 : 1)
    if (score < best) {
      target = enemy.id
      best = score
    }
  }
  return target
}

function objective(game: Match, bot: Fighter): Point {
  const mark=currentMarker(game,bot.team)
  if (mark?.helpers.includes(bot.id) && distance(bot,mark.pos)>1.9) return mark.pos
  const lane = [0, -.36, .35, .15, -.2][bot.id%5]
  const sign = bot.team ? -1 : 1
  const advance = sign*bot.z
  if (advance > 3) return { x: lane * game.map.w, y: 0, z: -sign*6 }
  const enemies = game.fighters.filter(p => p.team !== bot.team && p.hp && !p.shield)
  return enemies.sort((a,b) => distance(a, bot)-distance(b,bot))[0] || { x: lane*game.map.w, z: 0, y: 0 }
}

function walkToward(p:Fighter,cmd:Input,point:Point) {
  const heading=bearing(p,point).yaw-p.yaw
  cmd.forward=Math.cos(heading)
  cmd.right=Math.sin(heading)
}

function approach(game:Match,p:Fighter,cmd:Input,target?:Point) {
  const brain=game.brains[p.id]
  if (brain.decision <= 0 || brain.waypoint < 0 || distance(p, game.nav.center(brain.waypoint)) < .34) {
    brain.waypoint = game.nav.route(p,target ?? objective(game,p),7)
    brain.decision = target ? .21 : .38
  }
  const focus = game.nav.center(brain.waypoint)
  focus.y = origin(p).y
  walkToward(p,cmd,focus)
  cmd.sprint = p.slot===2 || Math.abs(p.z)>game.map.d*.27
  return focus
}

export function decide(game: Match, p: Fighter, dt: number) {
  if (game.rules.mode===2) return knifeDecision(game,p,dt)
  const brain = game.brains[p.id], cmd = idle()
  const level = game.rules.level
  brain.decision -= dt
  brain.reaction -= dt
  brain.sight -= dt
  brain.burst -= dt
  if (brain.sight <= 0) {
    brain.sight = .085 + game.random()*.06
    const target = chooseTarget(game, p)
    if (target !== brain.target) {
      brain.target = target
      brain.reaction = [.58, .34, .2][level] + game.random()*.24
      brain.decision = 0
    }
  }
  const enemy = game.fighters[brain.target]
  if (!p.reload) brain.cover=undefined
  else if (level && enemy?.hp && brain.cover===undefined) brain.cover=coverForReload(p,enemy,game.map)
  let focus: Point
  if (brain.cover) {
    const {pos,crouch,watch}=brain.cover
    const remaining=distance(p,pos)
    if (remaining>.09) walkToward(p,cmd,pos)
    cmd.crouch=crouch && remaining<.62
    focus=watch
    brain.decision=0
  } else if (enemy?.hp && p.slot===2) {
    const range=distance(p,enemy)
    if (range>2.03) focus=approach(game,p,cmd,enemy)
    else {
      focus=origin(enemy)
      focus.y-=.22
      cmd.forward=range<1.17 ? -.36 : .22
      cmd.right=p.id%2 ? .43 : -.43
      if (brain.reaction<=0 && !p.cooldown) {
        cmd.altTap=enemy.hp>56 && game.random()<[.15,.44,.72][level]
        cmd.tap=!cmd.altTap
      }
    }
  } else if (enemy?.hp) {
    focus = origin(enemy)
    const body = { ...focus, y: focus.y - .38 }
    if (visible(origin(p), body, game.map.solids)) focus = body
    if (brain.decision <= 0) {
      brain.decision = .38 + game.random()*.65
      brain.strafe = game.random() < .5 ? -.72 : .72
    }
    const range = distance(p, enemy)
    cmd.forward = range > (p.gun === 4 ? 5 : p.gun === 3 ? 28 : 14) ? .64 : range < 4 ? -.48 : 0
    cmd.right = brain.strafe
    if (p.reload) cmd.forward=-.58
    cmd.aim = range > 10
    if (brain.burst < -.55) brain.burst = .13 + game.random()*.28
    cmd.shoot = brain.reaction <= 0 && brain.burst <= 0
    if (p.id%5===3 && p.frag && !p.reload && range>17 && range<26 && brain.reaction<=0) {
      cmd.grenade=true
      focus.y=origin(p).y+(range-24)*.39
    }
  } else {
    focus=approach(game,p,cmd)
    cmd.reload = p.slot!==2 && p.clips[p.slot] < (p.gun === 3 ? 3 : 6)
  }
  const facing = bearing(origin(p), focus)
  const turn = angle(facing.yaw - p.yaw)
  cmd.yaw = p.yaw + clamp(turn, -dt*7, dt*7)
  cmd.pitch = p.pitch + clamp(facing.pitch - p.pitch, -dt*4, dt*4)
  if (Math.abs(turn) > .09 || Math.abs(facing.pitch - cmd.pitch) > .07) cmd.shoot = cmd.grenade = false
  if (Math.abs(turn) > .48) cmd.tap=cmd.altTap=false
  if (p.slot===0 && !p.clips[p.slot] && !p.reserves[p.slot]) cmd.slot = 1
  return cmd
}
