import { clamp } from "../battle/geometry"
import { secondary } from "../catalog"
import { magFit } from "./magazine"

const foregrip=[-.255,-.294,-.213,-.245,-.34,.005]
const lift=[-.007,-.008,-.01,-.005,-.044,-.078]

function ease(t:number,a:number,b:number) {
  const u=clamp((t-a)/(b-a),0,1)
  return u*u*(3-2*u)
}

// One clock per weapon. The support hand has a rigid relative transform while
// the magazine is out, including the arc into the pouch and the insertion tap.
export function reloadPose(id:number,t:number,pump:number) {
  const {y,z,length,angle}=magFit(id)
  const pistol=id===secondary
  const grip=ease(t,.02,.18)-ease(t,.79,.96)
  const drop=ease(t,.185,.409)-ease(t,.482,.736)
  const clear=ease(t,.244,.436)-ease(t,.49,.649)
  const seat=ease(t,.704,.739)-ease(t,.739,.785)
  const draw=ease(t,.02,.21)-ease(t,.79,.992)
  const distance=(pistol?.283:.261)*drop
  const side=clear*(pistol?-.111:-.087)
  const pitch=angle+.193*clear
  const magY=y-distance*Math.cos(angle)+seat*.006
  const magZ=z-distance*Math.sin(angle)+clear*.075
  const contact=length-(pistol?.016:.05)
  const palmY=magY-contact*Math.cos(pitch)
  const palmZ=magZ-contact*Math.sin(pitch)+.019
  const rest=foregrip[id]+(id===4 ? pump : 0)
  const roll=grip*(1-grip)*4
  return {
    magX:side,magY,magZ,pitch,
    handX:side-.046*roll+(pistol?-.021:0)*(1-grip),
    handY:lift[id]*(1-grip)+palmY*grip-.051*roll,
    handZ:rest*(1-grip)+palmZ*grip,
    handPitch:(Math.PI/2+pitch)*grip,
    tilt:draw+.054*seat,
    push:.014*seat-.015*drop
  }
}
