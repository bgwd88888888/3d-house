import { artwork, boosted, heroes, mobs, modes, ranks, stages, type GameSetup } from '../catalog'
import type { Prefs } from '../storage'
import { button,choice,faces,head,image,symbol,toggle } from './parts'
import { icon,logo,type Icon } from './symbols'

export type Page='home'|'story'|'duel'|'extras'
function mainLink(action:string,title:string,sub:string,img:Icon,tone:string){
  return `<button class="portal ${tone}" data-do="${action}">${icon(img)}<strong>${title}</strong><small>${sub}</small>${icon('go')}</button>`
}
export function home(p:Prefs){
  const h=heroes[p.hero]
  return `<section class="home screen">
  <div class="night" style="background-image:url('${image('key'+p.hero)}')"></div>
  <div class="rain"></div>
  <div class="tools">
  ${symbol('sound',p.sound?'静音':'开启声音',p.sound?'sound':'mute')}
  ${symbol('help','操作说明','book')}
  ${symbol('full','全屏','full')}
  ${symbol('options','设置','gear')}
  </div>
  <div class="launch">
   ${logo()}
   <nav>
   ${mainLink('story','主线闯关','STORY','map','yellow')}
   ${mainLink('duel','决斗场','1 VS 1','duel','pink')}
   ${mainLink('extras','挑战模式','ARCADE','challenge','blue')}
   </nav>
  </div>
  <div class="roster" style="--tint:${h.color}">
    <button class="profile" data-do="info"><em>Lv.999</em><strong>${h.name}</strong>${icon('next')}</button>
    ${faces(p.hero)}
  </div>
  </section>`
}
function buffs(d:GameSetup){
  return `<button class="chip" data-do="assist">${icon('challenge')} 我方辅助 <b>${boosted(d.assist)?'开':'关'}</b></button>`
}
function stageThumb(i:number,index:number,p:Prefs){
  const s=stages[i]
  return `<button class="level ${index===i?'picked':''}" data-do="stage:${i}" aria-pressed="${index===i}" style="background-image:url('${image('map'+artwork[i])}')">
    <em>0${i+1}</em>${(p.beaten&(1<<i))?icon('check'):''}<span>${s.name}</span></button>`
}
function deployBar(d:GameSetup,description:string,label:string){
  return `<footer><button class="deployHero" data-do="pick"><img src="${image('face'+d.hero)}" alt="">${heroes[d.hero].name}${icon('next')}</button>
  <div class="readout">${description}</div>${button('go',label,'go')}</footer>`
}
export function chapters(d:GameSetup,p:Prefs){
  const s=stages[d.stage]
  return `<section class="screen lobby">
  ${head('主线闯关','STORY  /  08',buffs(d))}
  <div class="atlas">${stages.map((_,i)=>stageThumb(i,d.stage,p)).join('')}</div>
  ${deployBar(d,`<b>首领 · ${s.boss}　场地 · ${s.hazard}</b><span>${s.hint}</span>`,d.stage?'从此关开始':'开始闯关')}
  </section>`
}
export function versus(d:GameSetup,p:Prefs){
  const side=(cpu:boolean)=>{
    const k=cpu?d.rival:d.hero,h=heroes[k]
    return `<div class="side ${cpu?'enemy':''}"><div class="portraitArt" style="background-image:url('${image('key'+k)}')"></div>
    <div class="sideName"><em>${cpu?'CPU':'1P'}</em><strong>${h.name}</strong></div>
    ${faces(k,cpu?'rival':'hero')}</div>`
  }
  return `<section class="screen lobby">
    ${head('决斗场','DUEL  /  '+p.victories+' 胜 '+(p.duels-p.victories)+' 负',buffs(d))}
    <div class="duelCard">${side(false)}<b class="vs">VS</b>${side(true)}</div>
    <div class="duelPicker">
    <div><b>人机难度</b>${choice('rank',ranks,d.rank)}</div>
    <div><b>赛制</b>${choice('rounds',['单局','三局两胜'],d.bestOf===1?0:1)}</div>
    </div>
    <footer><button class="arena" data-do="arena"><img src="${image('map'+artwork[d.stage])}" alt="">${stages[d.stage].name}${icon('next')}</button>
    <div class="readout"><b>${boosted(d.assist)?'辅助对战':'标准对战'} · 75 秒</b><span>${['熟悉招式，反应较慢','会主动走位，偶尔格挡','会追击浮空并闪避反击','善于连招与抓收招时机','快速反制，会抓防守空隙'][d.rank]}</span></div>
    ${button('go','开始决斗','duel','pink')}</footer>
  </section>`
}
export function extras(d:GameSetup,p:Prefs){
  const training=d.mode==='practice', rush=d.mode==='rush'
  const tabs=(['rush','endless','practice'] as const).map(mode=>`<button class="${d.mode===mode?'chosen':''}" data-do="mode:${mode}">${modes[mode]}</button>`).join('')
  return `<section class="screen lobby">
  ${head('挑战模式','ARCADE',buffs(d))}
  <div class="extras"><div class="choices tabs">${tabs}</div>
    <div class="challengeSetup">
    <button class="arenaArt" data-do="arena" style="background-image:url('${image('map'+artwork[d.stage])}')">${training||rush?`<img class="showcase" src="${image((training?'dummy':'boss')+(training?d.dummy:d.stage))}" alt="">`:''}<b>${stages[d.stage].name} ${icon('next')}</b></button>
    <div class="setup">
    ${training?`<div class="row"><b>对手</b><button class="chip" data-do="dummy">${mobs[d.dummy]} ${icon('next')}</button></div>
    <div class="row"><b>数量</b>${choice('count',[1,5,10,20],[1,5,10,20].indexOf(d.count))}</div>
    <div class="switches">${toggle('passive','木桩模式',d.passive)}${toggle('immortal','锁定敌方血量',d.immortal)}</div>`:rush?`<h2>${stages[d.stage].boss}</h2><p>${d.single?'只挑战当前首领，可以反复练习。':'从当前关开始，连续挑战到时间尽头。'}</p>${choice('run',['连续挑战','单挑首领'],Number(d.single))}`:`<h2>无限怪潮</h2><p>敌人会越来越强。最高纪录为第 ${p.endless} 波。</p><div class="row"><b>怪物密度</b>${choice('density',['1×','2×','3×'],d.density-1)}</div>`}
    </div></div></div>
  ${deployBar(d,`<b>最高连击  ${p.combo} HIT</b><span>${heroes[d.hero].weapon}  +20</span>`,'开始挑战')}
  </section>`
}
export function arenas(d:GameSetup,p:Prefs){
  return `<div class="atlas">${stages.map((_,i)=>stageThumb(i,d.stage,p)).join('')}</div>`
}
