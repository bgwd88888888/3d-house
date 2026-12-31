import type { Fighter } from "../battle/types"
import { secondary, weapons } from "../catalog"

export type MechanicalCue = "release"|"draw"|"seat"|"lock"|"grip"|"eject"|"close"

// Sample the animation clock. Never leave a chain of delayed sounds scheduled
// after swapping weapons, pausing, or dying.
export function mechanics() {
  let previous=-1,manual=-1,gun=-1
  function reset() {
    previous=manual=gun=-1
  }
  function tick(p:Fighter,shot:boolean):MechanicalCue|undefined {
    if (p.gun!==gun || !p.hp) reset()
    if (!p.hp) return
    gun=p.gun
    if (p.reload) {
      manual=-1
      const t=1-p.reload/weapons[gun].reload
      const last=previous
      previous=t
      if (last<0) return
      if (t>=.934 && last<.934) return "grip"
      if (t>=.79 && last<.79 && !p.clips[p.slot] && (gun===0 || gun===secondary)) return "lock"
      if (t>=.739 && last<.739) return "seat"
      if (t>=.431 && last<.431) return "draw"
      if (t>=.185 && last<.185) return "release"
      return
    }
    previous=-1
    if (shot && (gun===3 || gun===4)) manual=0
    if (manual<0) return
    const elapsed=weapons[gun].delay-p.cooldown
    const last=manual
    manual=elapsed
    if (elapsed>=.09+weapons[gun].delay*.56) {
      manual=-1
      return "close"
    }
    const eject=gun===3 ? .39 : .245
    if (elapsed>=eject && last<eject) return "eject"
  }
  return {tick,reset}
}
