import { defaultSetup, goals, levels, modes, roleCount, secondary, type Setup, zones } from "./catalog"
import { validMelee } from "./meleeCatalog"
import { finishes, finishProgress } from "./progress"
import type { Match } from "./battle/types"

const emptyRecord = { matches:0,wins:0,kills:0,deaths:0,best:0,heads:0,hits:0,shots:0,assists:0 }
export type Career = typeof emptyRecord
function read(key: string) {
  try { return JSON.parse(localStorage.getItem("riftline.v1."+key) || "{}") || {} }
  catch { return {} }
}
export function save(key: "setup" | "career", obj: Setup | Career) {
  try { localStorage.setItem("riftline.v1."+key, JSON.stringify(obj)) } catch {}
}
export function cleanName(s: unknown) {
  return (typeof s==="string" ? s.replace(/[^\p{L}\p{N}_-]/gu,"").slice(0,10) : "") || "先锋"
}
export function settings(): Setup {
  const src = read("setup")
  const out = {...defaultSetup}
  for (const key of ["map","level","mode","gun","role","volume","sensitivity","quality","color"] as const) {
    const limit = { map:zones.length, level:levels.length, mode:modes.length, gun:secondary, role:roleCount, volume:101, sensitivity:101, quality:3, color:3 }[key]
    if (Number.isInteger(src[key]) && src[key]>=0 && src[key]<limit) out[key] = src[key]
  }
  if (validMelee(src.melee)) out.melee=src.melee
  if (Number.isInteger(src.skin) && finishes[src.skin] && finishProgress(src.skin,career()).unlocked) out.skin=src.skin
  out.nickname = cleanName(src.nickname)
  if (goals.includes(src.goal)) out.goal = src.goal
  out.music = src.music !== false
  out.ambient = src.ambient !== false
  out.voice = src.voice !== false
  out.replay = src.replay !== false
  return out
}
export function career(): Career {
  const record = {...emptyRecord}, src = read("career")
  for(const key of Object.keys(record) as (keyof Career)[])
    if (Number.isInteger(src[key]) && src[key]>=0) record[key] = src[key]
  return record
}
export function result(game: Match, id: number) {
  const team = game.fighters[id].team
  return Math.sign(game.score[team] - game.score[1-team])
}
export function updateRecord(record: Career, game: Match, id: number) {
  const p = game.fighters[id]
  const next = { ...record }
  next.matches++
  if (result(game,id)>0) next.wins++
  next.best = Math.max(next.best,p.best)
  for (const k of ["kills","deaths","heads","hits","shots","assists"] as const) next[k] += p[k]
  return next
}
