import type { Event } from "../battle/types"
import { axe, kukri, meleeWeapon, shovel } from "../meleeCatalog"

type Tone=(freq:number,end:number,volume:number,duration:number,delay?:number,pan?:number,hiss?:boolean,sweepTo?:number)=>void

export function meleeSwing(tone:Tone,e:Event,local:boolean,gain:number,pan:number) {
  const {windup}=meleeWeapon(e.melee)[e.heavy?"heavy":"light"]
  const delay=Math.max(0,windup-(e.heavy?.107:.07))
  const sweep=local && (!e.heavy || e.melee===kukri) ? (e.side??1)*(e.melee===kukri?.72:.42) : 0
  const pitch=e.melee===axe ? .63 : e.melee===shovel ? .76 : e.melee===kukri ? 1.2 : 1
  const length=e.melee===kukri ? .31 : e.heavy ? .25 : .17
  tone((e.heavy?2100:3800)*pitch,330*pitch,gain*.47,length,delay,pan+sweep,true,pan-sweep)
  tone(715*pitch,135,gain*.18,.18,delay+.023,pan,true)
  if (e.melee===shovel) tone(640,480,gain*.043,.16,delay,pan)
}

export function meleeImpact(tone:Tone,id=0) {
  tone(id===axe?178:270,66,.38,.146)
  tone(id===axe?1470:2900,480,.39,.116,.004,0,true)
  if (id===axe) tone(760,90,.42,.14,.028,0,true)
  if (id===kukri) tone(3600,1490,.11,.17,.013)
  if (id===shovel) {
    tone(788,715,.24,.29)
    tone(1492,1320,.1,.24,.009)
  }
}
