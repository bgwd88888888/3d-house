import type { Cue } from './combat/model'
import type { Prefs } from './storage'
import { url } from './view/materials'

const samples:Partial<Record<Cue,[number,number,number,number]>>={
  punch:[.16,.44,1.1,.55],impact:[.16,.37,1.53,.45],crit:[.16,.44,.82,.72],
  blade:[2.079,.49,1.35,.36],shot:[4.17,.35,1.78,.46],magic:[2.079,.45,.81,.42],dodge:[4.17,.22,.66,.35],
  parry:[2.079,.48,1,.74],break:[6.09,1.15,1.22,.61],boom:[6.09,1.5,.9,.72],special:[6.09,1.7,.67,.75],
  launch:[4.17,.3,.93,.58],swap:[2.079,.45,1.83,.53]
}
const signals:Partial<Record<Cue,[number,number,number]>>={
  tap:[884,510,.068],enter:[160,620,.19],warn:[420,104,.58],go:[246,990,.22],
  win:[660,1320,.36],lose:[255,65,.56],charge:[95,870,.71],blade:[1480,250,.086],
  crit:[119,48,.123],shot:[540,38,.105],special:[56,541,.63],launch:[230,50,.18],magic:[511,1279,.2],
  impact:[180,49,.112],punch:[165,72,.115],parry:[1523,920,.21]
}
type Track='menu'|'battle'|'boss'
export class AudioBus {
  private ctx?:AudioContext
  private mix?:DynamicsCompressorNode
  private effects?:AudioBuffer
  private music=new Audio()
  private playing=''
  private last=new Map<Cue,number>()
  constructor(private prefs:Prefs){this.music.loop=true}
  unlock(){
    try{
      if(!this.ctx) {
        const ctx=this.ctx=new AudioContext()
        this.mix=ctx.createDynamicsCompressor()
        this.mix.threshold.value=-15
        this.mix.connect(ctx.destination)
        fetch(url('impact.mp3')).then(r=>r.arrayBuffer()).then(b=>ctx.decodeAudioData(b)).then(b=>this.effects=b).catch(()=>{})
      }
      if(this.ctx.state!=='running') void this.ctx.resume().catch(()=>{})
    }catch{}
  }
  track(name:Track,paused=false){
    if(!this.ctx) return
    if(!this.prefs.sound || !this.prefs.music || document.hidden){
      this.music.pause()
      return
    }
    if(this.playing!==name){
      this.music.src=url(name+'.mp3')
      this.playing=name
    }
    this.music.volume=paused?.068:name==='menu'?.22:.32
    if(this.music.paused)void this.music.play().catch(()=>{})
  }
  hide(){
    this.music.pause()
    if(this.ctx?.state==='running') void this.ctx.suspend().catch(()=>{})
  }
  play(key:Cue){
    const ctx=this.ctx
    if(!ctx || ctx.state!=='running' || !this.mix || document.hidden)return
    const now=ctx.currentTime
    if(now-(this.last.get(key)??-1)<(key==='boom'?.27:key==='crit'?.086:.052))return
    this.last.set(key,now)
    if(this.prefs.haptic && (key==='special'||key==='crit'||key==='parry'))navigator.vibrate?.(key==='special'?38:10)
    if(!this.prefs.sound)return
    const sample=samples[key],signal=signals[key]
    if(sample && this.effects){
      const node=ctx.createBufferSource(), g=ctx.createGain()
      const [start,length,pitch,volume]=sample
      node.buffer=this.effects
      node.playbackRate.value=pitch*(.94+Math.random()*.105)
      const end=now+length/node.playbackRate.value
      g.gain.setValueAtTime(volume,now)
      g.gain.setTargetAtTime(.001,end-.051,.014)
      node.connect(g);g.connect(this.mix)
      node.start(now,start,length)
    }
    if(signal){
      const [start,end,time]=signal
      const tone=ctx.createOscillator(),level=ctx.createGain()
      tone.type=key==='crit'||key==='impact'?'sine':'triangle'
      tone.frequency.setValueAtTime(start,now)
      tone.frequency.exponentialRampToValueAtTime(end,now+time)
      level.gain.setValueAtTime(start>500?.064:.125,now)
      level.gain.exponentialRampToValueAtTime(.0001,now+time)
      tone.connect(level);level.connect(this.mix)
      tone.start(now);tone.stop(now+time)
    }
  }
}
