import * as T from "three"
import type { Arena } from "../battle/maps"
import { floorAt } from "../battle/geometry"
import { seeded } from "./kit"
import { rain } from "./rain"
import { airborne, leafShape } from "./airborne"

// Reject the full sweep of a particle, including the overhang of the pavilion.
// The seed marks a world-space landing point, not an offset from the camera.
function samples(map:Arena,quality:number) {
  const random=seeded(3024)
  const {index,w,d}=map
  const density=[62,67,920,830,126,55][index]
  const target=Math.round(density*[.8,1.45,2.1][quality])
  const margin=index===3 ? .71 : index===4 ? 1.12 : .89
  const seeds:number[]=[]
  for(let i=0;i<target*8 && seeds.length<target*4;i++) {
    const x=(random()-.5)*w,z=(random()-.5)*d
    if (floorAt(x,z,map.solids,margin)>0) continue
    if (index===4 && Math.max(Math.abs(x),Math.abs(z))<4.34+margin) continue
    if (index===1 && Math.abs(x)<2.64 && Math.abs(z)<2.2) continue
    seeds.push(x,z,random(),random())
  }
  return new T.InstancedBufferAttribute(new Float32Array(seeds),4)
}

function panels(count:number) {
  const points:number[]=[],order:number[]=[]
  for (let i=0;i<count;i++) {
    points.push(-1,-1,i,1,-1,i,1,1,i,-1,1,i)
    const offset=4*i
    order.push(offset,offset+1,offset+2,offset,offset+2,offset+3)
  }
  const geometry=new T.InstancedBufferGeometry()
  geometry.setIndex(order)
  geometry.setAttribute("position",new T.Float32BufferAttribute(points,3))
  return geometry
}

export function weather(scene:T.Scene,map:Arena,quality:number):(t:number,dt:number)=>void {
  const {theme}=map.zone, autumn=theme==="garden", wet=theme==="neon"
  const shape=autumn ? leafShape() : panels(wet?3:1)
  const seeds=samples(map,quality)
  shape.setAttribute("seed",seeds)
  shape.instanceCount=seeds.count
  const seconds={value:0}
  const material=new T.ShaderMaterial({
    uniforms:{seconds},
    ...(wet ? rain : airborne(autumn,theme==="snow")),
    side:autumn ? T.DoubleSide : T.FrontSide,
    transparent:true,depthWrite:false
  })
  material.forceSinglePass=true
  const particles=new T.Mesh(shape,material)
  particles.frustumCulled=false
  particles.renderOrder=1
  scene.add(particles)
  // Replay seeks, pauses and frame skips use the same analytic trajectory.
  return function update(t:number) {
    seconds.value=t
  }
}
