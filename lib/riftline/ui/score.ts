import { matchMvp, rankTeam } from "../battle/ranking"
import { clockText, modes, teamNames, zones, type Setup } from "../catalog"
import type { Match } from "../battle/types"
import type { Room } from "../net/room"
import { result } from "../storage"
import { button, node, panel } from "./dom"

function score(game: Match, id: number) {
  return '<div class="scoreboard"><div class="teams">'+teamNames.map((team,i) => {
    const players = rankTeam(game,i)
    return '<div class="team"><h3>'+team+'<b>'+game.score[i]+'</b></h3>'+
      '<div class="row title"><span>队员</span><span>击杀</span><span>助攻</span><span>阵亡</span></div>'+
      players.map(p=>'<div class="row '+(p.id===id?"me":"")+'"><span>'+(p.human?"◆ ":"")+
        p.name+'</span><span>'+p.kills+'</span><span>'+p.assists+'</span><span>'+p.deaths+'</span></div>').join("")+'</div>'
  }).join("")+'</div></div>'
}
export function showBoard(game: Match,id:number,visible:boolean) {
  const view = node("board")
  if (visible && (view.hidden || view.dataset.score!==game.score.join("-") || game.events.some(e=>e.type==="kill"))) {
    view.dataset.score=game.score.join("-")
    view.innerHTML = score(game,id)
  }
  view.hidden = !visible
}
export function roomStatus(room:Room) {
  node("roomStatus").textContent=room.closed ? "房主已离开，房间已关闭。" :
    "房间 "+room.code+"　·　"+room.members.length+" / 10 人　·　"+(room.host?"可原队继续，返回大厅会关闭房间。":"等待房主开始下一局，或返回大厅。")
}
export function endPanel(game: Match, id:number, room:Room|undefined, rewards:string[]) {
  const p = game.fighters[id]
  const status = result(game,id)
  const title = ["战败","平局","胜利"][status+1]
  const mvp=matchMvp(game)
  const stats=game.rules.mode===2 ? "背刺 "+(p.backstabs??0)+"　 /　格挡成功 "+(p.parries??0) :
    "命中率 "+Math.round(100*p.hits/Math.max(1,p.shots))+"%　 /　爆头 "+p.heads
  const buttons = room && !room.host ? button("返回大厅","leave","primary") :
    button("返回大厅","leave")+button("下一张地图","next")+button("再来一局","again","primary")
  panel(title+'　·　'+game.map.zone.name,
    '<div class="honor">'+(mvp?'<strong>MVP</strong><b>'+mvp.name+'</b><span>'+mvp.kills+' 击杀　'+mvp.assists+' 助攻</span>':'')+
    '<time>'+clockText(game.time)+'</time></div>'+
    score(game,id)+'<p class="summary">'+stats+'　 /　最佳连杀 '+p.best+'</p>'+
    (room ? '<p id="roomStatus"></p>' : "")+
    (rewards.length ? '<p class="reward">军械库已解锁　'+rewards.join("　/　")+'</p>' : "")+
    '<div class="actions">'+buttons+'</div>',"result "+(status>0?"victory":"finished"),"leave")
  if (room) roomStatus(room)
}
export function pausePanel(s: Setup,online:boolean) {
  panel(online?"对局进行中":"战斗暂停",'<p>'+zones[s.map].name+'　/　'+modes[s.mode].name+'　/　'+s.goal+' 击杀'+(online?"　·　联机对局继续计时":"")+'</p>'+
    '<div class="actions">'+button("继续战斗","resume","primary")+(s.mode===1?"":button(s.mode===2?"更换近战武器":"更换武器","armory"))+
    button("操作指南","help")+button("游戏设置","settings")+button("返回大厅","leave")+'</div>',"pause","resume")
}
