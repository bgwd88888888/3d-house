import { meleeWeapon } from "../meleeCatalog"
import { blade, modes, weapons } from "../catalog"
import type { Replay } from "../replay"
import { reticle } from "./reticle"

export function respawnLabel(dead:number,mode:number,touch:boolean) {
  const hint=mode===1 ? modes[mode].name : (touch?"菜单":"B")+" 更换武器"
  return Math.max(0,dead).toFixed(1)+" 秒后复活　·　"+hint
}

export function replayOverlay(c:CanvasRenderingContext2D,replay:Replay,label:string,compact:boolean,toolbar:boolean) {
  const { frame,killer,weapon,head,progress }=replay
  const p=frame.fighters[killer]
  const w=innerWidth,h=innerHeight,x=w/2
  const big=compact?16:21, small=compact?12:15
  reticle(c,p,x,h/2,2,progress===1?.15:0,progress===1,head)
  c.save()
  c.textAlign="center"
  c.textBaseline="middle"
  const top=compact?29:49
  c.fillStyle="#0a121eea"
  c.fillRect(x-98,top-16,196,32)
  c.fillStyle="#ff6031"
  c.beginPath()
  c.arc(x-72,top,4,0,Math.PI*2)
  c.fill()
  c.fillStyle="#fff"
  c.font="700 14px sans-serif"
  c.fillText("淘汰回放　/　对手视角",x+9,top)
  const bottom=h-(toolbar ? 65 : compact ? 14 : 34)
  const width=Math.min(w-(w>h?118:24),compact?394:515)
  const height=compact ? 61 : 82
  c.fillStyle="#051320e8"
  c.fillRect(x-width/2,bottom-height,width,height)
  c.font="800 "+big+"px sans-serif"
  c.fillStyle="#ffffff"
  const source=weapon===blade ? meleeWeapon(p.melee).name : weapons[weapon]?.name || "手雷"
  c.fillText(p.name+"　/　"+source+(head?"　爆头":""),x,bottom-height*.67,width-18)
  c.font="600 "+small+"px sans-serif"
  c.fillStyle="#c8dcec"
  c.fillText(label,x,bottom-height*.29,width-18)
  c.fillStyle="#ff6937"
  c.fillRect(x-width/2,bottom-3,width*progress,3)
  c.restore()
}
