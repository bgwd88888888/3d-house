import { strict as assert } from "node:assert"
import { EventEmitter } from "node:events"
import test from "node:test"
import { spawn } from "../../lib/riftline/battle/players"
import { advance, createMatch } from "../../lib/riftline/battle/simulation"
import { idle } from "../../lib/riftline/battle/types"
import { blade, defaultSetup } from "../../lib/riftline/catalog"
import type { Packet } from "../../lib/riftline/net/protocol"
import { connectRoom } from "../../lib/riftline/net/room"

class Channel extends EventEmitter {
  pair!: Channel
  open = true
  send(packet:Packet) {
    const data=JSON.parse(JSON.stringify(packet))
    queueMicrotask(()=>this.pair.emit("data",data))
  }
  close() {
    if (!this.open) return
    this.open=this.pair.open=false
    queueMicrotask(()=>{this.emit("close");this.pair.emit("close")})
  }
}
class Peer extends EventEmitter {
  static hosts = new Map<string,Peer>()
  channels:Channel[]=[]
  constructor(readonly id?:string) {
    super()
    if (id) Peer.hosts.set(id,this)
    queueMicrotask(()=>this.emit("open"))
  }
  connect(id:string) {
    const other=Peer.hosts.get(id)!
    const local=new Channel(), remote=new Channel()
    this.channels.push(local)
    other.channels.push(remote)
    local.pair=remote
    remote.pair=local
    other.emit("connection",remote)
    queueMicrotask(()=>local.emit("open"))
    return local
  }
  destroy() {
    if (this.id) Peer.hosts.delete(this.id)
    for (const channel of this.channels) channel.close()
  }
}

Object.assign(globalThis,{window:globalThis,Peer})
const flush = ()=>new Promise<void>(resolve=>setImmediate(resolve))
function client(name:string,code="",team=1,mode=0,role=0,melee=0) {
  const setup={...defaultSetup,mode,role,melee,nickname:name,gun:code ? 3 : 0}
  let game=createMatch(setup,setup.gun,name)
  const messages:string[]=[]
  const room=connectRoom(setup,{
    change:()=>{},start:()=>{
      game=createMatch(room.rules,setup.gun,name)
      room.attach(game)
    },end:reason=>messages.push(reason)
  },code,team)
  room.open()
  return {room,get game(){return game},messages,setup}
}

test("好友对战可开局、同步输入、拒绝局中加入，玩家掉线后交给 AI",async t=>{
  const host=client("H")
  t.after(()=>host.room.exit())
  const guest=client("H",host.room.code)
  await flush()
  assert.equal(guest.room.id,5)
  assert.deepEqual(host.room.members.map(m=>m.name),["H","H-2"])
  assert.equal(host.room.members.length,2)
  assert.equal(guest.room.ready,true)
  host.room.attach(host.game)
  await flush()
  assert.equal(guest.game.fighters[5].gun,3)
  assert.equal(host.game.fighters[5].human,true)
  guest.game.inputs[5].slot=1
  guest.room.transmit()
  await flush()
  assert.equal(host.game.inputs[5].slot,1)
  host.game.score=[2,5]
  host.room.transmit()
  await flush()
  assert.deepEqual(guest.game.score,[2,5])
  const late=client("L",host.room.code)
  await flush()
  assert.deepEqual(late.messages,["房间已满或战斗已经开始"])
  guest.room.exit()
  await flush()
  assert.equal(host.game.fighters[5].human,false)
  assert.equal(host.game.inputs[5].slot,-1)
  assert.equal(host.room.members.length,1)
})

test("房主在对局中离开只提示一次，结算帧发出后退出不丢战绩",async()=>{
  for (const ended of [false,true]) {
    const host=client("H"), guest=client("G",host.room.code)
    await flush()
    host.room.attach(host.game)
    await flush()
    if (ended) {
      host.game.finished=true
      host.game.score=[40,39]
      host.room.transmit()
    }
    host.room.exit()
    await flush()
    assert.equal(guest.game.finished,ended)
    assert.deepEqual(guest.messages,ended?[]:["房主已离开"])
    assert.equal(Peer.hosts.size,0)
  }
})

test("十人开局同步两队、全员结算，第十一人不能挤掉席位",async t=>{
  const host=client("先锋")
  t.after(()=>host.room.exit())
  const group=Array.from({length:9},(_,i)=>client("先锋",host.room.code,i%2,0,(i+1)%3))
  await flush()
  const roster=host.room.members
  assert.equal(roster.length,10)
  assert.deepEqual(roster.map(p=>p.role),[0,1,2,0,1,2,0,1,2,0])
  assert.equal(new Set(roster.map(p=>p.name)).size,10)
  assert.equal(roster.filter(p=>p.id<5).length,5)
  assert.equal(roster.filter(p=>p.id>=5).length,5)
  for (const g of group) assert.deepEqual(g.room.members,roster)
  const overflow=client("预备",host.room.code)
  await flush()
  assert.deepEqual(overflow.messages,["房间已满或战斗已经开始"])
  host.room.attach(host.game)
  await flush()
  group.forEach(g=>{
    g.game.inputs[g.room.id].yaw=g.room.id*.08
    g.room.transmit()
  })
  await flush()
  for (const g of group) assert.equal(host.game.inputs[g.room.id].yaw,g.room.id*.08)
  host.game.score=[39,40]
  host.game.finished=true
  host.room.transmit()
  await flush()
  for (const g of group) {
    assert.ok(g.game.fighters.every(p=>p.human))
    assert.equal(g.game.finished,true)
    assert.deepEqual(g.game.score,[39,40])
    assert.deepEqual(g.messages,[])
  }
})

test("原房号续局仅限房主，保留队伍、角色与装备，换图清空战绩及输入",async t=>{
  const host=client("H","",0,0,2)
  t.after(()=>host.room.exit())
  const guest=client("G",host.room.code,1,0,1)
  const code=guest.room.code
  await flush()
  host.room.attach(host.game)
  await flush()
  const first=host.game
  host.room.rematch(true)
  assert.equal(first,host.game)
  first.fighters[5].nextGun=2
  first.fighters[0].nextGun=4
  first.score=[40,38]
  first.finished=true
  host.room.transmit()
  await flush()
  const end=guest.game
  guest.room.rematch(true)
  assert.equal(end,guest.game)
  host.room.rematch(true)
  await flush()
  assert.equal(end.finished,true)
  assert.notEqual(guest.game,end)
  for(const p of [host,guest]) {
    assert.equal(p.room.code,code)
    assert.deepEqual(p.room.members.map(m=>m.role),[2,1])
    assert.ok(p.game.fighters.every(f=>!("role" in f)))
    assert.equal(p.game.rules.map,1)
    assert.deepEqual(p.game.score,[0,0])
    assert.equal(p.game.fighters[5].gun,2)
    assert.equal(p.game.fighters[0].gun,4)
    assert.equal(p.game.fighters[5].name,"G")
    assert.deepEqual(p.messages,[])
  }
  guest.game.inputs[5].tap=true
  guest.room.transmit()
  await flush()
  assert.ok(host.game.inputs[5].tap)
  host.game.finished=true
  host.game.score=[27,40]
  host.room.transmit()
  host.room.rematch(false)
  await flush()
  assert.equal(guest.game.rules.map,1)
  assert.equal(guest.game.finished,false)
  assert.equal(guest.game.inputs[5].tap,false)
  assert.equal(host.game.inputs[5].tap,false)
  assert.deepEqual(guest.room.members,host.room.members)
  assert.deepEqual(guest.room.members.map(m=>m.role),[2,1])
  assert.equal(guest.room.id,5)
  assert.equal(Peer.hosts.size,1)
})

test("旧端入房和名单缺少角色或近战武器时使用默认装备，非法名单不会覆盖有效名单",async t=>{
  const host=client("H","",0,2,1,3)
  t.after(()=>host.room.exit())
  const guest=client("G",host.room.code,1,0,2)
  await flush()
  const server=Peer.hosts.values().next().value!
  const legacy=new Peer().connect(server.id!)
  const invalid=new Peer().connect(server.id!)
  legacy.send({type:"join",name:"旧版",gun:0,team:0})
  invalid.send({type:"join",name:"异常",gun:0,team:1,role:3,melee:4})
  await flush()
  assert.deepEqual(host.room.members.map(m=>m.role),[1,2,0,0])
  assert.deepEqual(host.room.members.map(m=>m.melee),[3,0,0,0])
  assert.deepEqual(guest.room.members,host.room.members)

  const roster={type:"roster" as const,id:guest.room.id,rules:host.room.rules}
  const members=host.room.members.map(({id,name,gun})=>({id,name,gun}))
  for(const role of [-1,1.5,3]) {
    server.channels[0].send({...roster,members:members.map(m=>({...m,role}))})
    await flush()
    assert.deepEqual(guest.room.members,host.room.members)
  }
  server.channels[0].send({...roster,members:members.map(m=>({...m,melee:4}))})
  await flush()
  assert.deepEqual(guest.room.members,host.room.members)
  server.channels[0].send({...roster,members})
  await flush()
  assert.deepEqual(guest.room.members.map(m=>m.role),[0,0,0,0])
  assert.deepEqual(guest.room.members.map(m=>m.melee),[0,0,0,0])
})

test("真实房间协议将队内标点只转给相同阵营的玩家",async t=>{
  const host=client("H"), friend=client("F",host.room.code,0), foe=client("R",host.room.code,1)
  t.after(()=>host.room.exit())
  await flush()
  host.room.attach(host.game)
  await flush()
  friend.game.inputs[friend.room.id].ping=true
  friend.room.transmit()
  await flush()
  assert.equal(host.game.inputs[friend.room.id].ping,true)
  assert.equal(friend.game.inputs[friend.room.id].ping,false)
  const pos={x:4,y:1.5,z:7}
  host.game.events.push({type:"ping",from:friend.room.id,pos})
  host.room.transmit()
  await flush()
  assert.deepEqual(friend.game.markers[0]?.pos,pos)
  assert.equal(foe.game.markers.length,0)
  assert.ok(!foe.game.events.some(e=>e.type==="ping"))
})

test("房间以房主的刀战或狙击战规则为准，续局保持限制",async()=>{
  for (const mode of [1,2]) {
    const host=client("H","",0,mode), guest=client("G",host.room.code,1)
    await flush()
    assert.equal(guest.room.rules.mode,mode)
    host.room.attach(host.game)
    await flush()
    host.game.score=[40,11]
    host.game.finished=true
    host.room.transmit()
    host.room.rematch(true)
    await flush()
    for (const p of [host,guest]) {
      assert.equal(p.game.rules.mode,mode)
      assert.ok(p.game.fighters.every(q=>q.gun===(mode===1?3:6) && !q.frag))
    }
    host.room.exit()
    await flush()
  }
})

test("常规战切刀使用各自的装备，同一包换装并切刀，复活和续局仍保留",async t=>{
  const host=client("H","",0,0,0,1), guest=client("G",host.room.code,1,1,0,2)
  t.after(()=>host.room.exit())
  await flush()
  host.room.attach(host.game)
  await flush()
  const id=guest.room.id
  for (const {game} of [host,guest]) {
    assert.equal(game.rules.mode,0)
    assert.equal(game.fighters[0].melee,1)
    assert.equal(game.fighters[id].melee,2)
    assert.equal(game.fighters[id].gun,3)
  }
  guest.setup.melee=3
  guest.game.inputs[id].slot=2
  guest.room.transmit()
  await flush()
  host.game.inputs[0].slot=2
  advance(host.game)
  host.room.transmit()
  await flush()
  for (const {game} of [host,guest]) {
    assert.equal(game.fighters[0].gun,blade)
    assert.equal(game.fighters[0].melee,1)
    assert.equal(game.fighters[id].gun,blade)
    assert.equal(game.fighters[id].melee,3)
    assert.equal(game.fighters[id].nextMelee,3)
  }
  spawn(host.game,host.game.fighters[id])
  assert.equal(host.game.fighters[id].gun,3)
  assert.equal(host.game.fighters[id].melee,3)
  host.game.finished=true
  host.room.transmit()
  host.room.rematch(true)
  await flush()
  for (const {game} of [host,guest]) {
    assert.equal(game.rules.map,1)
    assert.equal(game.fighters[id].gun,3)
    assert.equal(game.fighters[id].melee,3)
    assert.equal(game.fighters[0].melee,1)
  }
})

test("刀战双方独立选武器，访客只可修改下一命，复活同步并在换图后保留",async t=>{
  const host=client("H","",0,2,0,1), guest=client("G",host.room.code,1,0,1,2)
  t.after(()=>host.room.exit())
  await flush()
  const id=guest.room.id
  assert.deepEqual(guest.room.members.map(m=>m.melee),[1,2])
  host.room.attach(host.game)
  await flush()
  const equipment=({game}:ReturnType<typeof client>)=>[game.fighters[0].melee,game.fighters[id].melee]
  assert.deepEqual(equipment(host),[1,2])
  assert.deepEqual(equipment(guest),[1,2])
  host.game.fighters[0].nextMelee=2
  guest.setup.melee=3
  guest.room.transmit()
  await flush()
  assert.deepEqual(equipment(host),[1,2])
  assert.equal(host.game.fighters[id].nextMelee,3)
  const peer=Peer.hosts.values().next().value!.channels[0].pair
  const input={type:"input" as const,cmd:idle(),gun:3,round:1}
  for(const melee of [undefined,-1,.5,4]) peer.send({...input,melee})
  await flush()
  assert.equal(host.game.fighters[id].nextMelee,3)
  for(const seat of [0,id]) spawn(host.game,host.game.fighters[seat])
  host.room.transmit()
  await flush()
  assert.deepEqual(equipment(host),[2,3])
  assert.deepEqual(equipment(guest),[2,3])
  host.game.fighters[0].nextMelee=0
  host.game.finished=true
  host.room.transmit()
  host.room.rematch(true)
  await flush()
  peer.send({...input,melee:1})
  await flush()
  for (const player of [host,guest]) {
    assert.deepEqual(player.room.members.map(m=>m.melee),[0,3])
    assert.deepEqual(equipment(player),[0,3])
    assert.equal(player.game.fighters[id].nextMelee,3)
  }
})
