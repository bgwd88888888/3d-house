import { asset } from "./assets"
import type { zones } from "./catalog"

type Theme = typeof zones[number]["theme"]
type Bed = { theme:Theme; gain:GainNode; source?:AudioBufferSourceNode; quiet:boolean }
const level=(quiet:boolean)=>quiet ? .055 : .144

export function ambience() {
  let current:Bed|undefined, duckUntil=0
  let last:{ theme:Theme; data:Promise<AudioBuffer> }|undefined
  function stop() {
    const bed=current
    if (!bed) return
    current=undefined
    duckUntil=0
    const now=bed.gain.context.currentTime
    bed.gain.gain.setTargetAtTime(0,now,.035)
    if (bed.source) bed.source.stop(now+.18)
    else bed.gain.disconnect()
  }
  function start(ctx:AudioContext,bus:GainNode,theme:Theme) {
    stop()
    const bed:Bed={theme,gain:ctx.createGain(),quiet:false}
    current=bed
    bed.gain.gain.value=0
    bed.gain.connect(bus)
    if (last?.theme!==theme) {
      const data=fetch(asset(theme+".mp3")).then(r=>r.arrayBuffer()).then(bytes=>ctx.decodeAudioData(bytes))
      last={theme,data}
    }
    const pending=last.data
    pending.then(buffer=>{
      if (current!==bed) return
      const source=ctx.createBufferSource()
      bed.source=source
      source.buffer=buffer
      source.loop=true
      source.connect(bed.gain)
      source.onended=()=>bed.gain.disconnect()
      source.start()
      bed.gain.gain.setTargetAtTime(level(bed.quiet),ctx.currentTime,.38)
    }).catch(()=>{
      if (last?.data===pending) last=undefined
    })
    return bed
  }
  function play(ctx:AudioContext,bus:GainNode,theme:Theme,alert:boolean) {
    const bed=current?.theme===theme ? current : start(ctx,bus,theme)
    if (alert) duckUntil=ctx.currentTime+.46
    const quiet=ctx.currentTime<duckUntil
    if (quiet===bed.quiet) return
    bed.quiet=quiet
    if (bed.source) bed.gain.gain.setTargetAtTime(level(quiet),ctx.currentTime,quiet ? .037 : .42)
  }
  return {play,stop}
}
