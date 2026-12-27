import {strict as assert} from "node:assert"
import test, {type TestContext} from "node:test"
import {ambience} from "../../lib/riftline/ambience"
import {zones} from "../../lib/riftline/catalog"

const flush=()=>new Promise<void>(resolve=>setImmediate(resolve))
function fixture(t:TestContext) {
  const requests:string[]=[], levels:number[]=[], stops:number[]=[], starts:boolean[]=[]
  t.mock.method(globalThis,"fetch",async (url:string)=>{
    requests.push(url)
    return new Response(new Uint8Array(4))
  })
  const context={
    currentTime:0,
    decodeAudioData:async ()=>({}),
    createGain:()=>({
      context,gain:{value:0,setTargetAtTime:(level:number)=>levels.push(level)},
      connect(){},disconnect(){}
    }),
    createBufferSource:()=>({
      loop:false,connect(){},start(){starts.push(this.loop)},stop:(time:number)=>stops.push(time)
    })
  }
  const field=ambience()
  const play=(index:number,alert=false)=>field.play(context as unknown as AudioContext,{} as GainNode,zones[index].theme,alert)
  return {context,play,stop:field.stop,requests,levels,stops,starts}
}

test("战斗告警临时压低背景音，暂停后复用已解码的同一地图声音",async t=>{
  const a=fixture(t)
  a.play(0)
  a.play(0)
  await flush()
  assert.deepEqual(a.starts,[true])
  const initial=a.levels[0]
  a.play(0,true)
  a.context.currentTime=.2
  a.play(0)
  assert.equal(a.levels.length,2)
  assert.ok(a.levels[1]>0 && a.levels[1]<initial)
  a.context.currentTime=.9
  a.play(0)
  assert.equal(a.levels[2],initial)
  a.stop()
  a.stop()
  assert.equal(a.levels[3],0)
  assert.equal(a.stops.length,1)
  assert.ok(a.stops[0]>a.context.currentTime)
  a.play(0)
  await flush()
  assert.equal(a.requests.length,1)
  assert.equal(a.starts.length,2)
})

test("连续换图时只有最后一张图能播放，退出后迟到的声音不会重启",async t=>{
  const a=fixture(t)
  zones.forEach((_,i)=>a.play(i))
  await flush()
  assert.deepEqual(a.requests,zones.map(z=>"./"+z.theme+".mp3"))
  assert.deepEqual(a.starts,[true])
  a.play(0)
  a.stop()
  await flush()
  assert.equal(a.stops.length,1)
  assert.equal(a.starts.length,1)
})
