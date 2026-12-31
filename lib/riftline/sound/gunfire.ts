import type { flyby, report } from "./acoustics"
import type { MechanicalCue } from "./mechanics"

type Tone=(from:number,to:number,volume:number,duration:number,delay?:number,pan?:number,hiss?:boolean,sweepTo?:number)=>void
type Sample=(i:number,offset:number,rate:number,volume:number,pan:number,cutoff:number)=>void
type Pass=NonNullable<ReturnType<typeof flyby>>

// Start at the transient in each section of fx8, before the first high peak.
const offset=[0,1.994,0,4,5.992,1.994]
const speed=[1.3,.94,1.5,.82,.88,1.36]
const cues:Record<MechanicalCue,[number,number,number,number,number]>={
  release:[5930,780,.19,.098,-.17],
  draw:[2860,640,.135,.176,-.31],
  seat:[5010,432,.31,.138,-.11],
  lock:[8430,1540,.23,.081,.13],
  grip:[3120,510,.13,.108,-.14],
  eject:[7600,1600,.29,.126,-.16],
  close:[6400,502,.26,.159,.16]
}

export function gunfire(tone:Tone,sample:Sample) {
  function fire(gun:number,boom:boolean,mix:ReturnType<typeof report>) {
    const {gain,pan,cutoff}=mix
    const heavy=!boom && gun===1
    const low=boom || gun===3 || gun===4
    const rate=(boom ? 1 : speed[gun])+Math.random()*.04
    const bright=Math.min(1,cutoff/8000)
    sample(boom ? 1 : 0,boom ? 0 : offset[gun],rate,gain*(heavy ? .54 : .65),pan,cutoff)
    tone(boom ? 100 : heavy ? 142 : 190*rate,38,gain*.4,boom ? .77 : low ? .32 : heavy ? .235 : .15,0,pan)
    tone(Math.min(cutoff,heavy ? 6850 : 9600),490,gain*(heavy ? .5 : .59)*bright,low ? .43 : .17,0,pan,true)
    if (gain>.062) tone(Math.min(cutoff,1820),120,gain*.17,.52,.041,-pan*.43,true)
    if (heavy && gain>.14) {
      sample(0,offset[4],1.47,gain*.157,pan,cutoff)
      tone(3940,672,gain*.17,.076,.061,pan,true)
      tone(484,113,gain*.09,.068,.065,pan)
    }
  }
  function mechanism(cue:MechanicalCue) {
    const [start,end,gain,duration,pan]=cues[cue]
    tone(start,end,gain,duration,0,pan,true)
    if (cue!=="draw" && cue!=="grip") tone(end*.67,113,gain*.54,.085,.011,pan)
  }
  function pass({from,to,strength}:Pass) {
    tone(9240,1800,.062+.15*strength,.054,0,from,true)
    tone(3890+strength*960,730,.22+.35*strength,.157,.003,from,true,to)
  }
  return {fire,mechanism,pass}
}
