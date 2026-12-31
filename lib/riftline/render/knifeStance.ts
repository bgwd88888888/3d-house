import * as T from "three"
import { guardPose, knifeTiming } from "../battle/melee"
import type { Fighter } from "../battle/types"
import type { Gait } from "./gait"
import { axe, kukri, meleeWeapons } from "../meleeCatalog"
import { knifePath, type KnifePose } from "./knifePaths"

const smooth=T.MathUtils.smoothstep

// Both hands and the torso sample one authoritative clock. The blade crosses
// the aim line as the windup ends, then carries on through the recovery.
export function knifeStage(p:Fighter) {
  const heavy=!!p.knifeHeavy, side=p.knifeSide===-1 ? -1 : 1
  const id=p.melee??0
  const {windup,recovery}=knifeTiming(heavy,id)
  const path=knifePath(id,heavy,side)
  const elapsed=Math.max(0,windup+recovery-p.flash)
  const pull=id ? path.time[1] : windup*(heavy?.58:.42)
  const drive=T.MathUtils.clamp((elapsed-pull)/(windup-pull),0,1)
  const follow=id ? path.time[3]-windup : recovery*(heavy?.3:.28)
  const pass=T.MathUtils.clamp((elapsed-windup)/follow,0,1)
  const release=1-smooth(elapsed-windup,follow,recovery)
  const wind=smooth(elapsed,0,pull)*(1-drive*drive)
  const contact=drive*drive*(1-pass)**2
  const through=release*(1-(1-pass)**2)
  const idle=1-(wind+contact+through)
  const guard=guardPose(p)*idle
  const ready=idle-guard
  const twist=id===kukri ? 1.27 : id===axe ? .68 : 1
  const turn=twist*(heavy ? -.49*wind+.52*contact+.32*through :
    side*(-.31*wind+.18*contact+.46*through))
  const overhand=heavy && id===axe
  const lean=(heavy?.072:.048)*wind-(heavy?.106:.057)*contact-(overhand?.156:.048)*through
  const sink=.014*wind+(heavy?.038:.022)*contact+(overhand?.069:.017)*through+.025*guard
  return {id,heavy,side,wind,contact,through,guard,ready,turn,lean,sink}
}

type Stage=ReturnType<typeof knifeStage>

// Scale the close camera's reach back to the actor's shoulder socket.
// Keep the lateral offset and blade orientation at the moment of contact.
function targets(id:number,heavy:boolean,side:number):KnifePose[] {
  if (!id) return [
    [heavy?.395:side>0?.41:-.142,heavy?.625:.441+side*.044,heavy?-.202:-.349,heavy?-.4:-.87,heavy?.29:-side*.47,heavy?.31:-side*.41],
    [heavy?.038:.031+side*.078,heavy?.428:.417,heavy?-.764:-.686,heavy?-1.56:-1.06,heavy?.094:side*.06,heavy?0:side*.28],
    [heavy?.115:.115-side*.324,heavy?.303:.349-side*.093,heavy?-.579:-.464,heavy?-1.84:-1.49,heavy?.24:side*.69,heavy?.035:side*.43]
  ]
  const [load,hit,pass]=knifePath(id,heavy,side).poses
  return [
    [load[0]*1.2,load[1]+.554,load[2]*.57,load[3],load[4],load[5]],
    [hit[0],hit[1]+.565,-.718,hit[3],hit[4],hit[5]],
    [pass[0]*1.28,pass[1]+.554,pass[2]*.819,pass[3],pass[4],pass[5]]
  ]
}
const strokes=meleeWeapons.map((_,id)=>[targets(id,false,1),targets(id,false,-1),targets(id,true,1)])

function fieldStroke({id,heavy,side}:Stage) {
  return (strokes[id]??strokes[0])[heavy?2:side<0?1:0]
}

// All targets are palm centres in the player's forward frame. Rotate about the
// shoulder height before converting to the moving ribcage's local frame.
export function knifeStance(p:Fighter,step:Gait,stage:Stage,fall:number) {
  const {heavy,side,wind,contact,through,guard,ready}=stage
  const swing=Math.sin(step.phase)*step.amount
  const run=step.sprint, bob=Math.cos(step.phase)*step.amount
  const breath=Math.sin(step.clock*2.9+p.id)*.011
  const low=step.crouch*.039
  const [load,hit,pass]=fieldStroke(stage)
  const long=stage.id!==0
  const x=((long?.286:.241)+swing*.063+run*.041)*ready+(long?.249:.176)*guard
    +load[0]*wind+hit[0]*contact+pass[0]*through
  const y=((long?.293:.326)+breath+bob*.043-run*.066-low)*ready+(long?.386:.468)*guard
    +load[1]*wind+hit[1]*contact+pass[1]*through
  const z=(-.39+run*.125+swing*.094)*ready-.452*guard
    +load[2]*wind+hit[2]*contact+pass[2]*through
  const pitch=((long?-.86:-.66)-run*.32+bob*.17)*ready-.33*guard
    +load[3]*wind+hit[3]*contact+pass[3]*through
  const yaw=((long?-.137:.06)+swing*.18)*ready+.035*guard
    +load[4]*wind+hit[4]*contact+pass[4]*through
  const roll=((long?-.076:.27)-swing*.14)*ready+(long?1.492:1.42)*guard
    +load[5]*wind+hit[5]*contact+pass[5]*through
  const aim=T.MathUtils.clamp(p.pitch,-1.14,1.14)*(.5*ready+.52*guard+.38*wind+contact+.69*through)
  const tilt=new T.Quaternion().setFromAxisAngle(new T.Vector3(1,0,0),aim)
  const grip=new T.Vector3(x,y-.412,z+.08).applyQuaternion(tilt)
  grip.y+=.412
  grip.z-=.08
  const rotation=new T.Quaternion().setFromEuler(new T.Euler(pitch,yaw,roll,"YXZ")).premultiply(tilt)
  const backhand=!heavy && side<0 ? wind : 0
  const clear=contact+through+backhand
  const support=new T.Vector3(
    -.205-.12*clear-.059*wind+.147*guard,
    .401+.022*guard+.065*wind-.127*clear-.072*backhand-(breath+bob*.056+run*.077+low)*ready,
    -.454+(long?.203:.152)*guard+.164*clear-.041*wind+.083*backhand+(.097*run-.117*swing)*ready
      +(stage.id===kukri && side>0 ? through*.155 : 0)
  )
  const brace=new T.Quaternion().setFromEuler(new T.Euler(.08+.16*guard,-.47,.27+.57*guard))
  if(fall) {
    grip.lerp(new T.Vector3(.48,-.056,.083),fall)
    rotation.slerp(new T.Quaternion().setFromEuler(new T.Euler(-1.85,-.9,-1.31)),fall)
    support.lerp(new T.Vector3(-.538,-.116,.124),fall)
  }
  return {grip,rotation,support,brace}
}
