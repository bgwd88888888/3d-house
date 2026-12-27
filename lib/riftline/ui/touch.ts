import { icon } from "./icons"

const buttons=[
  ["shoot","开火","target"],["aim","瞄准或重击","cross"],["slot","切换武器"],
  ["jump","跳跃","jump"],["reload","换弹","reload"],["grenade","手雷","frag"],
  ["crouch","蹲下","crouch"],["board","按住查看战绩"],["ping","队内标点","pin"],["map","按住查看战术地图"]
] as const

export function touchPad(mode:number) {
  return '<div id="stick"><i id="knob"></i></div>'+buttons.map(([key,label,symbol])=>{
    if ((mode && (key==="slot" || key==="grenade")) || (mode===2 && key==="reload")) return ""
    const face=symbol ? icon(symbol) : key==="slot" ? "切枪" : ""
    return '<button aria-label="'+label+'" data-key="'+key+'">'+face+'</button>'
  }).join("")
}
