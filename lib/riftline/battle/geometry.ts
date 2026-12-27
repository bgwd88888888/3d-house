import type { Facing, Fighter, Point } from "./types"
import type { Solid } from "./maps"

export const radius = .36
export const eye = (p: Fighter) => p.crouch ? 1.06 : 1.6
export const origin = (p: Fighter): Point => ({ x: p.x, y: p.y + eye(p), z: p.z })
export const distance = (a: Point, b: Point) => Math.hypot(a.x - b.x, a.z - b.z)
export const clamp = (v: number, min: number, max: number) => Math.min(max, Math.max(min, v))
export function direction(yaw: number, pitch: number): Point {
  const c = Math.cos(pitch)
  return { x: Math.sin(yaw)*c, y: Math.sin(pitch), z: -Math.cos(yaw)*c }
}
export function bearing(a: Point, b: Point): Facing {
  return { yaw: Math.atan2(b.x - a.x, a.z - b.z), pitch: Math.atan2(b.y - a.y, distance(a, b)) }
}
export const angle = (a: number) => Math.atan2(Math.sin(a), Math.cos(a))
export function along(p: Point, v: Point, t: number): Point {
  return { x: p.x + v.x*t, y: p.y + v.y*t, z: p.z + v.z*t }
}
export function inside(x: number, z: number, b: Solid, extra = 0) {
  return Math.abs(x - b.x) < b.w/2 + extra && Math.abs(z - b.z) < b.d/2 + extra
}
export function floorAt(x: number, z: number, solids: Solid[], extra = 0) {
  let floor = 0
  for (const b of solids) if (b.h > floor && inside(x, z, b, extra)) floor = b.h
  return floor
}

function boxRay(a: Point, inv: Point, x: number, z: number, w: number, d: number, bottom: number, top: number) {
  const x1 = (x-w/2-a.x)*inv.x, x2 = (x+w/2-a.x)*inv.x
  const z1 = (z-d/2-a.z)*inv.z, z2 = (z+d/2-a.z)*inv.z
  const y1 = (bottom-a.y)*inv.y, y2 = (top-a.y)*inv.y
  const near = Math.max(0, Math.min(x1,x2), Math.min(z1,z2), Math.min(y1,y2))
  const far = Math.min(Math.max(x1,x2), Math.max(z1,z2), Math.max(y1,y2))
  return near <= far ? near : Infinity
}
const inverse = (v: Point) => ({ x: 1/(v.x || 1e-10), y: 1/(v.y || 1e-10), z: 1/(v.z || 1e-10) })
export function wallHit(a: Point, v: Point, solids: Solid[], limit = 100) {
  let t = v.y < 0 ? Math.min(limit, -a.y/v.y) : limit
  const inv = inverse(v)
  for (const b of solids) {
    if (Math.min(a.y, a.y + v.y*t) > b.h) continue
    t = Math.min(t, boxRay(a, inv, b.x, b.z, b.w, b.d, 0, b.h))
  }
  return t
}
export function visible(a: Point, b: Point, solids: Solid[]) {
  const v = { x: b.x - a.x, y: b.y - a.y, z: b.z - a.z }
  return wallHit(a, v, solids, 1) >= .9999
}
export function trace(a: Point, v: Point, team: number, fighters: Fighter[], solids: Solid[]) {
  let t = wallHit(a, v, solids)
  const inv = inverse(v)
  let victim: Fighter | undefined, head = false, legs = false
  for (const p of fighters) {
    if (p.team === team || p.hp <= 0) continue
    const neck = p.y + eye(p) - (p.crouch ? .11 : .17)
    const helmet = boxRay(a, inv, p.x, p.z, .4, .4, neck, neck+.4)
    const body = boxRay(a, inv, p.x, p.z, .7, .59, p.y, neck)
    const hit = Math.min(helmet, body)
    if (hit >= t) continue
    t = hit
    victim = p
    head = helmet <= body
    legs = a.y + v.y*t < p.y + eye(p)*.39
  }
  return { pos: along(a, v, t), victim, head, legs, t }
}
