import { guardDelay, guardWindow, knifeTarget, knifeTiming } from "../battle/melee"
import { meleeWeapon } from "../meleeCatalog"
import type { Fighter, Match } from "../battle/types"
import type { lettering } from "./instruments"

type Text=ReturnType<typeof lettering>
const amber="#ffad52", ice="#83e8ff", mint="#6dffcc"

export function knifeGauge(c:CanvasRenderingContext2D,text:Text,p:Fighter,touch:boolean,guard:boolean) {
  const {light,heavy}=meleeWeapon(p.melee)
  text(touch?light.label+"　/　"+heavy.label:"左键"+light.label+"　右键"+heavy.label,-14,guard?-8:5,13,"#f3f7fc","right")
  if (!guard) return
  const cooldown=p.guardCooldown??0
  const available=cooldown<.001
  const color=available ? ice : "#c2cfde"
  const label=(touch?"":"R  ")+"格挡"+(available ? "" : "  "+(Math.ceil(cooldown*10)/10).toFixed(1)+"s")
  text(label,-14,12,14,color,"right")
  c.fillStyle="#567086"
  c.fillRect(-130,24,116,3)
  c.fillStyle=color
  c.fillRect(-130,24,116*(1-cooldown/guardDelay),3)
}

export function knifeFocus(game:Match,p:Fighter) {
  const nearby=knifeTarget(p,game.fighters,game.map.solids,false)
  const contact=nearby??knifeTarget(p,game.fighters,game.map.solids,true)
  if (!contact) return ""
  if (contact.blocked) return "对方格挡"
  if (contact.backstab) return "背刺"
  if (contact.head) return "爆头"
  return knifeTiming(!nearby,p.melee).label
}

export function knifeColor(focus:string,guard=0) {
  if (guard) return ice
  if (focus==="爆头") return "#ffd372"
  if (focus==="对方格挡") return "#ff766a"
  return focus==="背刺" ? mint : focus ? amber : "#f5fbff"
}

export function knifeArc(c:CanvasRenderingContext2D,p:Fighter) {
  const guard=p.guard??0, heavy=!!p.knifeHeavy
  if (!guard && !p.flash) return
  c.shadowColor="#03161d"
  c.shadowBlur=3
  c.lineCap="round"
  c.lineWidth=2
  const {windup,recovery}=knifeTiming(heavy,p.melee)
  const wind=p.flash>recovery
  const amount=guard ? guard/guardWindow : wind ? 1-(p.flash-recovery)/windup : p.flash/recovery
  const mid=guard ? -Math.PI/2 : Math.PI/2
  c.beginPath()
  c.arc(0,0,20,mid-amount,mid+amount)
  c.strokeStyle=guard ? ice : wind ? amber : "#dce9f7ae"
  c.stroke()
}
