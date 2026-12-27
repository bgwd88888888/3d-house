import type { Replay, SceneFrame } from "./replay"
import { radio } from "./radio"
import { ambience } from "./ambience"
import { asset } from "./assets"
import { bearing, distance, origin, visible } from "./battle/geometry"
import type { Match, Point } from "./battle/types"
import type { Setup } from "./catalog"

export function sound(setup:Setup) {
  let ctx: AudioContext, master: GainNode, noise: AudioBuffer
  const bank: AudioBuffer[] = []
  const calls = radio()
  const field = ambience()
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
    master.connect(comp).connect(ctx.destination)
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
    if (!ctx) return
    master.gain.value=setup.volume*.008
    music.volume=setup.volume*.0027
    if (setup.music && menu && setup.volume>0) music.play().catch(()=>{})
    else music.pause()
  }
  function tone(freq:number, end:number, volume:number, duration:number, delay=0, pan=0, hiss=false) {
    if (!ctx || !setup.volume) return
    const start=ctx.currentTime+delay
    const gain=ctx.createGain(), panner=ctx.createStereoPanner()
    gain.gain.setValueAtTime(volume,start)
    gain.gain.exponentialRampToValueAtTime(.0001,start+duration)
    panner.pan.value=pan
    gain.connect(panner).connect(master)
    if (hiss) {
      const src=ctx.createBufferSource(), filter=ctx.createBiquadFilter()
      filter.type="lowpass"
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
  function sample(i:number, offset:number, rate:number, volume:number, pan:number) {
    if (!bank[i]) return
    const b=ctx.createBufferSource(), gain=ctx.createGain(), panner=ctx.createStereoPanner()
    b.buffer=bank[i]
    b.playbackRate.value=rate
    gain.gain.value=volume
    panner.pan.value=pan
    b.connect(gain).connect(panner).connect(master)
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
  function tick(live:Match,listener:number,replay?:Replay) {
    if (!ctx || !setup.volume) return
    if (setup.ambient && !live.finished) {
      const alert=live.fighters[listener].heat>.01 || live.events.some(e=>e.type==="blast" || e.type==="ping" || e.type==="hit" && e.target===listener)
      field.play(ctx,master,live.map.zone.theme,alert)
    }
    if (setup.voice && bank[2]) calls.tick(ctx,master,bank[2],live,listener)
    const game=replay?.frame ?? live, id=replay?.killer ?? listener
    if (previousId!==id) steps.fill(0)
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
    for (const e of game.events) {
      const self=e.from===id
      const thrown=e.type==="blast" || e.type==="bounce"
      const pos = thrown?e.pos!:game.fighters[e.from]
      const {gain,pan} = self && !thrown?{gain:1,pan:0}:spatial(game,id,pos)
      if (e.type==="ping" && game.fighters[e.from].team===p.team && !replay) {
        tone(880,1110,.16,.13)
        tone(1530,1120,.12,.15,.09)
      } else if (e.type==="shot" || e.type==="blast") {
        const g=e.weapon ?? 0, boom=e.type==="blast"
        const low=boom || g===3 || g===4
        const rate=[1.3,1.1,1.5,.82,.88,1.36][g]+Math.random()*.04
        sample(boom?1:0,boom?0:[0,1.9,0,3.88,5.86,1.9][g],rate,gain*.66,pan)
        tone(boom?100:190*rate,38,gain*.51,boom?.77:low?.32:.15,0,pan)
        tone(9600,520,gain*.8,low?.43:.17,0,pan,true)
        tone(2000,120,gain*.19,.59,.047,-pan*.5,true)
        if (self && (g===3 || g===4)) {
          const at=g===3 ? .36 : .21
          tone(7600,1600,.32,.13,at,-.16,true)
          tone(450,98,.16,.09,at+.035,-.16)
          tone(6400,292,.28,.18,at*1.86,.16,true)
          tone(1350,130,.12,.075,at*1.86,.16)
        }
      } else if (e.type==="slash") {
        tone(e.heavy?2200:3900,330,gain*.42,e.heavy?.32:.19,0,pan,true)
        tone(715,135,gain*.18,.18,.023,pan,true)
      } else if (e.type==="bounce") {
        tone(1120,790,gain*.36,.14,0,pan)
        tone(5610,416,gain*.78,.099,0,pan,true)
      } else if (self && (e.type==="reload"||e.type==="swap"||e.type==="throw")) {
        for (const delay of e.type==="reload"?[0,.16,.69,.87]:[0,.12]) {
          tone(5800,500,.21,.11,delay,0,true)
          tone(710,179,.13,.089,delay)
        }
      } else if (e.type==="hit") {
        if (self) tone(1430,690,.19,.093)
        if (e.target===id) tone(173,61,.52,.23)
      } else if (e.type==="kill" && self) {
        tone(e.head?2310:1280,2060,.2,.31)
        tone(460,83,.31,.22)
      }
    }
  }
  return { unlock, click, tick, update, pause:field.stop, reset:()=>{steps.fill(0);calls.reset();field.stop()} }
}
