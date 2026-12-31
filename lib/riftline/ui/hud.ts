import { bearing, distance, origin, visible } from "../battle/geometry"
import { currentMarker } from "../battle/markers"
import type { Event, Match, Point } from "../battle/types"
import { blade, type Setup, weapons } from "../catalog"
import { kukri, meleeWeapon } from "../meleeCatalog"
import type { Replay } from "../replay"
import { replayOverlay, respawnLabel } from "./replay"
import { hasSiteToolbar } from "./dom"
import { colors, markerFlag, overview, radar } from "./radar"
import { killMedal, medalDuration, type KillMedal } from "./killMedal"
import { medalOverlay } from "./medal"
import { margins, medalLayout } from "./hudLayout"
import { lettering, loadout, openingTips, tally } from "./instruments"
import { knifeColor, knifeFocus } from "./knife"
import { damageArc, reticle } from "./reticle"

type Project = (p: Point) => { x:number; y:number } | null
export function hud(canvas:HTMLCanvasElement, game:Match, s:Setup, id:number, project:Project) {
  const c = canvas.getContext("2d")!
  const showMedal = medalOverlay(c)
  const touch = matchMedia("(pointer:coarse)").matches
  const p = () => game.fighters[id]
  let lastDamage = -20, enemyYaw = 0, mark = 0, lastKill = -5, dmg = 0
  let medal:KillMedal|undefined
  const feed: (Event & { at:number })[] = []
  const shots = game.fighters.map(()=>-5)
  const mint = "#70ffd2", white = "#f1f8ff", orange = "#ff9b48"
  const text=lettering(c)
  let clashTime=-5, parried=false, doubleCut=false
  let trailingHealth=100, lastTarget=-1, headshot=false, assists=0, assistAt=-5
  function events() {
    const player = p()
    if (player.assists>assists) assistAt=game.time
    assists=player.assists
    for (const e of game.events) {
      if (e.type==="spawn" && e.from===id) {
        trailingHealth=100
        mark=dmg=0
        lastDamage=clashTime=lastKill=-20
        medal=undefined
      }
      if (e.type==="parry" && (e.from===id || e.target===id)) {
        parried=e.from===id
        clashTime=game.time
      }
      if (e.type==="shot") shots[e.from] = game.time+1.1
      if (e.type==="hit" && e.target===id) {
        lastDamage = game.time
        enemyYaw = bearing(player,game.fighters[e.from]).yaw
      }
      if (e.type==="hit" && e.from===id) {
        doubleCut=e.melee===kukri && mark>0 && e.target!==lastTarget
        if (mark<=0 || e.target!==lastTarget) dmg=0
        lastTarget=e.target!
        headshot=!!e.head
        dmg += Math.round(e.value!)
        mark=.24
      }
      if (e.type==="kill") {
        feed.unshift({...e,at:game.time})
        feed.splice(4)
        if (e.from===id) {
          lastKill = game.time
          medal=killMedal(e,player.streak,game.fighters[e.target!].name,player.knifeHeavy)
        }
      }
    }
  }
  function bar(x:number,y:number,w:number,h:number,color:string) {
    c.fillStyle = color
    c.fillRect(x,y,w,h)
  }
  function draw(replay?:Replay,full=false,inspecting=false) {
    events()
    const player = p()
    const ratio = Math.min(2,devicePixelRatio), w = innerWidth, h = innerHeight
    if (canvas.width!==Math.floor(w*ratio) || canvas.height!==Math.floor(h*ratio)) {
      canvas.width = w*ratio
      canvas.height = h*ratio
      c.setTransform(ratio,0,0,ratio,0,0)
    }
    c.clearRect(0,0,w,h)
    const layout=margins(w,h,touch,hasSiteToolbar)
    const {compact}=layout
    const x=w/2,y=h/2,t=game.time
    if (replay) {
      replayOverlay(c,replay,respawnLabel(player.dead,game.rules.mode,touch),compact,hasSiteToolbar)
      return
    }
    const dark = "#041422bb", r = Math.max(0,1-(t-lastDamage)*1.86)
    const shadow = c.createRadialGradient(x,y,h*.3,x,y,Math.hypot(x,y))
    shadow.addColorStop(0,"#02060c00")
    shadow.addColorStop(1,r>0 || player.hp<25 ? "rgba(210,15,0,"+(.33+.54*r)+")" : "#0108106b")
    c.fillStyle=shadow
    c.fillRect(0,0,w,h)
    if (r>0 && player.hp) damageArc(c,x,y,enemyYaw-player.yaw,r)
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
    const award=medal && player.hp && !full && t-lastKill<medalDuration ? medalLayout(w,h,layout) : undefined
    if (player.hp) {
      const focus=player.slot===2 && !inspecting ? knifeFocus(game,player) : ""
      if (!inspecting) reticle(c,player,x,y,s.color,mark,t-lastKill<.31,headshot,focus)
      if (player.slot===2 && mark<=0) {
        if (t-clashTime<.51) text(parried?"格挡成功 · 反击":"被格挡",x-38,y,compact?13:15,parried?mint:orange,"right")
        else if (focus && !player.cooldown) text(focus,x-30,y,12,knifeColor(focus),"right")
      }
      if (mark>0) text(doubleCut?"双斩  "+dmg:dmg,x+25,y-24-(.24-mark)*39,headshot?20:17,headshot?"#ffd372":t-lastKill<.3?orange:white,"left",850)
      if (award && medal) showMedal(medal,t-lastKill,x,award)
      if (t-assistAt<1.15) text("助攻",x,y+(award?.raiseStatus?-42:42),compact?13:16,mint)
    }
    tally(c,text,game,player.team,compact)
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
      text((e.head?"◎ ":"")+(e.backstab?"背刺":e.weapon===blade?meleeWeapon(e.melee).short:weapons[e.weapon!]?.name || "手雷"),-121,0,12,e.head?orange:white)
      text(b.name,-79,0,13,colors[b.team],"left",700,70)
      c.restore()
    })
    const mode=game.rules.mode, weapon=weapons[player.gun]
    loadout(c,text,player,mode,trailingHealth,touch,layout)
    const statusY=y+(award?.raiseStatus?-145:0)
    if (!player.hp) {
      bar(0,y-62,w,124,"#06101bc2")
      text("被 "+game.fighters[player.killer]?.name+" 击倒",x,y-22,25)
      text(respawnLabel(player.dead,mode,touch),x,y+21,compact?13:16,orange)
    } else if (player.reload) {
      text("正在换弹",x,statusY+64,14)
      bar(x-61,statusY+81,122,4,dark)
      bar(x-61,statusY+81,122*(1-player.reload/weapon.reload),4,orange)
    } else if (player.slot!==2 && !player.clips[player.slot] && !player.reserves[player.slot]) {
      text(touch?"弹药耗尽　请切枪":"弹药耗尽　按 Q 切枪",x,statusY+68,15,orange)
    } else if (player.shield>0) text("出生保护",x,statusY+74,13,mint)
    const tips=openingTips(t,mode,touch,player.melee)
    if (tips && player.hp && !award && layout.space>180 && !player.aim && !inspecting) {
      text(tips,(layout.left+layout.right)/2,layout.bottom+7,compact?12:14,white,"center",700,Math.min(400,layout.space-15))
    }
    for (const g of game.frags) {
      const range=distance(player,g)
      if (game.fighters[g.owner].team===player.team || range>9 || !player.hp) continue
      const a=bearing(player,g).yaw-player.yaw, size=Math.min(h*.23,115)
      const px=x+Math.sin(a)*size, py=y-Math.cos(a)*size
      bar(px-37,py-14,74,28,"#8c1809ef")
      text("⚠ "+Math.ceil(range)+" 米",px,py+1,15)
    }
    if (full) overview(c,game,player,shots,w,h)
  }
  return { draw, decay:(dt:number)=>{
    mark-=dt
    trailingHealth=Math.max(p().hp,trailingHealth-dt*93)
  } }
}
