import { clamp, neutral, rng, skills, type Unit, type World } from './model'
import { available } from './moves'

const levels=[
  {think:.48,response:.44,defend:.06,aim:.63,wait:.84,chain:.03,escape:.03},
  {think:.32,response:.31,defend:.16,aim:.75,wait:.55,chain:.18,escape:.17},
  {think:.238,response:.212,defend:.31,aim:.9,wait:.32,chain:.37,escape:.36},
  {think:.128,response:.136,defend:.58,aim:.98,wait:.12,chain:.74,escape:.66},
  {think:.085,response:.087,defend:.78,aim:1,wait:.065,chain:.88,escape:.82}
]
const reach=[
  [171,385,255,245,194], [210,469,280,1300,1290], [1170,1240,1240,1240,1300], [1090,341,390,1250,1260]
]
export function readRival(w:World,u:Unit,dt:number){
  const c=neutral(),p=w.player,rank=w.setup.rank,level=levels[rank]
  const dx=p.x-u.x,dy=p.y-u.y,d=Math.abs(dx),dir=Math.sign(dx)||1,ranged=u.kind>=2
  u.guardTime=Math.max(0,u.guardTime-dt)
  u.think-=dt; u.react-=dt;u.escape-=dt;u.exhaustion-=dt
  if(p.action!==u.seen) {
    u.seen=p.action
    if(u.react<=0) u.react=level.response*(.85+rng(w)*.3)
    u.plan=1
  }
  if(u.stun || u.freeze) {
    if(u.dashes>=2 && u.escape<=0 && u.stunnedFor>=level.response && rng(w)<level.escape*dt*5){
      c.tap='dash';c.x=(ranged&&u.x>300&&u.x<980)?-dir:dir
      u.escape=1.5
    }
    return c
  }
  if(u.dash) return c
  if(u.plan && u.react<=0) {
    u.plan=0
    const threat=(p.recovery>0 && (p.kind>1 || d<262)) || w.hits.some(s=>!s.owner.ai && !s.hit.has(u.id) && (s.dx || Math.abs(s.x-u.x)<s.r+55))
    if(threat && !u.cancel && !u.guardBreak && rng(w)<level.defend){
      if(u.dashes>=1 && (rng(w)<.5 || (p.x<u.x)!==(u.face<0) || u.armor<33)){
        c.tap='dash';c.x=(d<305 || u.x<241 || u.x>1039)?dir:-dir
        u.exhaustion=.14
        return c
      }
      u.guardTime=.22+rng(w)*.35
    }
  }
  if(u.guardTime>0){c.guard=true;return c}
  if(u.think<=0) {
    u.think=level.think*(.84+rng(w)*.39)
    const stand=ranged?335+rank*47:108
    const retreat=ranged && d<stand-81
    const edge=u.x<210||u.x>1070
    u.dx=d>stand+62?dir:retreat?-dir:0
    u.dy=clamp(dy/39,-1,1)
    if(rank>1 && !u.cancel && !u.recovery && rng(w)<.15) u.dy=u.y<61?1:-1
    if(rng(w)>level.aim){u.dx*=.31;u.dy=0}
    if(!u.cancel && !u.recovery && u.dashes>=1 && rank>0 && rng(w)<.14+rank*.063 && (retreat && edge || !ranged && d>426)){
      c.x=dir;c.tap='dash'
      return c
    }
    if(!u.cancel && !u.recovery && rank>1 && p.z>74 && u.jumps && rng(w)<.35) c.tap='jump'
    if(!c.tap && !u.cancel && u.exhaustion<=0){
      const combo=p.stun>0||p.z>30
      const list=[1,2,3,4].filter(i=>available(w,u,i)&&d<reach[u.kind][i]&&Math.abs(dy)<(i===1?74:120))
      const ult=available(w,u,5) && (p.hp<p.max*.52||u.hp<u.max*.61||w.seconds<58)
      let pick=-1
      if(ult && rng(w)<.26+rank*.1 && !p.invuln && !p.guarding) pick=5
      else if(list.length && rng(w)<(combo?.89:.37+rank*.115)) {
        const seq=[[1,4,3,2],[2,3,1,4],[4,1,3,2],[2,1,4,3]][u.kind]
        pick=rank>=2?seq.find(i=>list.includes(i))!:list[Math.floor(rng(w)*list.length)]
      } else if(d<reach[u.kind][0] && Math.abs(dy)<59) pick=0
      if(pick>=0 && !(p.invuln && rank>1)){
        c.tap=skills[pick]
        u.exhaustion=rng(w)<level.chain?.06:level.wait*(.54+rng(w))
        if(pick===0 && rank>0) u.auto=.28+rank*.07
      }
    }
  }
  u.auto-=dt
  c.x=u.dx;c.y=u.dy;c.attack=u.auto>0 && !p.invuln && d<reach[u.kind][0]
  return c
}
