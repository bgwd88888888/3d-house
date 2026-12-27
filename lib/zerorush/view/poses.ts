import type { Unit } from '../combat/model'

// Each sequence uses the fighter's own sprite cells, ordered from wind-up to recovery.
const actions=[
  [[4,5,5,7],[8,9,5,4],[6,7,7,4],[4,5,7,5,7,5,7,5,7,5,7],[4,6,6,8],[11,11,4,6,5,6,7,11]],
  [[4,5,7,4],[2,7,5,4],[4,5,6,7,6,7,4],[4,5,7,6,5,7],[4,4,4,7,5,2],[6,11,4,5,7,6,7,4,5,7]],
  [[5,5,7],[4,6,6,7],[4,7,7,5],[6,6,7,5],[4,11,7,0],[4,11,11,6,6,7,7]],
  [[4,5,5,0],[6,7,7,5],[4,6,11,7],[11,6,6,7],[4,11,6,6],[4,6,11,11,11,6,7]]
]
function attackFrame(u:Unit){
  if(u.skill<0 || !u.poseDuration)return u.pose
  if(u.pose===9)return 9
  const t=1-u.poseTime/u.poseDuration
  if(!u.skill && u.kind<2){
    if(t<.12)return 4
    if(t>.79)return u.pose===6?5:4
    return u.pose
  }
  const path=actions[u.kind][u.skill]
  return path[Math.min(path.length-1,Math.floor(t*path.length))]
}
export function pose(u:Unit){
  if(u.role==='hero'){
    if(!u.hp || u.stun || u.freeze)return 10
    if(u.dash)return 2
    if(u.poseTime)return attackFrame(u)
    if(u.z>0)return 8
    return u.walk?[1,2,3,2][Math.floor(u.age*12)%4]:0
  }
  if(!u.hp || u.stun || u.freeze)return 0
  if(u.poseTime)return u.pose
  return u.walk?Math.floor(u.age*8)%2:0
}
