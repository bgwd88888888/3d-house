import { g, movePilot, tickClock } from '../flight.mjs'
import { updateEffects } from './effects.mjs'
import { updateHazards } from './hazards.mjs'
import { betweenFights, updateDrops, updateSpecial } from './supplies.mjs'
import { updateGround, updateWaves } from './waves.mjs'
import { updateShots, updateStrike } from './weapons.mjs'

export function step(dt) {
  tickClock(dt,true)
  g.elapsed+=dt
  if(!betweenFights()) {
    g.magnet=Math.max(0,g.magnet-dt)
    g.boost=Math.max(0,g.boost-dt)
    if((g.comboTime-=dt)<=0) g.combo=0
  }
  g.invincible=Math.max(0,g.invincible-dt)
  updateWaves(dt)
  movePilot(dt)
  updateSpecial(dt)
  updateGround(dt)
  updateStrike(dt)
  if(g.cleared<=0) updateShots(dt)
  updateHazards(dt)
  if(!g.life) return
  updateDrops(dt)
  updateEffects(dt)
}
