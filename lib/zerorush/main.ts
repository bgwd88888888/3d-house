import { assistLabels, boosted, clean, defaultSetup, type Assists } from './catalog'
import { AudioBus } from './audio'
import { Run } from './game'
import { restore, save } from './storage'
import { chapters, extras, home, versus, type Page } from './ui/lobby'
import { sheet, type Sheet } from './ui/dialogs'
import { fullscreen, hostedOnSites, layout } from './viewport'
import { loadArt, url } from './view/materials'

const prefs=restore()
const d={...defaultSetup(),hero:prefs.hero,stage:prefs.stage,rank:prefs.difficulty,rival:prefs.rival,
  bestOf:prefs.bestOf,density:prefs.density,assist:prefs.arcade}
const el=(id:string)=>document.getElementById(id)!
const root=el('app'),menu=el('menu'),overlay=el('overlay'),canvas=el('fight') as HTMLCanvasElement
const combat=el('combat'),loading=el('loading')
const audio=new AudioBus(prefs)
const game=new Run(prefs,audio,canvas,el('pad'),()=>show('finish'))
let page:Page='home',modal:Sheet='',noticeId=0, loadingArt=false
root.style.setProperty('--backdrop',`url("${url('key1.webp')}")`)
root.style.setProperty('--skills',`url("${url('skills.webp')}")`)

function resize(){
  game.viewport(layout(root,canvas,prefs))
}
function notify(msg:string){
  el('notice').textContent=msg
  clearTimeout(noticeId)
  noticeId=window.setTimeout(()=>el('notice').textContent='',2300)
}
function show(name:Sheet){
  modal=name
  overlay.innerHTML=sheet(modal,d,prefs,game.world)
}
function drawMenu(){
  const playing=!!game.world
  root.classList.toggle('playing',playing)
  menu.hidden=playing;combat.hidden=!playing
  if(!playing) menu.innerHTML=page==='home'?home(prefs):page==='story'?chapters(d,prefs):page==='duel'?versus(d,prefs):extras(d,prefs)
  show(modal)
}
function changePage(to:Page){
  page=to;modal=''
  d.mode=to==='duel'?'duel':to==='extras'?'rush':'story'
  d.assist=to==='duel'?prefs.versus:prefs.arcade
  d.stage=to==='story'?prefs.stage:0
  drawMenu()
}
let art:Promise<void>|null=null
let requestId=0
function preload(){
  if(!art){
    art=loadArt(percent=>{
      el('loaded').textContent=percent+'%'
      loading.style.setProperty('--loaded',percent+'%')
    }).catch(e=>{art=null;throw e})
  }
  return art
}
async function begin(){
  if(loadingArt)return
  const id=++requestId
  loadingArt=true
  loading.hidden=false
  try{
    await preload()
    if(id!==requestId)return
    modal=''
    game.begin(d)
    drawMenu()
    if(document.hidden)pause()
  }catch{
    if(id===requestId)notify('资源未能载入，请检查网络后重新开始')
  }finally{
    if(id===requestId){loadingArt=false;loading.hidden=true}
  }
}
function cancelLoading(){
  requestId++
  loadingArt=false
  loading.hidden=true
}
function pause(){
  if(game.active()) {game.stop();show('pause')}
}
function close(){
  if(modal==='finish')return
  if(modal==='pause'){show('');game.continue()}
  else if(game.world)show('pause')
  else if(modal)show('')
  else changePage('home')
}
function setting(key:string,i:number){
  switch(key){
    case 'sound':case 'music':case 'haptic':case 'detail':case 'touch':
      prefs[key]=key==='touch'?!!i:!prefs[key]
      if(key==='haptic'&&prefs.haptic && !navigator.vibrate)notify('此设备或浏览器不支持震动反馈')
      if(key==='touch'||key==='detail')resize()
      audio.track(game.world?game.world.bossWave||d.mode==='duel'?'boss':'battle':'menu',!!game.world)
      return true
    case 'shake':prefs.shake=[0,.65,1][i];return true
    case 'pace':prefs.pace=[.75,1,1.25,1.5][i];return true
  }
  return false
}
function configure(key:string,i:number){
  const a=d.assist
  if(key in assistLabels){
    const flag=key as keyof Omit<Assists,'speed'>
    a[flag]=!a[flag]
  }else if(key==='speed')a.speed=[1,1.5,2][i]
  else if(key==='reset') {
    Object.assign(a,clean())
    if(!game.world && d.mode==='story')prefs.density=d.density=1
  }else return false
  if(game.world){
    Object.assign(game.world.setup.assist,a)
    game.world.assistUsed ||= boosted(a)
    game.repaint()
  }
  return true
}
function choose(key:string,i:number,arg:string){
  switch(key){
    case 'hero':d.hero=prefs.hero=i;modal='';break
    case 'rival':d.rival=prefs.rival=i;break
    case 'stage':d.stage=i;if(page==='story') prefs.stage=i;modal='';break
    case 'rank':d.rank=prefs.difficulty=i;break
    case 'rounds':d.bestOf=prefs.bestOf=i?3:1;break
    case 'mode':d.mode=arg as 'endless'|'practice'|'rush';break
    case 'mob':d.dummy=i;modal='';break
    case 'passive':d.passive=!d.passive;break
    case 'immortal':d.immortal=!d.immortal;break
    case 'count':d.count=[1,5,10,20][i];break
    case 'density':d.density=prefs.density=i+1;break
    case 'run':d.single=i===1;break
  }
}
function handle(command:string){
  const [key,arg]=command.split(':'),i=Number(arg)
  if(loadingArt){
    if(key==='cancel')cancelLoading()
    return
  }
  audio.unlock()
  if(key!=='sound')audio.play('tap')
  game.sync()
  switch(key){
    case 'story':case 'duel':case 'extras':changePage(key);return
    case 'close':case 'back':close();return
    case 'pause':pause();return
    case 'info':case 'pick':case 'assist':case 'arena':case 'help':case 'options':case 'dummy':show(key);return
    case 'go':case 'retry':void begin();return
    case 'round':case 'resume':case 'revive':show('');game.continue();return
    case 'leave':game.leave();modal='';drawMenu();return
    case 'full':void fullscreen(notify);return
  }
  if(!setting(key,i) && !configure(key,i))choose(key,i,arg)
  save(prefs)
  drawMenu()
}
root.addEventListener('click',e=>{
  const action=(e.target as Element).closest<HTMLElement>('[data-do]')?.dataset.do
  if(action)handle(action)
})
window.addEventListener('keydown',e=>{
  if(e.repeat)return
  if(e.key==='Escape') {
    if(loadingArt){cancelLoading();return}
    if(game.active())pause()
    else close()
  }
  if(!game.world && page==='home' && !modal && /^Digit[1-4]$/.test(e.code))handle('hero:'+(Number(e.code.slice(-1))-1))
})
root.addEventListener('contextmenu',e=>e.preventDefault())
document.addEventListener('visibilitychange',()=>{
  if(document.hidden){pause();audio.hide()}
  else resize()
})
window.addEventListener('pagehide',()=>{pause();audio.hide()})
window.addEventListener('blur',pause)
document.addEventListener('fullscreenchange',resize)
window.addEventListener('resize',resize)
window.visualViewport?.addEventListener('resize',resize)
resize();drawMenu()
window.setTimeout(()=>{
  void preload().then(()=>{
    if(location.protocol==='https:' && !hostedOnSites() && 'serviceWorker' in navigator && !window.zrFiles){
      void navigator.serviceWorker.register('./sw.js').catch(()=>{})
    }
  }).catch(()=>{})
},550)
