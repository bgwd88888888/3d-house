import { comboRank, heroes, ranks, stages } from '../catalog'
import type { World } from '../combat/model'
import { button, duration, image } from './parts'

function clearScreen(w:World){
  const k=w.player.kind
  const single=w.setup.mode==='rush' && w.setup.single
  const title=single?'首领击破':w.setup.mode==='rush'?'连战制霸':'通关成功'
  const subtitle=single?stages[w.stage].boss:`${w.stage-w.setup.stage+1} 关完成　${!w.revived?'一命通关':'复活 '+w.revived+' 次'}`
  const stats=[['用时',duration(w.elapsed)],['击破',w.killed.toLocaleString()],['最高连击',w.best.toLocaleString()]]
  return `<aside class="shade"><section class="dialog victory" style="--tint:${heroes[k].color}">
    <div class="clearArt" style="background-image:linear-gradient(90deg,#080e28 5%,#0c133da8 39%,transparent 72%),url('${image('key'+k)}')">
      <small>${w.assistUsed?'辅助挑战':'标准挑战'}　/　${heroes[k].name}</small>
      <h1>${title}</h1>
      <b>${subtitle}</b>
    </div>
    <div class="record">
      <div><small>连击评级</small><strong>${comboRank(w.best)}</strong></div>
      ${stats.map(([key,value])=>`<div><small>${key}</small><b>${value}</b></div>`).join('')}
    </div>
    <div class="actions">${button('leave','返回','back','blue')}${button('retry','再来一局','redo')}</div>
  </section></aside>`
}

export function results(w:World){
  const duel=w.setup.mode==='duel',win=w.status==='victory'
  if(win && !duel)return clearScreen(w)
  const round=w.status==='round',revive=w.status==='revive'
  const title=round?w.result:revive?'倒地了':win?'决斗胜利':'决斗落败'
  const lead=duel?`${ranks[w.setup.rank]} · ${heroes[w.setup.rival].name}  /  ${w.assistUsed?'辅助对战':'标准对战'}`:`${heroes[w.player.kind].name} · 最高 ${w.best} 连击`
  return `<aside class="shade"><section class="dialog summary">
    <small>${lead}</small>
    <h1>${title}</h1>
    <div class="score">${duel?w.wins+'  :  '+w.losses:'击破 '+w.killed+'　用时 '+duration(w.elapsed)}</div>
    <div class="actions">${button('leave','返回','back','blue')}
    ${revive?button('revive','原地复活','challenge'):round?button('round',w.roundWinner===0?'重赛':'下一回合','go'):button('retry','再来一局','redo')}</div>
  </section></aside>`
}
