import { difficulties, isSpecial, items, loadout, newSpecial, planeLine, sizes, specialInterval } from './rules.mjs'
import { newGame } from './flight.mjs'

export let storageIssue=false
export function read(key) {
  try { return localStorage.getItem('ace-bomber-'+key) }
  catch { storageIssue=true; return null }
}
function readJSON(key) {
  try { return JSON.parse(read(key)) } catch { return null }
}
export function save(key, value) {
  try {
    if(value===null) localStorage.removeItem('ace-bomber-'+key)
    else localStorage.setItem('ace-bomber-'+key,value)
  } catch { storageIssue=true }
}
export const records=difficulties.map(d=>Number(read(d.record))||0)
function readLog(d,i) {
  const log=readJSON('log-'+d.id)
  const valid=row=>row && Number.isFinite(row.score) && row.score>=0
  const rows=key=>Array.isArray(log?.[key]) ? log[key].filter(valid) : []
  const ranking=rows('ranking').slice(0,10)
  if(records[i]>(ranking[0]?.score??0)) ranking.unshift({score:records[i]})
  records[i]=ranking[0]?.score??0
  return {ranking:ranking.slice(0,10),recent:rows('recent').slice(0,30)}
}
export const logs=difficulties.map(readLog)
export function archiveRun(state,restarted) {
  if(state.rush) return
  const level=state.rank
  const {score,wave,kills,peak,elapsed}=state
  const row={score,wave,kills,peak,elapsed:Math.floor(elapsed),date:Date.now(),restarted}
  const log=logs[level], d=difficulties[level]
  log.recent=[row,...log.recent].slice(0,30)
  if(!restarted) {
    log.ranking=[row,...log.ranking].sort((a,b)=>b.score-a.score).slice(0,10)
    records[level]=log.ranking[0].score
    save(d.record,records[level])
  }
  save('log-'+d.id,JSON.stringify(log))
}
const slot=(rank,rush)=>(rush?'rush-':'run-')+difficulties[rank].id
const positioned=a=>Number.isFinite(a?.x) && Number.isFinite(a.y)
function validEnemy(e) {
  if(!Number.isInteger(e.type) || !sizes[e.type] || !(e.max>0) ||
      ![e.health,e.max,e.t,e.speed,e.w,e.aim,e.cooldown,e.home,e.phase].every(Number.isFinite)) return false
  if(!e.pods) return true
  return e.type===5 && Number.isInteger(e.chief) && e.chief>=0 && e.chief<5 && e.podMax>0 &&
    Array.isArray(e.pods) && e.pods.length===2 && e.pods.every(Number.isFinite)
}
function restoreSpecial(s) {
  if(!s || (s.id!==null && !isSpecial(s.id)) || ![s.wait,s.remaining,s.cooldown].every(Number.isFinite)
      || !Array.isArray(s.arcs) || !s.arcs.every(positioned)) return newSpecial()
  s.wait=Math.min(s.wait,specialInterval)
  if(!Number.isInteger(s.misses) || s.misses<0 || s.misses>2) s.misses=0
  return s
}

// The original single-file game used version 1 with a lower flight line.
export function readCheckpoint(rank,rush=false) {
  const data=readJSON(slot(rank,rush))
  const state=data?.state
  if(![1,2].includes(data?.version) || !state || !Number.isFinite(data.height) || data.height<500
    || !Number.isFinite(data.time) || !Number.isFinite(data.scroll) || !!state.rush!==rush) return null
  if(!Number.isInteger(state.wave) || state.wave<1 || !(state.life>0 && state.life<=5) || state.won) return null
  if(rush && (state.wave%5!==0 || state.wave>25)) return null
  const base=newGame(rank,rush)
  if(data.version===1) {
    data.line=data.height-122
    for(const key of ['grazes','groundKills','groundSpawn','hit','boost','evolution','beams']) state[key]=base[key]
  } else data.line=planeLine(data.height)
  state.rank=rank
  state.rush=rush
  for(const [key,value] of Object.entries(base)) {
    if(typeof value==='number' && !Number.isFinite(state[key])) return null
  }
  if(loadout.some(id=>!Number.isInteger(state[id]) || state[id]<0 || state[id]>items[id][2])) return null
  for(const list of [state.enemies,state.shots,state.missiles,state.drops]) {
    if(!Array.isArray(list) || !list.every(positioned)) return null
  }
  if(!state.enemies.every(validEnemy) || state.drops.some(d=>!Object.hasOwn(items,d.id) && !isSpecial(d.id))) return null
  if(!Array.isArray(state.beams) || state.beams.some(b=>!b || ![b.x,b.r,b.delay,b.life].every(Number.isFinite))) return null
  if(state.ground && (!positioned(state.ground) || !Number.isFinite(state.ground.lock))) state.ground=null
  if(state.shots.some(s=>s.special && !isSpecial(s.special))) return null
  state.special=restoreSpecial(state.special)
  state.sparks=[]
  state.explosions=[]
  state.labels=[]
  return data
}
export function saveCheckpoint(flight,height,time,scroll) {
  if(!flight.life || flight.won) return
  const state={...flight,boss:null,sparks:[],explosions:[],labels:[],shake:0,flash:0,hit:0}
  save(slot(flight.rank,flight.rush),JSON.stringify({version:2,height,time,scroll,state}))
}
export function clearCheckpoint(state) {
  save(slot(state.rank,state.rush),null)
}
