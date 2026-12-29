import { g, pilotY } from '../flight.mjs'
import { clamp, equipment, guns, items, pick, rand, TAU, W } from '../rules.mjs'

function chooseDrop(state,type,allowLife=true) {
  const available = id => state[id]<items[id][2]
  const upgrades = guns.filter(available)
  if(type===3 && Math.random()>.65) return null
  if(allowLife && available('life') && Math.random()<(state.life===1?.65:.19)) return 'life'
  const earlyBonus=state.wave<=2 ? upgrades : []
  return pick([...upgrades,...upgrades,...earlyBonus,...['rocket','wing','shield'].filter(available),'magnet','bomb'])
}
function bossRewards(state) {
  if(state.rush) return []
  const weapons=equipment.filter(id=>state[id]<items[id][2])
  const rewards=[weapons.length ? pick(weapons) : chooseDrop(state,5)]
  if(state.wave%5===0) {
    while(rewards.length<3) rewards.push(chooseDrop(state,5,!rewards.includes('life')))
  }
  return rewards
}
export function dropSupply(id,x,y,reward=false) {
  g.drops.push({id,x,y,phase:rand(0,TAU),reward})
}
export function loot(e) {
  g.largeKills++
  const rewards=e.type===5 ? bossRewards(g) : [g.largeKills===1 ? 'multi' : chooseDrop(g,e.type)]
  for (const [i,id] of rewards.entries()) {
    if(!id) continue
    const x=rewards.length===3 ? clamp(e.x,120,W-120)+(i-1)*82 : e.x
    dropSupply(id,x,Math.min(pilotY()-110,e.y),e.type===5)
  }
}
