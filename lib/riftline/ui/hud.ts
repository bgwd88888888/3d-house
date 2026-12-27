import { bearing, distance, origin, visible } from "../battle/geometry"
import { currentMarker } from "../battle/markers"
import type { Event, Match, Point } from "../battle/types"
import { clockText, duration, modes, type Setup, teamNames, weapons } from "../catalog"
import type { Replay } from "../replay"
import { replayOverlay, respawnLabel } from "./replay"
import { hasSiteToolbar } from "./dom"
import { colors, markerFlag, overview, radar } from "./radar"
import { medalOverlay } from "./medal"
import { reticle } from "./reticle"

type Project = (p: Point) => { x:number; y:number } | null
export function hud(canvas:HTMLCanvasElement, game:Match, s:Setup, id:number, project:Project) {
  const c = canvas.getContext("2d")!
  const showMedal = medalOverlay(canvas)
  const touch = matchMedia("(pointer:coarse)").matches
  const p = () => game.fighters[id]
  let lastDamage = -20, enemyYaw = 0, mark = 0, lastKill = -5, precision=false, medal = "", dmg = 0
  const feed: (Event & { at:number })[] = []
  const shots = game.fighters.map(()=>-5)
  const mint = "#70ffd2", white = "#f1f8ff", orange = "#ff9b48"
  const text = (t:string|number,x:number,y:number,size:number,color=white,align:CanvasTextAlign="center",weight=700,maxWidth=innerWidth)=>{
    c.font = weight+" "+size+"px Arial, PingFang SC, sans-serif"
    c.fillStyle = color
    c.textAlign = align
    c.textBaseline = "middle"
    c.shadowBlur = 4
    c.shadowColor = "#00111ec9"
    c.fillText(String(t),x,y,maxWidth)
    c.shadowBlur = 0
  }
  function events() {
    const player = p()
    for (const e of game.events) {
      if (e.type==="shot") shots[e.from] = game.time+1.1
      if (e.type==="hit" && e.target===id) {
        lastDamage = game.time
        enemyYaw = bearing(player,game.fighters[e.from]).yaw
      }
      if (e.type==="hit" && e.from===id) {
        if (mark<=0) dmg=0
        dmg += Math.round(e.value!)
        mark=.24
      }
      if (e.type==="kill") {
        feed.unshift({...e,at:game.time})
        feed.splice(4)
        if (e.from===id) {
          lastKill = game.time
          precision=!!e.head
          medal = (e.head ? "爆头" : e.weapon===-1 ? "爆破" : "击杀")+"  ·  "+game.fighters[e.target!].name
        }
      }
    }
  }
  function bar(x:number,y:number,w:number,h:number,color:string) {
    c.fillStyle = color
    c.fillRect(x,y,w,h)
  }
  function draw(replay?:Replay,full=false) {
    events()
    const player = p()
    const ratio = Math.min(2,devicePixelRatio), w = innerWidth, h = innerHeight
    if (canvas.width!==Math.floor(w*ratio) || canvas.height!==Math.floor(h*ratio)) {
      canvas.width = w*ratio
      canvas.height = h*ratio
      c.setTransform(ratio,0,0,ratio,0,0)
    }
    c.clearRect(0,0,w,h)
    const compact = h<560 || w<720 || (touch && hasSiteToolbar)
    const x=w/2,y=h/2,t=game.time
    if (replay) {
      showMedal(2,0,false,0)
      replayOverlay(c,replay,respawnLabel(player.dead,game.rules.mode,touch),compact,hasSiteToolbar)
      return
    }
    const dark = "#041422bb", r = Math.max(0,1-(t-lastDamage)*1.86)
    const shadow = c.createRadialGradient(x,y,h*.3,x,y,Math.hypot(x,y))
    shadow.addColorStop(0,"#02060c00")
    shadow.addColorStop(1,r>0 || player.hp<25 ? "rgba(210,15,0,"+(.33+.54*r)+")" : "#0108106b")
    c.fillStyle=shadow
    c.fillRect(0,0,w,h)
    if (r>0 && player.hp) {
      c.strokeStyle = "rgba(255,59,27,"+r+")"
      c.lineWidth = 6
      c.beginPath()
      const a = enemyYaw-player.yaw-Math.PI/2
      c.arc(x,y,Math.min(h*.23,123),a-.39,a+.39)
      c.stroke()
    }
    for (const q of game.fighters) {
      if (!q.hp || q.id===id || !player.hp) continue
      const friend = q.team===player.team
      const pt = origin(q), d = distance(player,q)
      const pos = project({ ...pt,y:pt.y+.43 })
      if (!pos || d<1 || !visible(origin(player),pt,game.map.solids)) continue
      if (friend || d<21 || player.aim) {
        bar(pos.x-14,pos.y-2,28,3,"#091625a6")
        bar(pos.x-14,pos.y-2,28*q.hp/100,3,colors[q.team])
        if (friend || d<13) text(q.shield?"保护":q.name,pos.x,pos.y-12,12,colors[q.team])
      }
    }
    const marker=currentMarker(game,player.team)
    if (marker && player.hp && !full) {
      const pt=project(marker.pos)
      if (pt && pt.x>0 && pt.x<w && pt.y>0 && pt.y<h) {
        const mode=marker.enemy ? "发现敌情" : marker.helpers.length && marker.from===id ? "请求支援" : "集合"
        const label=(marker.from===id ? "" : game.fighters[marker.from].name+" · ")+mode+"  "+Math.round(distance(player,marker.pos))+" m"
        markerFlag(c,marker,Math.max(85,Math.min(w-85,pt.x)),Math.max(70,pt.y),label)
      }
    }
    const medalSize = compact?65:Math.min(123,h*.135)
    showMedal(player.hp ? t-lastKill : 2,player.streak,precision,medalSize)
    if (player.hp) {
      reticle(c,player,x,y,s.color,mark,t-lastKill<.31)
      if (mark>0) text(dmg,x+28,y-23,17,t-lastKill<.3?orange:white,"left",850)
      if (t-lastKill<1.6) {
        const label = player.streak>1 ? player.streak+" 连杀   /   "+medal : medal
        text(label,x,h*.73+medalSize*.54,compact?13:19,orange)
      }
    }
    c.save()
    c.translate(x,compact?18:33)
    c.scale(compact?.76:1,compact?.76:1)
    bar(-153,-18,306,44,dark)
    for(const i of [0,1]) {
      const side = i?1:-1
      bar(side*49,22,side*104,4,colors[i]+"42")
      bar(side*49,22,side*104*game.score[i]/game.rules.goal,4,colors[i])
      text(game.score[i],side*82,4,31,colors[i],"center",900)
      text(teamNames[i],side*130,4,13,colors[i])
    }
    text(clockText(duration(game.rules.goal)-t),0,-3,18)
    text("目标 "+game.rules.goal,0,16,11,"#b8cedb")
    c.restore()
    const mini = compact?77:Math.min(w*.133,h*.19,196)
    c.save()
    if (w<445) c.translate(-7,29)
    radar(c,game,player,shots,mini)
    c.restore()
    if(!compact) text(game.map.zone.name,mini*.5+17,mini+35,14)
    if (!compact || w>620) feed.forEach((e,j)=>{
      if (t-e.at>4.6) return
      const a = game.fighters[e.from], b = game.fighters[e.target!]
      const sy = 30+j*26
      c.save()
      c.translate(w-16,sy)
      c.scale(compact?.76:1,compact?.76:1)
      bar(-240,-12,240,24,dark)
      text(a.name,-163,0,13,colors[a.team],"right",700,70)
      text((e.head?"◎ ":"")+(weapons[e.weapon!]?.name || "手雷"),-121,0,12,e.head?orange:white)
      text(b.name,-79,0,13,colors[b.team],"left",700,70)
      c.restore()
    })
    c.save()
    const rightInset = hasSiteToolbar && compact && w>h ? Math.min(180,w*.36) : 0
    const bottom = h-(compact?33:51)-(hasSiteToolbar && !rightInset ? 51 : 0)
    const left = !compact ? 85 : w<=h ? 19 : 59
    c.translate(left,bottom)
    const factor = compact ? Math.min(.72,(w-left-25-rightInset)/439) : 1
    c.scale(factor,factor)
    const hp = Math.ceil(player.hp)
    bar(-13,-23,214,59,dark)
    text("+",9,4,27,hp<35?colors[1]:mint)
    text(hp,34,3,34,white,"left",900)
    text(player.kills+"  /  "+player.deaths,176,2,16,white,"right")
    bar(0,24,187,5,"#64737d")
    bar(0,24,hp*1.87,5,hp<35?colors[1]:mint)
    c.restore()
    c.save()
    c.translate(w-(compact?17:38)-rightInset,bottom)
    c.scale(factor,factor)
    const weapon = weapons[player.gun]
    bar(-238,-23,238,59,dark)
    text(weapon.name,-222,-5,16,white,"left")
    const mode=game.rules.mode
    text(mode ? modes[mode].name : "G  "+(player.frag?"× 1":"× 0"),-222,17,13,player.frag?mint:"#aabbcc","left")
    if (player.slot===2) {
      text(touch?"开火轻击  瞄准重击":"左键轻击  右键重击",-17,5,15,white,"right")
    } else {
      text(player.clips[player.slot],-80,6,40,player.clips[player.slot]<=4 ? orange:white,"right",900)
      text("/ "+(mode===1?"∞":player.reserves[player.slot]),-66,10,19,"#b7c9d5","left")
    }
    c.restore()
    if (!player.hp) {
      bar(0,y-62,w,124,"#06101bc2")
      text("被 "+game.fighters[player.killer]?.name+" 击倒",x,y-22,25)
      text(respawnLabel(player.dead,mode,touch),x,y+21,compact?13:16,orange)
    } else if (player.reload) {
      text("正在换弹",x,y+64,14)
      bar(x-61,y+81,122,4,dark)
      bar(x-61,y+81,122*(1-player.reload/weapon.reload),4,orange)
    } else if (player.slot!==2 && !player.clips[player.slot] && !player.reserves[player.slot]) {
      text(touch?"弹药耗尽　请切枪":"弹药耗尽　按 Q 切枪",x,y+68,15,orange)
    } else if (player.shield>0) text("出生保护",x,y+74,13,mint)
    if (touch && t<6 && w>600 && !rightInset) {
      text("左侧移动　右侧滑动瞄准　按住开火",x,h-24,12)
    } else if (!touch && !compact && w>=965 && t<8) {
      const tips=["鼠标左键 射击　 右键 瞄准　 R 换弹　 3 切刀　 G 手雷","右键 开镜　 左键 射击　 R 换弹","左键 轻击　 右键 重击　 Shift 冲刺"]
      text("WASD 移动　 "+tips[mode]+"　 F 标点　 M 地图　 Esc 菜单",x,h-36,14)
    }
    for (const g of game.frags) {
      const range=distance(player,g)
      if (game.fighters[g.owner].team===player.team || range>9 || !player.hp) continue
      const a=bearing(player,g).yaw-player.yaw, size=Math.min(h*.23,115)
      const px=x+Math.sin(a)*size, py=y-Math.cos(a)*size
      bar(px-37,py-14,74,28,"#8c1809ef")
      text("⚠ "+Math.ceil(range)+" 米",px,py+1,15)
    }
    if (full) {
      showMedal(2,0,false,0)
      overview(c,game,player,shots,w,h)
    }
  }
  return { draw, decay:(dt:number)=>{mark-=dt} }
}
