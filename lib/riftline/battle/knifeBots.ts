import { axe, meleeWeapon } from "../meleeCatalog"
import { angle, bearing, clamp, distance, floorAt, origin, radius, visible } from "./geometry"
import { currentMarker } from "./markers"
import { knifeTiming } from "./melee"
import { idle, type Brain, type Fighter, type Input, type Match, type Point } from "./types"

// These memories belong to a single life on the host. Spawn replaces the
// brain, and neither the fighter snapshots nor the replay need extra state.
type Duel = Brain & {
  trail?:Point & {id:number;until:number}
  patrol?:number
  heavy?:boolean
  nextRead?:number
  reached?:Point
}

function acquire(game:Match,p:Fighter,brain:Duel) {
  const from=origin(p)
  let best=Infinity, target=-1
  for(const q of game.fighters) {
    if(!q.hp || q.shield || q.team===p.team) continue
    const d=distance(p,q)
    const heard=game.time-game.credit[p.id][q.id]<1.3 || (!q.crouch && q.speed>2 && d<(q.sprint?12:7))
    if(d>36 || (d>3 && !heard && Math.abs(angle(bearing(p,q).yaw-p.yaw))>1.65)) continue
    if(!visible(from,origin(q),game.map.solids)) continue
    let others=0
    for(const ally of game.fighters) {
      if(ally!==p && ally.hp && ally.team===p.team && game.brains[ally.id].target===q.id) others++
    }
    const score=d*(q.id===brain.target ? .78 : 1)+others*(d>3 ? 3.6 : .52)
    if(score<best) { best=score; target=q.id }
  }
  if(target!==brain.target) {
    const familiar=brain.trail?.id===target && brain.trail.until>game.time
    brain.target=target
    brain.reaction=(familiar ? .08 : [.46,.29,.18][game.rules.level])+game.random()*.13
    brain.decision=0
    brain.heavy=undefined
  }
  brain.sight=.083+game.random()*.055
}

function investigate(game:Match,p:Fighter,brain:Duel):Point {
  const trail=brain.trail
  if(trail && trail.until>game.time && game.fighters[trail.id].hp && distance(p,trail)>.72) return trail
  brain.trail=undefined
  const mark=currentMarker(game,p.team)
  if(mark?.helpers.includes(p.id) && brain.reached!==mark.pos) {
    if(distance(p,mark.pos)>1.2) return mark.pos
    brain.reached=mark.pos
  }
  const sign=p.team ? -1 : 1
  const index=brain.patrol??0
  const lane=[0,-.29,.29,.14,-.14][(p.id+index)%5]
  const goal={x:lane*game.map.w,y:0,z:sign*(index%2?1:-1)*game.map.d*.19}
  if(distance(p,goal)<2) brain.patrol=index+1
  return goal
}

function clearPath(game:Match,p:Fighter,goal:Point) {
  const d=distance(p,goal)
  if(d>6) return false
  const steps=Math.ceil(d/.26)
  let y=p.y
  for(let i=1;i<=steps;i++) {
    const floor=floorAt(p.x+(goal.x-p.x)*i/steps,p.z+(goal.z-p.z)*i/steps,game.map.solids,radius-.0001)
    if(floor>y+.29) return false
    y=floor
  }
  return true
}

function pursue(game:Match,p:Fighter,brain:Duel,goal:Point) {
  if(clearPath(game,p,goal)) {
    brain.waypoint=-1
    return goal
  }
  const {nav}=game
  if(brain.decision<=0 || brain.waypoint<0 || distance(p,nav.center(brain.waypoint))<.21) {
    brain.waypoint=nav.route(p,goal,7)
    brain.decision=brain.target>=0 ? .18 : .36
    if(distance(p,nav.center(brain.waypoint))<.31) {
      // The objective can land inside a building. Don't orbit its nearest cell.
      if(currentMarker(game,p.team)?.pos===goal) brain.reached=goal
      else if(brain.target<0) brain.patrol=(brain.patrol??0)+1
      brain.trail=undefined
    }
  }
  return nav.center(brain.waypoint)
}

function separate(game:Match,p:Fighter,cmd:Input) {
  let x=0,z=0
  for(const ally of game.fighters) {
    if(ally===p || !ally.hp || ally.team!==p.team) continue
    const d=distance(p,ally)
    if(d>1.46) continue
    if(d<.001) {
      x+=p.id>ally.id ? 1 : -1
      continue
    }
    const away=(1.46-d)/d
    x+=(p.x-ally.x)*away
    z+=(p.z-ally.z)*away
  }
  const s=Math.sin(cmd.yaw),c=Math.cos(cmd.yaw)
  cmd.right+=clamp(x*c+z*s,-.66,.66)
  cmd.forward+=clamp(x*s-z*c,-.42,.42)
}

// Read an already visible heavy windup once, never the opponent's input.
function parry(game:Match,p:Fighter,enemy:Fighter,brain:Duel) {
  const level=game.rules.level
  if(!level || p.guardCooldown || brain.reaction>level*.06 || (brain.nextRead??0)>game.time) return false
  const left=enemy.flash-knifeTiming(true,enemy.melee).recovery
  if(left<.035 || left>.105 || Math.abs(angle(bearing(enemy,p).yaw-enemy.yaw))>.65) return false
  brain.nextRead=game.time+.31
  return game.random()<(level===2 ? .32 : .1)
}

function duel(game:Match,p:Fighter,enemy:Fighter,brain:Duel,cmd:Input,range:number,turn:number) {
  const level=game.rules.level,weapon=meleeWeapon(p.melee)
  if(brain.heavy===undefined) {
    brain.heavy=enemy.hp>weapon.light.damage && game.random()<[.08,.24,.41][level]
    brain.reaction=Math.max(brain.reaction,[.22,.13,.078][level]+game.random()*.087)
    brain.strafe=game.random()<.5 ? -1:1
  }
  if(enemy.hp<=weapon.light.damage) brain.heavy=false
  const timing=knifeTiming(brain.heavy,p.melee)
  const recovery=p.flash>0 && p.flash<=knifeTiming(!!p.knifeHeavy,p.melee).recovery
  const spacing=recovery ? weapon.light.reach+.38 : brain.reaction>0 ? timing.reach-.29 : timing.reach-.7
  cmd.forward=clamp((range-spacing)*1.32,-.58,1)
  cmd.right=brain.strafe*(recovery ? .53 : .28)
  if(p.cooldown || Math.abs(turn)>.36) return
  if(range<knifeTiming(true,enemy.melee).reach+.18 && parry(game,p,enemy,brain)) {
    cmd.reload=true
    return
  }
  if(brain.reaction>0 || brain.burst>0 || range>timing.reach-.13) return
  cmd.tap=!brain.heavy
  cmd.altTap=brain.heavy
  brain.burst=timing.windup+timing.recovery+[.2,.121,.057][level]+game.random()*.087
  brain.heavy=undefined
}

export function knifeDecision(game:Match,p:Fighter,dt:number) {
  const brain:Duel=game.brains[p.id],cmd=idle()
  brain.sight-=dt
  brain.decision-=dt
  brain.reaction-=dt
  brain.burst-=dt
  if(brain.sight<=0) acquire(game,p,brain)
  const target=game.fighters[brain.target]
  const eye=origin(p)
  const enemy=target?.hp && !target.shield && visible(eye,origin(target),game.map.solids) ? target : undefined
  if(enemy) brain.trail={x:enemy.x,y:enemy.y,z:enemy.z,id:enemy.id,until:game.time+1.65}
  const range=enemy ? distance(p,enemy) : Infinity
  const goal=enemy??investigate(game,p,brain)
  // A crate top may have no path from the floor. Jump from the lip to
  // bring the opponent's torso within reach, without swinging into the box.
  const raised=(enemy ? enemy.grounded : goal===brain.trail) && goal.y>p.y+.76 && distance(p,goal)<2.55
  const point=raised ? goal : pursue(game,p,brain,goal)
  const focus=enemy && range<7 ? origin(enemy) : {...point,y:raised ? goal.y+.79 : eye.y}
  if(enemy && range<7) {
    const aimHigh=p.melee===axe && game.rules.level===2 && brain.heavy===false && brain.strafe>0
    if (!aimHigh) focus.y=clamp(eye.y-.21,enemy.y+.79,focus.y-.09)
  }
  const aim=bearing(eye,focus),turn=angle(aim.yaw-p.yaw)
  const rate=[4.4,5.6,6.6][game.rules.level]*dt
  cmd.yaw=p.yaw+clamp(turn,-rate,rate)
  cmd.pitch=p.pitch+clamp(aim.pitch-p.pitch,-dt*4,dt*4)
  if(raised && p.grounded && Math.abs(turn)<.55) cmd.jump=true
  if(enemy && range<3.3 && (point===enemy || range<2.1) && visible(eye,focus,game.map.solids)) {
    duel(game,p,enemy,brain,cmd,Math.hypot(range,focus.y-eye.y),turn)
  } else {
    const heading=bearing(p,point).yaw-cmd.yaw
    cmd.forward=Math.cos(heading)
    cmd.right=Math.sin(heading)
    cmd.sprint=true
  }
  separate(game,p,cmd)
  return cmd
}
