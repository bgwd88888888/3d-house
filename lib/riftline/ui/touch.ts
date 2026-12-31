import { meleeWeapon } from "../meleeCatalog"
import { icon } from "./icons"

const buttons=[
  ["shoot","开火","target"],["aim","瞄准","cross"],["slot","切换武器"],
  ["jump","跳跃","jump"],["reload","换弹","reload"],["grenade","手雷","frag"],
  ["crouch","蹲下","crouch"],["board","按住查看战绩"],["ping","队内标点","pin"],["map","按住查看战术地图"]
] as const

function knifeButtons(melee:number) {
  const {light,heavy}=meleeWeapon(melee)
  return {shoot:light.label,aim:heavy.label,reload:"格挡"}
}

// Keep the original button nodes so a swap never loses pointer capture.
export function labelMeleeButtons(pad:HTMLElement,melee:number|undefined,mode:number) {
  const moves=melee===undefined ? undefined : knifeButtons(melee)
  for (const [key,label,symbol] of buttons) {
    if (key!=="shoot" && key!=="aim" && key!=="reload") continue
    const control=pad.querySelector<HTMLElement>('[data-key="'+key+'"]')!
    control.hidden=key==="reload" && mode===0 && !!moves
    if (control.hidden) continue
    const move=moves?.[key]
    control.classList.toggle("knifeMove",!!move)
    control.innerHTML=move??icon(symbol)
    control.setAttribute("aria-label",move??label)
  }
}

export function touchPad(mode:number,melee=0) {
  const moves:Record<string,string>=mode===2 ? knifeButtons(melee) : {}
  return '<div id="stick"><i id="knob"></i></div>'+buttons.map(([key,label,symbol])=>{
    if (mode && (key==="slot" || key==="grenade")) return ""
    const move=moves[key]
    if (move) return '<button class="knifeMove" aria-label="'+move+'" data-key="'+key+'">'+move+'</button>'
    const face=symbol ? icon(symbol) : key==="slot" ? "切枪" : ""
    return '<button aria-label="'+label+'" data-key="'+key+'">'+face+'</button>'
  }).join("")
}
