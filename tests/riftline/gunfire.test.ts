import {strict as assert} from "node:assert"
import test from "node:test"
import {origin} from "../../lib/riftline/battle/geometry"
import type {Solid} from "../../lib/riftline/battle/maps"
import {fighter} from "../../lib/riftline/battle/players"
import type {Event} from "../../lib/riftline/battle/types"
import {blade,secondary,weapons} from "../../lib/riftline/catalog"
import {flyby,report} from "../../lib/riftline/sound/acoustics"
import {gunfire} from "../../lib/riftline/sound/gunfire"
import {mechanics} from "../../lib/riftline/sound/mechanics"

const wall:Solid={kind:"wall",x:0,z:4,w:3,d:.42,h:3,style:0}
function setup() {
  const listener={...fighter(0,0,true),hp:100}
  const shooter={...fighter(5,1,true),hp:100,x:.6,z:9}
  const shot:Event={type:"shot",from:5,weapon:1,pos:{x:.6,y:1.6,z:-10}}
  return {listener,shooter,shot}
}

test("掠过音由三维弹道的最近点和朝向决定，横穿时声像从左到右",()=>{
  const {listener,shooter,shot}=setup()
  const right=flyby(listener,shooter,shot,[],[])
  assert.ok(right && right.from>.8 && right.to>.8)
  listener.yaw=Math.PI
  const left=flyby(listener,shooter,shot,[],[])
  assert.ok(left && left.from<-.8 && left.to<-.8)
  listener.yaw=0
  listener.crouch=true
  const overhead=flyby(listener,shooter,shot,[],[])
  assert.ok(overhead && overhead.strength<right.strength)
  listener.y=3
  assert.equal(flyby(listener,shooter,shot,[],[]),undefined)
  listener.y=0
  shooter.x=-8
  shooter.z=.5
  shot.pos={x:8,y:1.6,z:.5}
  const crossing=flyby(listener,shooter,shot,[],[])
  assert.ok(crossing && crossing.from<0 && crossing.to>0)
})

test("自己、队友、命中、霰弹的其他弹丸命中以及视线被墙隔开的弹道均不发掠过音",()=>{
  const {listener,shooter,shot}=setup()
  assert.equal(flyby(listener,listener,shot,[],[]),undefined)
  assert.equal(flyby(listener,{...shooter,team:0},shot,[],[]),undefined)
  assert.equal(flyby(listener,shooter,{...shot,target:0},[],[]),undefined)
  const hit:Event={type:"hit",from:5,target:0}
  assert.equal(flyby(listener,shooter,{...shot,weapon:4},[hit],[]),undefined)
  assert.equal(flyby(listener,shooter,shot,[],[wall]),undefined)
  assert.equal(flyby(listener,shooter,shot,[],[{...wall,x:.3,z:0,w:.08}]),undefined)
  for(const z of [.12,9,14]) assert.equal(flyby(listener,shooter,{...shot,pos:{x:.6,y:1.6,z}},[],[]),undefined)
  listener.hp=0
  assert.equal(flyby(listener,shooter,shot,[],[]),undefined)
})

test("枪声经过距离和墙体衰减，低矮掩体不阻隔高处枪声",()=>{
  const {listener,shooter}=setup()
  const near=report(listener,origin(shooter),[])
  const far=report(listener,{...origin(shooter),z:37},[])
  const muffled=report(listener,origin(shooter),[wall])
  assert.ok(near.gain>far.gain && near.cutoff>far.cutoff)
  assert.ok(muffled.gain<near.gain*.5 && muffled.cutoff<near.cutoff*.2)
  assert.deepEqual(near,report(listener,origin(shooter),[{...wall,h:1.4}]))
  assert.equal(report(listener,origin(listener),[]).pan,0)
})

test("六支枪按实际换弹进度播放机械声，空仓复进只用于带空仓锁定的型号",()=>{
  const {listener:p}=setup()
  for(let gun=0;gun<blade;gun++) {
    p.gun=gun
    p.slot=gun===secondary ? 1 : 0
    p.clips=[0,0]
    const action=mechanics()
    const heard=[]
    for(let i=0;i<100;i++) {
      p.reload=weapons[gun].reload*(1-i/100)
      const cue=action.tick(p,false)
      if (cue) heard.push(cue)
      assert.equal(action.tick(p,false),undefined)
    }
    const lock=gun===0 || gun===secondary
    assert.deepEqual(heard,lock ? ["release","draw","seat","lock","grip"] : ["release","draw","seat","grip"])
    action.reset()
    assert.equal(action.tick(p,false),undefined)
  }
})

test("拉栓、泵动前后两声与动作同步，切枪或阵亡后不补播",()=>{
  const {listener:p}=setup()
  for(const gun of [3,4]) {
    const action=mechanics()
    p.gun=gun
    p.hp=100
    const delay=weapons[gun].delay
    const fire=()=>{p.cooldown=delay;assert.equal(action.tick(p,true),undefined)}
    fire()
    p.cooldown=delay-(gun===3 ? .4 : .25)
    assert.equal(action.tick(p,false),"eject")
    assert.equal(action.tick(p,false),undefined)
    p.cooldown=.05
    assert.equal(action.tick(p,false),"close")
    fire()
    p.gun=secondary
    p.cooldown=.01
    assert.equal(action.tick(p,false),undefined)
    p.gun=gun
    fire()
    p.hp=0
    p.cooldown=.01
    assert.equal(action.tick(p,false),undefined)
  }
})

test("重型步枪近处合成双层枪响，远处保留较低频的单层声",()=>{
  const rates:number[]=[]
  const mix=gunfire(()=>{},(_i,_offset,rate)=>rates.push(rate))
  const close={gain:1,pan:0,cutoff:16000}
  mix.fire(1,false,close)
  assert.equal(rates.length,2)
  assert.ok(rates[0]<1 && rates[1]>1)
  rates.length=0
  mix.fire(1,false,{...close,gain:.07})
  assert.equal(rates.length,1)
})
