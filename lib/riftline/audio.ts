import type { Replay, SceneFrame } from "./replay"
import { radio } from "./radio"
import { ambience } from "./ambience"
import { asset } from "./assets"
import { bearing, distance, origin, visible } from "./battle/geometry"
import type { Match, Point } from "./battle/types"
import { blade, type Setup } from "./catalog"
import { flyby, report } from "./sound/acoustics"
import { gunfire } from "./sound/gunfire"
import { meleeImpact, meleeSwing } from "./sound/melee"
import { mechanics } from "./sound/mechanics"

export function sound(setup:Setup) {
  let ctx: AudioContext, master: GainNode, noise: AudioBuffer
  const bank: AudioBuffer[] = []
  const calls = radio()
  const field = ambience()
  const shots = gunfire(tone,sample)
  const action = mechanics()
  let nextPass=0
  const music = new Audio()
  music.loop = true
  let lobby = true
  const steps = new Float32Array(10)
  function unlock() {
    if (ctx) {
      if (ctx.state==="suspended") void ctx.resume()
      return
    }
    ctx = new AudioContext()
    master = ctx.createGain()
    const comp = ctx.createDynamicsCompressor()
    comp.threshold.value=-16
    comp.knee.value=14
    comp.attack.value=.002
    comp.release.value=.14
    // Preserve quiet positional cues and leave headroom when several shots coincide.
    const ceiling=ctx.createWaveShaper()
    ceiling.curve=Float32Array.from({length:257},(_,i)=>{
      const x=(i-128)/128
      return Math.abs(x)<.64 ? x : Math.sign(x)*(.64+.31*Math.tanh((Math.abs(x)-.64)/.31))
    })
    master.connect(comp).connect(ceiling).connect(ctx.destination)
    noise = ctx.createBuffer(1,ctx.sampleRate,ctx.sampleRate)
    const data = noise.getChannelData(0)
    for(let i=0;i<data.length;i++) data[i]=Math.random()*2-1
    for (const [i,name] of ["fx8","fx3","radio"].entries()) {
      fetch(asset(name+".mp3")).then(r=>r.arrayBuffer()).then(b=>ctx.decodeAudioData(b)).then(b=>{bank[i]=b}).catch(()=>{})
    }
    music.src = asset("anthem.mp3")
    update(lobby)
  }
  function update(menu:boolean) {
    lobby=menu
    if (menu || !setup.volume || !setup.ambient) field.stop()
    if (menu || !setup.volume) resetListener()
    if (!ctx) return
    master.gain.value=setup.volume*.008
    music.volume=setup.volume*.0027
    if (setup.music && menu && setup.volume>0) music.play().catch(()=>{})
    else music.pause()
  }
  function tone(freq:number, end:number, volume:number, duration:number, delay=0, pan=0, hiss=false, sweepTo?:number) {
    if (!ctx || !setup.volume) return
    const start=ctx.currentTime+delay
    const gain=ctx.createGain(), panner=ctx.createStereoPanner()
    if (sweepTo===undefined) gain.gain.setValueAtTime(volume,start)
    else {
      gain.gain.setValueAtTime(volume*.13,start)
      gain.gain.linearRampToValueAtTime(volume,start+.019)
    }
    gain.gain.exponentialRampToValueAtTime(.0001,start+duration)
    panner.pan.setValueAtTime(pan,start)
    if (sweepTo!==undefined) panner.pan.linearRampToValueAtTime(sweepTo,start+.043)
    gain.connect(panner).connect(master)
    if (hiss) {
      const src=ctx.createBufferSource(), filter=ctx.createBiquadFilter()
      filter.type=sweepTo===undefined ? "lowpass" : "bandpass"
      if (sweepTo!==undefined) filter.Q.value=2.8
      filter.frequency.setValueAtTime(freq,start)
      filter.frequency.exponentialRampToValueAtTime(end,start+duration)
      src.buffer=noise
      src.connect(filter).connect(gain)
      src.start(start,0,duration)
    } else {
      const src=ctx.createOscillator()
      src.frequency.setValueAtTime(freq,start)
      src.frequency.exponentialRampToValueAtTime(end,start+duration)
      src.connect(gain)
      src.start(start)
      src.stop(start+duration)
    }
  }
  function sample(i:number, offset:number, rate:number, volume:number, pan:number, cutoff:number) {
    if (!bank[i]) return
    const b=ctx.createBufferSource(), gain=ctx.createGain(), panner=ctx.createStereoPanner()
    b.buffer=bank[i]
    b.playbackRate.value=rate
    gain.gain.value=volume
    panner.pan.value=pan
    if (cutoff<10500) {
      const filter=ctx.createBiquadFilter()
      filter.type="lowpass"
      filter.frequency.value=cutoff
      filter.Q.value=-2
      b.connect(filter).connect(gain)
    } else b.connect(gain)
    gain.connect(panner).connect(master)
    b.start(0,offset,i ? 2.3 : .83)
  }
  function click() {
    tone(1600,730,.095,.083)
    tone(7600,800,.14,.045,0,0,true)
  }
  function spatial(game:SceneFrame,id:number,pos:Point) {
    const p=game.fighters[id]
    const d=distance(p,pos)
    return { gain: .47/(1+.15*d), pan:Math.sin(bearing(p,pos).yaw-p.yaw)*.91 }
  }
  let previousId=-1
  function resetListener() {
    steps.fill(0)
    action.reset()
    nextPass=0
  }
  function tick(live:Match,listener:number,replay?:Replay) {
    if (!ctx || !setup.volume) return
    if (setup.ambient && !live.finished) {
      const alert=live.fighters[listener].heat>.01 || live.events.some(e=>e.type==="blast" || e.type==="ping" || e.type==="hit" && e.target===listener)
      field.play(ctx,master,live.map.zone.theme,alert)
    }
    if (setup.voice && bank[2]) calls.tick(ctx,master,bank[2],live,listener)
    const game=replay?.frame ?? live, id=replay?.killer ?? listener
    if (previousId!==id) resetListener()
    previousId=id
    const p=game.fighters[id]
    for (const q of game.fighters) {
      if (game.time<steps[q.id] || q.speed<.9 || !q.hp || !q.grounded) continue
      steps[q.id]=game.time+1.85/q.speed
      if (q.id===id) {
        tone(370,70,p.crouch?.07:.26,.116,0,0,true)
        continue
      }
      if (q.crouch || distance(p,q)>14) continue
      const {gain,pan}=spatial(game,id,q)
      const clear=visible(origin(p),origin(q),live.map.solids)
      const volume=gain*(clear?1:.39)*(q.team===p.team?.42:1)*(q.sprint?1.14:.84)
      tone(clear?613:280,60,volume,.13,0,pan,true)
      tone(2420,360,volume*.31,.079,.024,pan,true)
    }
    let fired=false,pass:ReturnType<typeof flyby>
    for (const e of game.events) {
      const self=e.from===id
      const source=game.fighters[e.from]
      if (e.type==="shot" || e.type==="blast") {
        const boom=e.type==="blast"
        const mix=self && !boom ? {gain:1,pan:0,cutoff:16000} : report(p,boom ? e.pos! : origin(source),live.map.solids)
        if (mix.gain>.022) shots.fire(e.weapon ?? 0,boom,mix)
        if (self && !boom && e.weapon===p.gun) fired=true
        if (!self && !boom && !replay && ctx.currentTime>=nextPass) {
          const candidate=flyby(p,source,e,game.events,live.map.solids)
          if (candidate && (!pass || candidate.strength>pass.strength)) pass=candidate
        }
        continue
      }
      if (e.type==="ping" && game.fighters[e.from].team===p.team && !replay) {
        tone(880,1110,.16,.13)
        tone(1530,1120,.12,.15,.09)
      } else if (e.type==="slash") {
        const {gain,pan}=self ? {gain:1,pan:0} : spatial(game,id,source)
        meleeSwing(tone,e,self,gain,pan)
      } else if (e.type==="parry") {
        const {gain,pan}=self || e.target===id ? {gain:1,pan:0} : spatial(game,id,source)
        tone(7200,1600,.56*gain,.16,0,pan,true)
        tone(2440,2110,.19*gain,.33,.006,pan)
        tone(3860,3590,.1*gain,.21,.009,pan)
      } else if (e.type==="bounce") {
        const {gain,pan}=spatial(game,id,e.pos!)
        tone(1120,790,gain*.36,.14,0,pan)
        tone(5610,416,gain*.78,.099,0,pan,true)
      } else if (self && (e.type==="swap"||e.type==="throw")) {
        for (const delay of [0,.12]) {
          tone(5800,500,.21,.11,delay,0,true)
          tone(710,179,.13,.089,delay)
        }
      } else if (e.type==="hit") {
        if (e.weapon===blade && (self || e.target===id)) meleeImpact(tone,e.melee)
        if (self) tone(1430,690,.19,.093)
        if (e.target===id) tone(173,61,.52,.23)
      } else if (e.type==="kill" && self) {
        tone(e.head?2310:1280,2060,.2,.31)
        tone(460,83,.31,.22)
      }
    }
    const cue=action.tick(p,fired)
    if (cue) shots.mechanism(cue)
    if (pass) {
      shots.pass(pass)
      nextPass=ctx.currentTime+.23
    }
  }
  return { unlock, click, tick, update, pause:field.stop, reset:()=>{resetListener();calls.reset();field.stop()} }
}
