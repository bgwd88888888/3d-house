import { bossY, clamp, clampPilot, equipment, items, newSpecial, planeLine, rangeScale, waveRules } from './rules.mjs'

export let H=820, time=0, scroll=0
export const pilotY=()=>planeLine(H)
export const keys=new Set()
export let g=newGame(0)

export function newGame(rank,rush=false) {
  const wave=rush?5:1
  const start=rush ? Object.fromEntries(equipment.map(id=>[id,items[id][2]])) : {}
  return {
    rank,rush,wave,rules:waveRules(wave,rank,rush),
    elapsed:0, waveTime:0, spawn:.26, waveSpawn:0, heavy:3.5, boss:null, warning:0, cleared:0,
    score:0, kills:0, combo:0, peak:0, comboTime:0, energy:rush?100:0, strike:0, blasts:0, shake:0, flash:0,
    x:240, target:240, bank:0, invincible:0, fire:0, rocketTime:0, life:rush?5:3,
    speed:0, power:0, multi:0, rocket:0, wing:0, shield:rush?1:0, magnet:0, ...start,
    special:newSpecial(), grazes:0, groundKills:0, ground:null, groundSpawn:6,
    beams:[], explosions:[], hit:0, boost:0, evolution:0, won:false,
    largeKills:0, enemies:[], shots:[], missiles:[], drops:[], sparks:[], labels:[]
  }
}
export function loadFlight(state,clock=0,distance=0) {
  g=state
  g.boss=g.enemies.find(e=>e.type===5)??null
  g.rules=waveRules(g.wave,g.rank,g.rush)
  time=clock
  scroll=distance
}
export function tickClock(dt,flying) {
  time+=dt
  if(flying) scroll+=dt*(g.strike>0?145:66)
}

// Keep travel times and the projected horizontal point of impact through a resize.
export function resizeFlight(height,previous=H,oldLine=planeLine(previous)) {
  H=height
  const line=pilotY()
  if(line===oldLine) return
  const ratio=line/oldLine
  const shotRatio=rangeScale(height)/rangeScale(previous)
  for(const list of [g.enemies,g.shots,g.drops,g.missiles,g.sparks,g.labels,g.explosions,g.special.arcs]) {
    for(const a of list) a.y*=ratio
  }
  if(g.ground) g.ground.y*=ratio
  for(const e of g.enemies) {
    e.speed*=height/previous
    if(e===g.boss) e.y=Math.min(e.y,bossY)
  }
  for(const m of g.missiles) m.vy*=ratio
  for(const s of g.shots) s.vy*=shotRatio
}

export function movePilot(dt) {
  const dir=Number(keys.has('ArrowRight')||keys.has('KeyD'))-Number(keys.has('ArrowLeft')||keys.has('KeyA'))
  if(dir) g.target=clampPilot(g.x+dir*435*dt)
  const dx=clamp(g.target-g.x,-890*dt,890*dt)
  g.x+=dx
  g.bank+=(clamp(dx/(320*dt),-1,1)-g.bank)*Math.min(1,dt*12)
}
