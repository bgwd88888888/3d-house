import { arm, openingShield } from "../battle/players"
import { clearPresses, idle, type Event, type Match } from "../battle/types"
import { defaultSetup, names, type Rules, type Setup, zones } from "../catalog"
import { validMelee } from "../meleeCatalog"
import { cleanName } from "../storage"
import { type Member, type Packet, memberName, readCommand, receiveFrame, seat, snapshot } from "./protocol"
import { validGun, validRole, validRoster } from "./validation"

interface Channel {
  open:boolean
  send(data:Packet):void
  close():void
  on(type:"data",fn:(packet:Packet)=>void):void
  on(type:"open"|"close"|"error",fn:()=>void):void
}
interface Connection {
  connect(id:string,options:{ reliable:boolean; serialization:string }):Channel
  on(type:"connection",fn:(channel:Channel)=>void):void
  on(type:"open"|"error"|"disconnected",fn:()=>void):void
  destroy():void
}
declare const Peer: new(id?:string)=>Connection
type Listener = {
  change:()=>void
  start:()=>void
  end:(reason:string)=>void
}
export type Room = ReturnType<typeof connectRoom>
const namespace = "riftline-v2-"
const roleOf = (value?:number)=>validRole(value) ? value : defaultSetup.role
const meleeOf = (value?:number)=>validMelee(value) ? value : defaultSetup.melee
export function connectRoom(setup:Setup, listener:Listener, invite="", team=0) {
  const host = !invite
  const role = roleOf(setup.role)
  const melee = meleeOf(setup.melee)
  const digits = crypto.getRandomValues(new Uint32Array(1))[0]%900000+100000
  const code = invite || String(digits)
  let id = host ? 0 : -1, game:Match | null=null, peer:Connection
  let rules:Rules = { goal:setup.goal,level:setup.level,map:setup.map,mode:setup.mode }
  let members:Member[] = host ? [{id:0,name:setup.nickname,gun:setup.gun,role,melee}] : []
  const guests = new Map<Channel,number>()
  let server:Channel | null=null, closed=false, ready=false, started=false
  let round=0, lastSent=0, pending:Event[]=[]
  const lastCommand = new Map<number,number>()
  const timeout = window.setTimeout(()=>exit("连接超时，请检查网络或房间号"),16000)
  function send(c:Channel, data:Packet) {
    if (!c.open) return
    try { c.send(data) } catch { c.close() }
  }
  function exit(reason="") {
    if (closed) return
    closed=true
    clearTimeout(timeout)
    if (server) send(server,{type:"leave"})
    guests.forEach((_,c)=>send(c,{type:"leave"}))
    peer?.destroy()
    if (reason && game?.finished) listener.change()
    else if (reason) listener.end(reason)
  }
  function roster() {
    if (!started) guests.forEach((slot,c)=>send(c,{ type:"roster",rules,members,id:slot }))
    listener.change()
  }
  function remove(c:Channel) {
    const n=guests.get(c)
    if (n===undefined || closed) return
    guests.delete(c)
    lastCommand.delete(n)
    members = members.filter(p=>p.id!==n)
    if (game) {
      game.fighters[n].human = false
      game.fighters[n].name = names[n]
      game.inputs[n] = idle()
    }
    roster()
  }
  function accept(c:Channel) {
    c.on("data",packet=>{
      if (!packet || closed) return
      if (packet.type==="join" && !guests.has(c)) {
        const n=seat(members,packet.team)
        if (n===undefined || started) {
          send(c,{type:"full"})
          return
        }
        guests.set(c,n)
        members.push({ id:n,name:memberName(packet.name,members),gun:validGun(packet.gun)?packet.gun:0,role:roleOf(packet.role),melee:meleeOf(packet.melee) })
        roster()
      }
      const n=guests.get(c)
      if (n===undefined) return
      if (packet.type==="input" && game && !game.finished && packet.round===round) {
        game.inputs[n]=readCommand(packet.cmd,game.inputs[n])
        lastCommand.set(n,performance.now())
        if (validGun(packet.gun)) game.fighters[n].nextGun=packet.gun
        if (rules.mode!==1 && validMelee(packet.melee)) game.fighters[n].nextMelee=packet.melee
      }
      if (packet.type==="leave") remove(c)
    })
    c.on("close",()=>remove(c))
    c.on("error",()=>remove(c))
  }
  function join() {
    const c=peer.connect(namespace+code,{ reliable:true,serialization:"json" })
    server=c
    c.on("open",()=>send(c,{type:"join",name:setup.nickname,gun:setup.gun,team,role,melee}))
    c.on("data",packet=>{
      if (!packet || closed) return
      if (packet.type==="roster" && (!started || game?.finished) && validRoster(packet) && (!ready || id===packet.id)) {
        started=false
        rules=packet.rules
        id=packet.id
        members=packet.members.map(p=>({id:p.id,gun:p.gun,name:cleanName(p.name),role:roleOf(p.role),melee:meleeOf(p.melee)}))
        ready=true
        clearTimeout(timeout)
        listener.change()
      }
      if (packet.type==="full") exit("房间已满或战斗已经开始")
      if (packet.type==="leave") exit("房主已离开")
      if (packet.type==="start" && ready && !started) {
        started=true
        listener.start()
      }
      if (packet.type==="frame" && game) receiveFrame(game,packet,id)
    })
    c.on("close",()=>exit("房主已离开"))
    c.on("error",()=>exit("无法直连房主，请检查网络"))
  }
  function open() {
    try {
      peer = new Peer(host ? namespace+code : undefined)
      peer.on("open",()=>{
        if (host) {
          ready=true
          clearTimeout(timeout)
          listener.change()
        } else join()
      })
      peer.on("connection",c=>host?accept(c):c.close())
      peer.on("error",()=>{ if (!ready) exit("无法连接房间，请检查网络和房间号") })
      peer.on("disconnected",()=>{ if (!started) exit("房间服务连接中断") })
    } catch { exit("浏览器无法使用 WebRTC，仍可单人作战") }
  }
  function attach(match:Match) {
    game=match
    started=true
    round++
    lastSent=0
    pending=[]
    lastCommand.clear()
    for (const m of members) {
      const p=game.fighters[m.id]
      p.name=m.name
      p.human=true
      p.shield=openingShield
      p.nextGun=m.gun
      if (rules.mode!==1) p.nextMelee=meleeOf(m.melee)
      arm(p,rules.mode)
    }
    if (host) guests.forEach((_,c)=>send(c,{type:"start"}))
  }
  function rematch(next:boolean) {
    if (!host || closed || !game?.finished) return
    const previous=game
    members=members.map(m=>{
      const p=previous.fighters[m.id]
      return {...m,gun:p.nextGun,melee:p.nextMelee??m.melee}
    })
    if (next) rules={...rules,map:(rules.map+1)%zones.length}
    started=false
    roster()
    listener.start()
  }
  function transmit() {
    if (!game || closed) return
    const now=performance.now()
    if (host) {
      pending.push(...game.events)
      for(const [slot,t] of lastCommand) {
        if (now-t>450) {
          const {yaw,pitch}=game.inputs[slot]
          game.inputs[slot]={...idle(),yaw,pitch}
          lastCommand.delete(slot)
        }
      }
      if (now-lastSent<44 && !game.finished) return
      const frame = snapshot(game,pending)
      if (pending.some(e=>e.type==="ping")) {
        const sides=[0,1].map(team=>({...frame,events:pending.filter(e=>e.type!=="ping" || frame.fighters[e.from].team===team)}))
        guests.forEach((slot,c)=>send(c,sides[frame.fighters[slot].team]))
      } else guests.forEach((_,c)=>send(c,frame))
      pending=[]
    } else if (server) {
      const cmd = game.inputs[id], p = game.fighters[id]
      if (p.hp) { p.yaw=cmd.yaw; p.pitch=cmd.pitch }
      else clearPresses(cmd)
      if (now-lastSent<24) return
      send(server,{type:"input",cmd,gun:setup.gun,melee:rules.mode===1?undefined:setup.melee,round})
      clearPresses(cmd)
    }
    lastSent=now
  }
  return { code,host,exit,open,attach,transmit,rematch,get closed(){return closed},get id(){return id},get ready(){return ready},get rules(){return rules},get members(){return members} }
}
