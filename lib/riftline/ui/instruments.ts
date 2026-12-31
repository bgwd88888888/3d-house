import type { margins } from "./hudLayout"
import { clockText, duration, modes, teamNames, weapons } from "../catalog"
import type { Fighter, Match } from "../battle/types"
import { meleeWeapon } from "../meleeCatalog"
import { knifeGauge } from "./knife"
import { colors } from "./radar"

const white="#f1f8ff", mint="#70ffd2", orange="#ffaa55"
type Context=CanvasRenderingContext2D

export function lettering(c:Context) {
  return (t:string|number,x:number,y:number,size:number,color=white,align:CanvasTextAlign="center",weight=700,maxWidth=innerWidth)=>{
    c.font=weight+" "+size+"px Arial, PingFang SC, sans-serif"
    c.fillStyle=color
    c.textAlign=align
    c.textBaseline="middle"
    c.shadowBlur=3
    c.shadowColor="#00111ec9"
    c.fillText(String(t),x,y,maxWidth)
    c.shadowBlur=0
  }
}

type Text=ReturnType<typeof lettering>
function plate(c:Context,x:number,y:number,w:number,h:number,color:string,side:number) {
  const edge=x+side*w
  c.beginPath()
  c.moveTo(x,y)
  c.lineTo(edge,y)
  c.lineTo(edge-side*12,y+h)
  c.lineTo(x,y+h)
  c.closePath()
  const ink=c.createLinearGradient(x,0,edge,0)
  ink.addColorStop(0,"#051220ee")
  ink.addColorStop(.68,"#0a1929d6")
  ink.addColorStop(1,color+"6b")
  c.fillStyle=ink
  c.fill()
  c.beginPath()
  c.moveTo(edge-side*3,y)
  c.lineTo(edge-side*15,y+h)
  c.strokeStyle=color
  c.lineWidth=3
  c.stroke()
}

export function tally(c:Context,text:Text,game:Match,team:number,compact:boolean) {
  const scale=compact?Math.min(.76,(innerWidth-18)/338):1
  const left=duration(game.rules.goal)-game.time
  c.save()
  c.translate(innerWidth/2,compact?4:15)
  c.scale(scale,scale)
  for(const i of [0,1]) {
    const side=i?1:-1,color=colors[i],score=game.score[i]
    plate(c,side*41,0,125,44,color,side)
    c.fillStyle=color+"55"
    c.fillRect(side*44,41,side*104,3)
    c.fillStyle=color
    c.fillRect(side*44,41,side*104*score/game.rules.goal,3)
    text(score,side*76,22,30,color,"center",900,54)
    text(teamNames[i],side*125,22,13,white)
    if (i===team) {
      c.fillStyle=color
      c.beginPath()
      c.moveTo(120*side,6)
      c.lineTo(130*side,6)
      c.lineTo(125*side,11)
      c.fill()
    }
  }
  c.fillStyle="#030c16f2"
  c.fillRect(-42,0,84,47)
  text(clockText(left),0,15,19,left<30?orange:white)
  text("目标 "+game.rules.goal,0,35,11,"#b8cedb")
  c.restore()
}

export function loadout(c:Context,text:Text,p:Fighter,mode:number,trailingHealth:number,touch:boolean,layout:ReturnType<typeof margins>) {
  const {left,right,bottom,scale}=layout
  const hp=Math.ceil(p.hp), weapon=weapons[p.gun]
  const color=hp<35?colors[1]:mint
  c.save()
  c.translate(left,bottom)
  c.scale(scale,scale)
  plate(c,0,-26,220,61,color,1)
  c.fillStyle=color
  c.fillRect(14,-3,18,6)
  c.fillRect(20,-9,6,18)
  text(hp,42,2,34,white,"left",900)
  text("击杀",123,-7,11,"#aac0d1","left")
  text("阵亡",164,-7,11,"#aac0d1","left")
  text(p.kills,135,9,15)
  text(p.deaths,176,9,15)
  for(let i=0;i<10;i++) {
    const x=13+i*18.3
    c.fillStyle="#63788b91"
    c.fillRect(x,23,16.5,5)
    c.fillStyle="#ff744e"
    c.fillRect(x,23,16.5*Math.min(1,Math.max(0,trailingHealth/10-i)),5)
    c.fillStyle=color
    c.fillRect(x,23,16.5*Math.min(1,Math.max(0,hp/10-i)),5)
  }
  c.restore()
  c.save()
  c.translate(right,bottom)
  c.scale(scale,scale)
  const knife=p.slot===2
  const rounds=p.clips[p.slot]??0
  const low=!knife && rounds<=Math.ceil(weapon.cap*.2)
  const accent=low?orange:"#b2d8eb"
  plate(c,0,-26,244,61,accent,-1)
  const tool=knife ? meleeWeapon(p.melee) : undefined
  text(tool?.short??weapon.name,-213,-7,16,tool?.accent??(p.gun===1?"#ffcd77":p.gun===3?"#9ce6ff":white),"left")
  text(mode ? modes[mode].name : (touch?"手雷":"4/G")+"  × "+Number(p.frag),-213,13,13,p.frag?mint:"#baccd8","left")
  if (knife) knifeGauge(c,text,p,touch,mode===2)
  else {
    text(rounds,-85,2,37,low?orange:white,"right",900)
    text("/ "+(mode===1?"∞":p.reserves[p.slot]),-76,6,18,"#c9d9e5","left")
    const n=weapon.cap
    const spacing=126/n
    for(let i=0;i<n;i++) {
      c.fillStyle=i<rounds?accent:"#839ba55c"
      c.fillRect(-143+i*spacing,23,spacing-1.2,5)
    }
  }
  c.restore()
}

export function openingTips(time:number,mode:number,touch:boolean,melee=0) {
  if (time>=8) return ""
  if (mode===2) {
    if (time<3 && melee) return meleeWeapon(melee).hint
    if (time<3) return touch ? "按住轻斩连挥　前进重刺可突进" : "按住左键连斩　前进加右键突刺"
    if (time<5.6) return touch ? "迎着来刀点格挡，挡住后立即反击" : "迎着来刀按 R 格挡，挡住后立即反击"
    return "橙色准星可攻击　青色准星可背刺"
  }
  if (touch) return time<4 ? "左侧移动　右侧滑动瞄准" : time<6 ? "按住开火可拖动瞄准" : "长按弹药栏检视枪械"
  if (time<3.1) return "WASD 移动　左键 射击　右键 瞄准"
  if (time<5.6) return ["R 换弹　4/G 手雷　B 换枪　H 检视","按住右键　拉栓后自动回镜"][mode]
  return "F 标点　M 地图　Tab 战绩　Esc 菜单"
}
