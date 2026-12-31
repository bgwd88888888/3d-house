import type { Event } from "../battle/types"
import { blade, weapons } from "../catalog"
import { meleeWeapon } from "../meleeCatalog"

const ranks=["wolf","eagle","oni","phoenix","dragon"] as const
export const medalDuration=1.6

export function killMedal(e:Event,streak:number,victim:string,heavy=false) {
  const knife=e.weapon===blade ? meleeWeapon(e.melee) : undefined
  const grenade=e.weapon===-1
  const method=e.backstab ? "背刺" : e.head ? "爆头" : knife ? knife[heavy?"heavy":"light"].label : grenade ? "爆破" : "击杀"
  const weapon=knife?.short ?? (grenade ? "手雷" : weapons[e.weapon!]?.name)
  const single=grenade ? "frag" : e.backstab ? "blades" : e.head ? "scope" : knife ? "blades" : "skull"
  const icon=streak>1 ? ranks[Math.min(streak-2,ranks.length-1)] : single
  const title=streak>1 ? streak+" 连杀" : method
  const detail=streak>1 && method!=="击杀" ? method : weapon
  return {icon,title,caption:detail ? detail+"  ·  "+victim : victim,streak} as const
}

export type KillMedal=ReturnType<typeof killMedal>
