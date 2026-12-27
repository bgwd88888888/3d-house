import { assistLabels, heroes, mobs, type GameSetup } from '../catalog'
import type { Prefs } from '../storage'
import type { World } from '../combat/model'
import { button, choice, faces, image, moveIcon, popUp, toggle } from './parts'
import { arenas } from './lobby'
import { results } from './results'

export type Sheet='info'|'pick'|'options'|'help'|'assist'|'arena'|'dummy'|'pause'|'finish'|''
function options(p:Prefs,playing:boolean){
  return popUp('游戏设置',`
    <div class="switches">
     ${toggle('sound','游戏声音',p.sound)}${toggle('music','背景音乐',p.music)}
     ${toggle('detail','高清特效',p.detail)}${toggle('haptic','震动反馈',p.haptic)}
    </div>
    <div class="row"><b>画面震动</b>${choice('shake',['关闭','轻','强'],[0,.65,1].indexOf(p.shake))}</div>
    <div class="row"><b>游戏速度</b>${choice('pace',['0.75×','1×','1.25×','1.5×'],[.75,1,1.25,1.5].indexOf(p.pace))}</div>
    <div class="row"><b>操作布局</b>${choice('touch',['自动','强制触屏'],Number(p.touch))}</div>
    <div class="actions">${button('full','全屏','full','blue')}${button('close',playing?'返回暂停':'完成','check')}</div>`)
}
function assist(d:GameSetup,playing:boolean){
  const flags=(Object.keys(assistLabels) as (keyof typeof assistLabels)[]).map(k=>toggle(k,assistLabels[k],d.assist[k])).join('')
  return popUp('我方辅助',`<p>${d.mode==='duel'?'只对你生效。开启过辅助的对局不计入标准战绩。':'闯关和挑战共用这组设置，决斗场单独保存。'}</p>
    <div class="switches">${flags}</div>
    <div class="row"><b>攻击速度</b>${choice('speed',['1×','1.5×','2×'],[1,1.5,2].indexOf(d.assist.speed))}</div>
    ${d.mode==='story'&&!playing?`<div class="row"><b>怪物密度</b>${choice('density',['1×','2×','3×'],d.density-1)}</div>`:''}
    <div class="actions">${button('reset','恢复默认','redo','blue')}${button('close','完成','check')}</div>`)
}
function info(k:number){
  const h=heroes[k]
  return popUp('职业档案',`<div class="dossier">
    <div class="bio" style="--tint:${h.color}"><img src="${image('face'+k)}" alt=""><h2>${h.name}</h2><small>Lv.999  /  ${h.role}</small>
    <b>神话 · ${h.weapon} +20</b><em>全身神装 +20　技能 MAX</em><p>${h.perk}</p></div>
    <div class="moves">${h.moves.map((m,i)=>`<div>${i?moveIcon(k,i-1):'<strong>普攻</strong>'}<b>${m}</b><span>${h.tips[i]}</span></div>`).join('')}</div>
    </div>`,'wide')
}
function guide(){
  return popUp('操作手册',`<div class="guide">
    <div><h3>走位与连招</h3><p>左摇杆移动，右手长按普攻连打。彩色按钮释放技能，金环充满可用觉醒。点击头像换人，决斗场锁定职业。</p>
    <p>红圈提示敌方落点。闪避可取消后摇，受击时消耗两格闪避脱身。命中前按防御可完美格挡，蓝条耗尽会破防。</p>
    <p>闯关每 999 连击触发 10 秒时空超载。竖屏会自动旋转画面，横握手机即可。</p></div>
    <div><h3>键盘</h3>${[['移动','W A S D'],['普攻 / 跳跃 / 闪避','J / K / L'],['四个技能','U I O P'],['觉醒 / 防御','空格 / H'],['切换职业','1 2 3 4'],['暂停 / 返回','Esc']].map(([a,b])=>`<div class="keyRow">${a}<kbd>${b}</kbd></div>`).join('')}</div>
    </div>`,'wide')
}
function pause(){
  return popUp('已暂停',`<div class="pauseGrid">
    ${button('resume','继续战斗','play') }${button('assist','我方辅助','challenge','blue')}
    ${button('options','游戏设置','gear','blue')}${button('info','查看技能','book','blue')}
    ${button('retry','重新开始','redo','blue')}${button('leave','退出战斗','home','blue')}
  </div>`)
}
export function sheet(id:Sheet,d:GameSetup,p:Prefs,w:World|null) {
  switch(id){
    case 'pick':return popUp('选择职业',`<div class="pick">${faces(d.hero)}</div>`)
    case 'info':return info(w?.player.kind??d.hero)
    case 'assist':return assist(w?.setup??d,!!w)
    case 'options':return options(p,!!w)
    case 'help':return guide()
    case 'arena':return popUp('选择场地',arenas(d,p),'wide')
    case 'dummy':return popUp('选择对手',`<div class="dummy">${mobs.map((name,i)=>button('mob:'+i,name,'next',i===d.dummy?'yellow':'blue')).join('')}</div>`)
    case 'pause':return pause()
    case 'finish':return results(w!)
    default:return ''
  }
}
