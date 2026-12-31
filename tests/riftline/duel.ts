import { defaultSetup } from "../../lib/riftline/catalog"
import { advance,createMatch } from "../../lib/riftline/battle/simulation"

export function duel(distance=1.4,melee=0) {
  const game=createMatch({...defaultSetup,map:0,mode:2,melee},0,"先锋",()=>.2)
  game.map.solids.length=0
  for (const f of game.fighters) {
    f.human=true
    f.shield=f.cooldown=0
  }
  const p=game.fighters[0],q=game.fighters[5],a=game.inputs[0],b=game.inputs[5]
  Object.assign(p,{x:0,z:0,yaw:0})
  Object.assign(q,{x:0,z:-distance,yaw:Math.PI})
  a.yaw=0
  b.yaw=Math.PI
  const step=(n=1)=>{for(let i=0;i<n;i++) advance(game)}
  return {game,p,q,a,b,step}
}
