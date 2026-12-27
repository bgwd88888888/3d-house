import { newWorld, revive, startRound } from './combat/campaign'
import { advance } from './combat/step'
import { duel, type World } from './combat/model'
import type { GameSetup } from './catalog'
import { draw } from './view/scene'
import { gamePad } from './ui/controller'
import { Input } from './ui/input'
import { save, type Prefs } from './storage'
import type { Display } from './viewport'
import type { AudioBus } from './audio'

const step=1/60
export class Run {
  world:World|null=null
  paused=false
  private last=0
  private clock=0
  private id=0
  private refresh=()=>{}
  private ctx:CanvasRenderingContext2D
  private input:Input
  private result=false
  private saved=false
  private display:Display={touch:false,left:0,right:0,top:0}
  private tune=''
  constructor(private p:Prefs,private sound:AudioBus,private canvas:HTMLCanvasElement,private pad:HTMLElement,private finish:()=>void){
    this.ctx=canvas.getContext('2d',{alpha:false})!
    this.input=new Input(pad,()=>this.active(),()=>innerHeight>innerWidth)
  }
  active(){return !!this.world && !this.paused && this.world.status==='play'}
  begin(s:GameSetup){
    this.world=newWorld(s)
    this.saved=false
    this.pad.classList.toggle('pk',duel(this.world))
    this.refresh=gamePad(this.pad,this.world)
    this.continue()
  }
  continue(){
    const w=this.world
    if(!w)return
    if(w.status==='round'){
      if(w.roundWinner!==0)w.round++
      startRound(w)
    }
    if(w.status==='revive')revive(w)
    this.last=0;this.clock=0;this.paused=false;this.result=false;this.input.clear()
    cancelAnimationFrame(this.id)
    this.id=requestAnimationFrame(this.frame)
    this.sync()
  }
  stop(){
    if(this.world)this.checkpoint(this.world)
    this.paused=true;this.input.clear();cancelAnimationFrame(this.id)
    this.sync()
  }
  leave(){
    if(this.world)this.checkpoint(this.world)
    this.world=null
    this.stop()
    this.pad.replaceChildren()
  }
  sync(){
    const w=this.world
    const track=!w?'menu':duel(w)||w.bossWave?'boss':'battle'
    this.tune=track
    this.sound.track(track,!!w && (this.paused || w.status!=='play'))
  }
  viewport(display:Display){
    this.display=display
    this.repaint()
  }
  repaint(){
    if(this.world) {
      this.refresh()
      draw(this.ctx,this.world,!this.p.detail,this.p.shake,this.canvas.width,this.canvas.height,this.display)
    }
  }
  private checkpoint(w:World){
    if(duel(w))return
    if(w.setup.mode==='endless')this.p.endless=Math.max(this.p.endless,w.wave)
    if(w.setup.mode==='story' && w.transition)this.p.beaten|=1<<w.stage
    this.p.combo=Math.max(this.p.combo,w.best)
    save(this.p)
  }
  private record(w:World){
    if((w.setup.mode==='story' && w.transition && !(this.p.beaten&(1<<w.stage))) || w.status!=='play'){
      this.checkpoint(w)
    }
    if(this.saved || !duel(w) || w.assistUsed || (w.status!=='victory'&&w.status!=='defeat'))return
    this.p.duels++
    if(w.status==='victory') this.p.victories++
    this.saved=true
    save(this.p)
  }
  private frame=(now:number)=>{
    const w=this.world
    if(!w || this.paused)return
    this.clock+=Math.min(this.last?(now-this.last)/1000:step,.087)*this.p.pace
    this.last=now
    if(this.clock<step){
      this.id=requestAnimationFrame(this.frame)
      return
    }
    while(this.clock>=step && w.status==='play'){
      advance(w,this.input.sample(),step)
      this.clock-=step
    }
    if((duel(w)||w.bossWave)!==(this.tune==='boss')) this.sync()
    for(const cue of w.sounds)this.sound.play(cue)
    w.sounds.clear()
    this.record(w)
    this.repaint()
    if(w.status!=='play'){
      if(!this.result){
        this.result=true;this.input.clear()
        this.sync()
        this.finish()
      }
      return
    }
    this.id=requestAnimationFrame(this.frame)
  }
}
