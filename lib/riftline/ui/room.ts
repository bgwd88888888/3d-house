import type { Room } from "../net/room"
import { levels, modes, teamNames, zones } from "../catalog"
import { button,node,panel } from "./dom"

export function roomPanel(room?:Room) {
  if (!room) {
    panel("好友房间",'<p>房主决定地图和规则，空位由 AI 补齐。使用 PeerJS 建立浏览器直连，请只与信任的好友分享房号。部分网络可能无法直连。</p>'+
      '<h3>开一个房间</h3>'+button("创建房间","host","primary")+
      '<h3>加入已有房间</h3><div class="join"><input id="code" autocomplete="off" placeholder="6 位房间号" maxlength="6" inputmode="numeric">'+
      '<select id="team"><option>与房主同队</option><option>与房主对抗</option></select>'+button("加入","join")+'</div>')
    return
  }
  if (!room.ready) {
    panel("好友房间","<p>正在建立连接…</p>","","disconnect")
    return
  }
  const { rules,members }=room
  panel("好友房间",'<p>'+zones[rules.map].name+'　/　'+modes[rules.mode].name+'　/　'+rules.goal+' 击杀　/　AI '+levels[rules.level]+'</p><div class="join"><div class="roomcode">'+room.code+'</div>'+
    button("复制房间号","copy")+'</div><div class="guide">'+members.map(p=>'<div>'+p.name+'<kbd>'+teamNames[p.id<5?0:1]+'</kbd></div>').join("")+
    '</div><p>'+members.length+' / 10 人已就位。'+(room.host?"保持当前标签页在前台，离开后房间将关闭。":"等待房主开始对局。")+'</p><div class="actions">'+button("离开房间","disconnect")+
    (room.host?button("开始战斗","online","primary"):"")+'</div>',"","disconnect")
}
export function invitation() {
  return { code:node<HTMLInputElement>("code").value.trim(), team:node<HTMLSelectElement>("team").selectedIndex }
}
