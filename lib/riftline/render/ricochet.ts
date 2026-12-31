import type { Arena, Solid } from "../battle/maps"
import type { Point } from "../battle/types"

export function impactMaterial(map:Arena,solid?:Solid) {
  const {theme}=map.zone
  if(!solid) return theme==="snow" ? "snow" : "stone"
  if(solid.kind==="crate") return solid.style ? "metal" : "wood"
  if(solid.kind==="block" && (theme==="port" || theme==="snow" || theme==="neon")) return "metal"
  if(theme==="garden" && solid.kind==="pillar") return "wood"
  return "stone"
}

export type ImpactMaterial=ReturnType<typeof impactMaterial>

// Sample the outward hemisphere of an axis-aligned surface. At grazing angles,
// the tangential component of the incoming ray biases the fan along the wall.
export function sparkVelocity(face:Point,ray:Point,speed:number,rotation:number,slope:number) {
  const a=Math.sin(rotation),b=Math.cos(rotation)
  const dot=ray.x*face.x+ray.y*face.y+ray.z*face.z
  const x=face.x*slope+(face.x?0:a)+(ray.x-dot*face.x)*1.37
  const y=face.y*slope+(face.y?0:b)+(ray.y-dot*face.y)*1.37
  const z=face.z*slope+(face.z?0:face.x?a:b)+(ray.z-dot*face.z)*1.37
  const length=speed/Math.hypot(x,y,z)
  return {x:x*length,y:y*length,z:z*length}
}
