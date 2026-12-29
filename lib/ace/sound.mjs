import { specialDuration } from './rules.mjs'

export let muted=false
// Audio feedback
let sound, master
export function unlockSound() {
  if (muted || !globalThis.AudioContext) return
  if (!sound) {
    try { sound = new AudioContext() }
    catch { return }
    master = sound.createGain()
    master.gain.value = 2
    const limiter = sound.createDynamicsCompressor()
    limiter.threshold.value = -3
    limiter.knee.value = 2
    limiter.ratio.value = 18
    limiter.attack.value = .002
    limiter.release.value = .12
    master.connect(limiter).connect(sound.destination)
  }
  if (sound.state === 'suspended' || sound.state === 'interrupted') sound.resume().catch(()=>{})
}
export function tone(start,end,duration,volume,type='sine',delay=0,attack=0) {
  if (muted || !sound || sound.state!=='running') return
  const osc=sound.createOscillator(), gain=sound.createGain(), t=sound.currentTime+delay
  osc.type=type
  osc.frequency.setValueAtTime(start,t)
  osc.frequency.exponentialRampToValueAtTime(end,t+duration)
  if(attack) {
    gain.gain.setValueAtTime(.0001,t)
    gain.gain.linearRampToValueAtTime(volume,t+attack)
  } else gain.gain.setValueAtTime(volume,t)
  gain.gain.exponentialRampToValueAtTime(.0001,t+duration)
  osc.connect(gain).connect(master)
  osc.start(t)
  osc.stop(t+duration)
}
export function chime() {
  ;[523,659,784,1046].forEach((n,i)=>tone(n,n,.22,.075,'triangle',i*.07))
}
export function specialPickupSound(id) {
  if(id==='laser') {
    tone(95,1250,.52,.11,'sine',0,.13)
    tone(190,2500,.46,.045,'triangle',.04,.11)
  } else if(id==='snake') {
    for(let i=0;i<5;i++) tone(420+i*150,195+i*85,.12,.045,'square',i*.055)
  } else if(id==='chain') {
    tone(130,32,.48,.13,'triangle')
    for(let i=0;i<4;i++) tone(2200-i*300,110,.095,.055,'sawtooth',i*.075)
  } else if(id==='nova') {
    ;[523,659,784,1046,1318,1568].forEach((n,i)=>tone(n,n*1.01,.42,.085,'sine',i*.055,.008))
  }
}
export function specialFireSound(id,remaining) {
  const t=specialDuration-remaining
  if(id==='laser') {
    const hz=168+12*Math.sin(t*11)
    tone(hz,hz*.94,.24,.055,'sine',0,.028)
    tone(hz*3,hz*3.3,.15,.019,'triangle',0,.018)
  } else if(id==='snake') {
    const hz=690+230*Math.sin(t*17)
    tone(hz,hz*.42,.084,.024,'square')
    tone(hz*1.22,hz*.58,.07,.023,'triangle',.028)
  } else if(id==='chain') {
    tone(1450,75,.13,.048,'sawtooth')
    tone(2650,390,.043,.023,'square',.045)
    tone(1930,160,.056,.025,'sawtooth',.082)
  } else if(id==='nova') {
    const notes=[659,784,988,1175,1318,1175,988,784]
    const hz=notes[Math.floor(t*6)%notes.length]
    tone(hz,hz*1.012,.24,.04,'sine',0,.005)
    tone(hz*1.5,hz*1.49,.16,.021,'sine',.048,.003)
  }
}
export function setMuted(next) {
  muted=next
  if(muted && sound) sound.suspend().catch(()=>{})
}

// A short filtered noise transient gives detonations weight even on small speakers.
let noise, lastBoom=-1
export function boom(size) {
  if(!sound || muted || sound.state!=='running') return
  const now=sound.currentTime
  if(size<130 && now-lastBoom<.058) return
  lastBoom=now
  if(!noise) {
    noise=sound.createBuffer(1,sound.sampleRate,sound.sampleRate)
    const channel=noise.getChannelData(0)
    for(let i=0;i<channel.length;i++) channel[i]=Math.random()*2-1
  }
  const source=sound.createBufferSource(), gain=sound.createGain(), filter=sound.createBiquadFilter()
  const volume=Math.min(.27,size*.0024), length=Math.min(.96,.19+size*.0028)
  source.buffer=noise
  filter.type='lowpass'
  filter.frequency.setValueAtTime(2100,now)
  filter.frequency.exponentialRampToValueAtTime(105,now+length)
  gain.gain.setValueAtTime(volume,now)
  gain.gain.exponentialRampToValueAtTime(.001,now+length)
  source.connect(filter).connect(gain).connect(master)
  source.start(now)
  source.stop(now+length)
  tone(158,31,length,volume*.7,'triangle')
}
