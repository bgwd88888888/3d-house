import type { Solid } from "../battle/maps"
import { half, type Kit } from "./kit"

type Atlas = "fronts" | "facades" | "sides" | "arcades" | "quarters"
type Front = [Atlas,number]

const fronts:Front[][]=[
  [["sides",3]],
  [["fronts",0],["fronts",1],["sides",4],["quarters",0],["quarters",1]],
  [["fronts",4],["sides",3],["quarters",2],["quarters",3]],
  [["arcades",0],["arcades",1],["arcades",2],["arcades",3],["arcades",4],["arcades",5],
    ["arcades",6],["arcades",7],["sides",5],["fronts",2],["fronts",3]],
  [["fronts",5],["quarters",4],["quarters",5],["facades",6]],
  [["fronts",6],["quarters",7],["fronts",7],["quarters",6]]
]

// South, east, north and west walls. The subway and arcade anchor opposite ends of the lane.
const nightBlocks=[
  [7,9,1,5],[8,6,1,2],[1,10,4,3],[0,4,6,7]
]

export function streetFace(id:number,b:Solid,yaw:number):Front {
  const red=(b.z || b.x)<0
  const side=(Math.round(yaw/half)+(red?6:4))%4
  const tiles=fronts[id]
  const choice=id===3 ? nightBlocks[b.style][side] : b.style+side*3
  return tiles[(choice+(red ? id===3?3:1 : 0))%tiles.length]
}

export function outerFace(id:number,i:number,yaw:number):Front {
  const tiles=fronts[id]
  return tiles[(i*3+Math.round(yaw/half)+tiles.length)%tiles.length]
}

export function cladding(kit:Kit,x:number,y:number,z:number,w:number,h:number,yaw:number,id:number,[atlas,index]:Front) {
  kit.panel(x,y,z,w,h,yaw,atlas,index,id===3 || id===5)
}
