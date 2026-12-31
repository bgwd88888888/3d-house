import type { Event, Fighter, Frag, Frame, Point } from "../battle/types"
import { blade, duration, equipped, goals, levels, modes, roleCount, type Rules, secondary, zones } from "../catalog"
import { validMelee } from "../meleeCatalog"
import type { Roster, Snapshot } from "./protocol"

const integer = (n:number, max:number) => Number.isInteger(n) && n>=0 && n<=max
const slot = (n:number) => integer(n,9)
export const validGun = (n:number) => integer(n,secondary-1)
export const validRole = (n:unknown):n is number => typeof n==="number" && integer(n,roleCount-1)
const optionalMelee = (n:unknown) => n===undefined || validMelee(n)

export function validRules(rules:Rules) {
  return !!rules && integer(rules.mode,modes.length-1) && goals.includes(rules.goal) && integer(rules.level,levels.length-1) && integer(rules.map,zones.length-1)
}
export function validRoster(packet:Roster) {
  const { rules, members, id } = packet
  if (!validRules(rules) || !slot(id) || !id || !Array.isArray(members) || members.length>10) return false
  const used = new Set<number>()
  for (const m of members) {
    if (!m || !slot(m.id) || used.has(m.id) || !validGun(m.gun) || !optionalMelee(m.melee)) return false
    if (m.role!==undefined && !validRole(m.role)) return false
    used.add(m.id)
  }
  return used.has(0) && used.has(id)
}

const point = (p?:Point) => !!p && [p.x,p.y,p.z].every(n=>Number.isFinite(n) && Math.abs(n)<256)
const ammo = (a:number[]) => Array.isArray(a) && a.length===2 && a.every(n=>integer(n,200))
function validFighter(p:Fighter,id:number) {
  return !!p && p.id===id && p.team===(id<5?0:1) && point(p) &&
    validGun(p.nextGun) && validGun(p.primary) && integer(p.slot,2) && p.gun===equipped(p.slot,p.primary) &&
    optionalMelee(p.melee) && optionalMelee(p.nextMelee) &&
    (p.knifeHeavy===undefined || typeof p.knifeHeavy==="boolean") &&
    (p.knifeSide===undefined || p.knifeSide===-1 || integer(p.knifeSide,1)) &&
    [p.guard,p.guardCooldown,p.parryFlash].every(t=>t===undefined || (Number.isFinite(t) && t>=0 && t<=2)) &&
    [p.parries,p.backstabs].every(v=>v===undefined || integer(v,20000)) &&
    ammo(p.clips) && ammo(p.reserves) && (p.killer===-1 || slot(p.killer)) &&
    [p.human,p.aim,p.grounded,p.crouch,p.sprint,p.frag].every(b=>typeof b==="boolean") &&
    [p.hp,p.vy,p.speed,p.yaw,p.pitch,p.shield,p.dead,p.lastHit,p.cooldown,p.heat,p.recoil,p.reload,p.flash]
      .every(n=>Number.isFinite(n) && Math.abs(n)<1e6) && p.hp>=0 && p.hp<=100 &&
    [p.kills,p.deaths,p.heads,p.hits,p.shots,p.assists,p.streak,p.best].every(n=>integer(n,20000))
}
function validFrag(g:Frag) {
  return point(g) && slot(g.owner) && point(g.v) && Number.isFinite(g.life)
}
export function validEvent(e:Event) {
  if (!e || !slot(e.from) || (e.target!==undefined && !slot(e.target)) || !optionalMelee(e.melee)) return false
  switch (e.type) {
    case "hit": return e.target!==undefined && Number.isFinite(e.value)
    case "kill": return e.target!==undefined && (e.backstab===undefined || typeof e.backstab==="boolean") && (e.weapon===-1 || integer(e.weapon!,blade))
    case "shot": return point(e.pos) && integer(e.weapon!,secondary)
    case "ping": case "bounce": case "blast": return point(e.pos)
    case "slash": return typeof e.heavy==="boolean" && (e.side===undefined || e.side===1 || e.side===-1)
    case "parry": return e.target!==undefined && point(e.pos)
    case "throw": case "spawn": case "reload": case "swap": return true
    default: return false
  }
}
export function validFrame(frame:Snapshot, previous:Frame, goal:number) {
  return !previous.finished && typeof frame.finished==="boolean" && Number.isFinite(frame.time) &&
    frame.time>=previous.time && frame.time<=duration(goal)+.1 &&
    Array.isArray(frame.fighters) && frame.fighters.length===10 && frame.fighters.every(validFighter) &&
    Array.isArray(frame.frags) && frame.frags.length<=10 && frame.frags.every(validFrag) &&
    Array.isArray(frame.score) && frame.score.length===2 && frame.score.every(n=>integer(n,goal)) &&
    Array.isArray(frame.events) && frame.events.length<=512
}
