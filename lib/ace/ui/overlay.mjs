import { g, H } from '../flight.mjs'
import { difficulties, durationText, items, loadout, pad } from '../rules.mjs'
import { ui } from '../session.mjs'
import { logs, records } from '../storage.mjs'
import { box, coarse, ctx, cyan, gold, ink, ramp, slab, text, viewport, numeral } from '../view/canvas.mjs'
import { icon } from '../view/symbols.mjs'
import { panel, primaryButton, secondaryButton } from './buttons.mjs'
import { buttonY, homeY, pageSize } from './layout.mjs'

function drawStats(y) {
  const {level,statsPage,statsTab}=ui
  const rows=logs[level][statsTab]
  const ranked=statsTab==='ranking'
  text(difficulties[level].name+' · 本地战绩',240,y-285,28,gold,900)
  for(const [i,title] of ['积分榜 · 前 10','最近 30 局'].entries()) {
    const active=ranked===(i===0), x=147+i*186
    box(x-89,y-253,178,46,15,active?gold:ink)
    text(title,x,y-230,17,active?ink:'white')
  }
  if(!rows.length) text(ranked?'完成一局后，分数会记在这里':'暂无对局记录',240,y-12,18,'#b7e5ff')
  const start=statsPage*pageSize
  rows.slice(start,start+pageSize).forEach((row,i)=>{
    const yy=y-163+i*70, rank=start+i+1
    panel(50,yy-29,380,63,12)
    const color=ranked&&rank<=3?gold:'#b4d9ec'
    text(pad(rank),78,yy+2,19,color)
    text(row.score+' 分',108,yy-10,18,'white',900,'left')
    if(!row.date) {
      text('旧版最高分',108,yy+15,14,'#b4d9ec',600,'left')
      return
    }
    const date=new Date(row.date)
    const stamp=pad(date.getMonth()+1)+'/'+pad(date.getDate())+'  '+pad(date.getHours())+':'+pad(date.getMinutes())
    text(stamp,414,yy-10,14,'#b4d9ec',600,'right')
    const detail='第 '+row.wave+' 波   '+durationText(row.elapsed)+'   击毁 '+row.kills+'   连击 '+row.peak
    text(detail,108,yy+15,14,'#c5e9ff',600,'left')
    if(row.restarted) text('重开',414,yy+15,14,gold,700,'right')
  })
  const pages=Math.ceil(rows.length/pageSize)
  if(pages>1) {
    text((statsPage+1)+' / '+pages,240,y+191,17)
    if(statsPage>0) text('‹ 上一页',118,y+191,17,'#bdeaff')
    if(statsPage+1<pages) text('下一页 ›',362,y+191,17,'#bdeaff')
  }
}
function manual(y) {
  text(coarse?'横滑移动，上划或点右下角轰炸':'鼠标或 A / D 移动，空格轰炸，P 暂停',240,y-260,18,cyan)
  const tips=[
    '自动开火，贴近红弹擦过也能给轰炸充能',
    '对准黄圈自动投弹，击毁地面目标加 22% 能量',
    '每 20 连击超频 6 秒，金环超级武器持续 15 秒',
    '瞄准两翼拆掉炮台，轰炸可打断首领攻击',
    '经典掉心时随机降一级装备，受击无敌 1.5 秒',
    '首领连战满配出击，独立保存，不计入积分榜'
  ]
  tips.forEach((tip,i)=>text(tip,240,y-225+i*28,15.5,'#d7edff',650))
  const effects=['恢复一颗心，最多五颗','每级加快 20%','每级伤害提升 30%','最多五路同时开火','自动追踪前方敌机','抵挡一次伤害','最多两架协同开火','吸附附近道具 15 秒','清弹并伤害全场敌机']
  Object.keys(items).forEach((id,i)=>{
    const yy=y-46+i*33
    icon(id,74,yy,23,items[id][1])
    text(items[id][0],98,yy,16,'white',800,'left')
    text(effects[i],207,yy,15,'#c2edff',600,'left')
  })
}
function report(y) {
  const {level}=ui
  numeral(g.score,240,y-132,47)
  text(g.rush?'首领击破  '+(g.won?5:g.wave/5-1)+' / 5':difficulties[level].name+'最高分  '+records[level],240,y-88,18,gold)
  const values=[durationText(g.elapsed),g.kills,g.peak,g.grazes]
  ;['存活时间','击毁','最高连击','擦弹'].forEach((v,i)=>{
    text(v,100+i*94,y-43,15,'#9bdfff')
    numeral(values[i],100+i*94,y-14,23)
  })
  text(g.rush?'首领连战 · '+difficulties[level].name:'第 '+g.wave+' 波   ·   对地轰炸 '+g.groundKills+' 次',240,y+24,17,cyan)
  loadout.forEach((id,i)=>{
    icon(id,77+i*59,y+66,22,items[id][1])
    text(g[id],98+i*59,y+66,16)
  })
}
export function overlay() {
  const {mode,level}=ui
  const {margin,above,below}=viewport
  ctx.fillStyle='#010c23bd'
  ctx.fillRect(-margin,-above,480+2*margin,H+above+below)
  const y=H/2, help=mode==='help', over=mode==='over'
  const h=mode==='stats'?672:help?710:over?516:438
  slab(27,y-h/2,426,h,ramp(0,y-h/2,0,y+h/2,'#0f3d64','#031329'),'#90dfff',1.7,21)
  if(mode==='stats') {
    drawStats(y)
    return primaryButton(buttonY(),'返回首页')
  }
  if(mode==='replace') {
    const run=ui.run.state
    text('新开一局？',240,y-140,30,gold)
    text(difficulties[level].name+'  ·  第 '+run.wave+' 波  ·  '+run.score+' 分',240,y-75,19)
    text('当前进度将被替换，战绩会保留在对局记录中',240,y-30,16,'#b3e9ff')
    primaryButton(buttonY(),'确认重开')
    text('取消',240,homeY(),18)
    return
  }
  text(help?'飞行手册':over?(g.won?'全境制霸':'本次战报'):'已暂停',240,y-h/2+51,32,gold,900)
  if(help) manual(y)
  else if(over) report(y)
  else {
    const stage=g.rush?'连战 '+g.wave/5+' / 5':'第 '+g.wave+' 波'
    text(difficulties[level].name+'  ·  '+stage+'  ·  '+g.score+' 分',240,y-96,19)
    text('重新开始会清空本局进度',240,y-57,16,'#bbdfff')
    secondaryButton(240,y+92,284,49,'重新开始')
  }
  primaryButton(buttonY(),help?'知道了':over?'再来一局':'继续游戏')
  if(!help) text(over?'返回首页换难度':'保存并返回首页',240,homeY(),18,'#e5f8ff')
}
