import { asset } from "../assets"
import { clockText, duration, goals, levels, modes, type Setup, weapons, zones } from "../catalog"
import { meleeWeapon } from "../meleeCatalog"
import { meleeTabs } from "./meleeArmory"
import { button, node, panel, tabs } from "./dom"
import { icon, icons } from "./icons"
import type { Career } from "../storage"

export function zonePicture(i:number) {
  return 'background-image:url("'+asset("zones.webp")+'");background-position:'+((i%3)*50)+'% '+Math.floor(i/3)*100+'%'
}
export function lobby() {
  icons()
  node("cover").style.backgroundImage = 'url("'+asset("cover.webp")+'")'
  const cards = node("maps")
  zones.forEach((z,i)=>{
    const card = document.createElement("button")
    card.dataset.action = "map"
    card.dataset.value = String(i)
    card.className = "map"
    card.title = z.hint
    card.innerHTML = '<span class="picture"></span><b>'+z.name+'</b><i class="checked">'+icon("check")+'</i>'
    card.firstElementChild!.setAttribute("style",zonePicture(i))
    cards.append(card)
  })
  const art = node("cover")
  node("lobby").addEventListener("pointermove",e=>{
    if (e.pointerType!=="mouse" || matchMedia("(prefers-reduced-motion: reduce)").matches) return
    art.style.setProperty("--x",(.5-e.clientX/innerWidth)*1.28+"vw")
    art.style.setProperty("--y",(.5-e.clientY/innerHeight)*1.28+"vh")
  })
  const embers = node("embers")
  for(let i=0;i<38;i++) {
    const flake = document.createElement("b")
    flake.style.cssText = "left:"+Math.random()*99+"%;top:"+(18+Math.random()*82)+"%;width:"+(1+Math.random()*7)+"px;height:1.5px;animation-delay:-"+Math.random()*9+"s"
    embers.append(flake)
  }
}
export function labelLobby(s: Setup) {
  node("level").textContent = "AI · "+levels[s.level]
  node("mode").textContent = modes[s.mode].name
  node("loadout").textContent = s.mode===2 ? meleeWeapon(s.melee).name : s.mode===1 ? "LR-90 · 霜狼" : weapons[s.gun].name+" · "+weapons[s.gun].title
  node("loadout").parentElement!.dataset.action=s.mode===1?"rules":"armory"
  node("goal").textContent = String(s.goal)
  node("time").textContent = clockText(duration(s.goal))
  node("num").textContent = "0"+(s.map+1)+"  /  06"
  node("maps").querySelectorAll("button").forEach((el,i)=>el.setAttribute("aria-pressed",String(s.map===i)))
  const sound = document.querySelector<HTMLButtonElement>('[data-action="sound"]')!
  sound.innerHTML = icon(s.volume ? "volume" : "muted")
  sound.title = s.volume ? "静音" : "开启声音"
}
export function rulePanel(s: Setup) {
  const scroll=node("panel").classList.contains("ruleSettings") ? node("panel").scrollTop : 0
  panel("对局规则",'<h3>武器规则</h3>'+tabs("mode",modes.map(mode=>mode.name),s.mode)+
    (s.mode!==1 ? '<h3>近战武器</h3>'+meleeTabs(s.melee,true)+'<p>'+meleeWeapon(s.melee).hint+'</p>' : '<p>'+modes[s.mode].hint+'</p>')+
    '<h3>对手难度</h3>'+tabs("difficulty",levels,s.level)+
    '<p>'+(s.mode===2 ? ["对手出刀较慢，适合练习距离和格挡。","对手会侧移和变换进攻节奏，注意侧后方。","对手会寻找反击机会，留意对方抬刀的时机。"] : ["反应较慢，适合熟悉地图和练习射击。","对手会寻找射击角度、交替推进和横向闪避。","反应更快、射击更准，注意利用掩体。"])[s.level]+'</p><h3>目标击杀数</h3>'+
    tabs("target",goals,goals.indexOf(s.goal))+'<p>先达到 '+s.goal+' 次击杀的队伍获胜。限时 '+clockText(duration(s.goal))+'，超时按比分结算。</p><div class="actions">'+(s.mode!==1?button("查看近战武器","meleeArmory"):"")+button("完成","close","primary")+'</div>',"ruleSettings")
  node("panel").scrollTop=scroll
}
const guide = [["W A S D","移动"],["鼠标左键","射击"],["鼠标右键","按住瞄准"],["R","换弹 / 刀战格挡"],["1 / 2 / 3","主武器 / 手枪 / 近战武器"],["Q","上次使用的武器"],["近战 · 左 / 右","轻击 / 重击"],["4 / G","投掷手雷（常规战）"],["Shift","向前冲刺"],["C / Ctrl","按住蹲下"],["空格","跳跃"],["B","更换主武器或近战武器"],["F / 中键","队内标点"],["M","按住查看全图"],["Tab","按住查看战绩"],["Esc / P","暂停菜单"]]
export function helpPanel() {
  panel("操作指南",'<p>蓝锋与赤焰各 5 人。瞄准敌人的头部，利用侧路绕过掩体。倒下后 2.6 秒自动复活，保护期间开火会立即解除保护。</p>'+
    '<div class="guide">'+guide.map(([key,cmd])=>'<div><kbd>'+key+'</kbd>'+cmd+'</div>').join("")+'</div>'+
    '<p>按住 H 或长按右下角弹药栏检视枪械。连续 5 秒未受伤会自动恢复生命。小地图显示队友和刚刚开火的敌人。标点可以呼叫附近空闲的 AI 支援。触屏按住雷达查看全图，按住顶部分数查看战绩。用左侧摇杆移动，右侧滑动瞄准，按住开火键的同时也能拖动瞄准。按 B 或从暂停菜单选武器。常规战按 3 或点切枪切出已装备的近战武器。按住轻击可连续攻击，近距离从背后轻击可一击制敌。刀战可以格挡反击，换武器在复活时生效。</p>')
}
export function setupPanel(s: Setup) {
  const slider = (key:"volume"|"sensitivity",name:string) =>
    '<label>'+name+'<input type="range" min="1" max="100" id="'+key+'" value="'+s[key]+'"><output>'+s[key]+'</output></label>'
  panel("游戏设置",'<div class="options"><label>呼号<input id="nickname" maxlength="10" autocomplete="off"></label>'+
    '<label>画面质量<select id="quality"><option>流畅</option><option>高清</option><option>超清</option></select></label>'+
    '<label>准星颜色<select id="color"><option>薄荷绿</option><option>白色</option><option>琥珀橙</option></select></label>'+
    slider("sensitivity","灵敏度")+slider("volume","音量")+
    '<label>大厅音乐<input id="music" type="checkbox"></label><label>环境声音<input id="ambient" type="checkbox"></label><label>战斗语音<input id="voice" type="checkbox"></label><label>淘汰回放<input id="replay" type="checkbox"></label></div><div class="actions">'+button("恢复默认","reset")+button("保存设置","save","primary")+'</div>',"settings")
  node<HTMLInputElement>("volume").min = "0"
  node<HTMLInputElement>("volume").value = String(s.volume)
  node<HTMLInputElement>("nickname").value = s.nickname
  node<HTMLInputElement>("music").checked = s.music
  node<HTMLInputElement>("ambient").checked = s.ambient
  node<HTMLInputElement>("voice").checked = s.voice
  node<HTMLInputElement>("replay").checked = s.replay
  for (const key of ["quality","color"] as const) node<HTMLSelectElement>(key).selectedIndex = s[key]
  for (const key of ["volume","sensitivity"]) {
    const control = node<HTMLInputElement>(key)
    control.oninput = () => { control.nextElementSibling!.textContent = control.value }
  }
}
export function recordsPanel(record: Career, name:string) {
  const stats = [
    ["已完成",record.matches],["胜场",record.wins],["胜率",Math.round(record.wins*100/Math.max(1,record.matches))+"%"],
    ["总击杀",record.kills],["助攻",record.assists],["阵亡",record.deaths],
    ["最佳连杀",record.best],["爆头",record.heads],["命中率",Math.round(record.hits*100/Math.max(1,record.shots))+"%"]
  ]
  panel("个人战绩",'<h3>'+name+' &nbsp; / &nbsp; LV. '+(1+Math.floor(record.kills/30))+'</h3><div class="stats">'+
    stats.map(([k,v])=>'<div><b>'+v+'</b>'+k+'</div>').join("")+'</div><p>每 30 次击杀升一级。仅统计本机已完成的对局。</p>')
}
