import type { Fighter, Input, Match } from "./types"
import { clamp, eye, floorAt, inside, radius } from "./geometry"
import { meleeWeapon } from "../meleeCatalog"
import { lunge } from "./melee"
import type { Arena } from "./maps"

function slide(p: Fighter, map: Arena, axis: "x" | "z", amount: number, fighters:readonly Fighter[]) {
  if (!amount) return
  // Only stop motion towards a living opponent. Team mates can share a doorway.
  const side=axis==="x"?"z":"x", sign=Math.sign(amount), spacing=radius*2
  for(const q of fighters) {
    if (q.team===p.team || !q.hp) continue
    const gap=(q[axis]-p[axis])*sign, offset=p[side]-q[side]
    if (gap<=0 || gap>=spacing+Math.abs(amount) || Math.abs(offset)>=spacing) continue
    if (p.y>q.y+eye(q)+.18 || q.y>p.y+eye(p)+.18) continue
    const clearance=gap-Math.sqrt(spacing*spacing-offset*offset)
    if (clearance<=0) return
    amount=sign*Math.min(Math.abs(amount),clearance)
  }
  p[axis] += amount
  for (const b of map.solids) {
    if (b.h > p.y + .29 && inside(p.x, p.z, b, radius - .00001)) {
      const half = (axis === "x" ? b.w : b.d)/2
      p[axis] = b[axis] - Math.sign(amount)*(half + radius)
    }
  }
}

export function move(p: Fighter, cmd: Input, map: Arena, dt: number, fighters:readonly Fighter[]=[],shove?:Match["shoves"][number]) {
  p.yaw = cmd.yaw
  p.pitch = clamp(cmd.pitch, -1.48, 1.48)
  p.crouch = cmd.crouch
  p.aim = p.slot!==2 && cmd.aim && !p.reload && !(p.gun===3 && p.cooldown>.27)
  p.sprint = cmd.sprint && cmd.forward > 0 && !p.crouch && !cmd.shoot && !cmd.tap && !cmd.aim && !p.reload
    && !(p.slot===2 && (cmd.altTap || p.flash>0))
  if (cmd.jump && p.grounded && !p.crouch) {
    p.vy = 6.6
    p.grounded = false
  }
  const speed = (p.sprint ? 7.9 : p.crouch ? 2.55 : p.aim ? 3.1 : 5.45) *
    (p.slot===2 ? meleeWeapon(p.melee).speed : p.gun === 2 || p.slot ? 1.09 : p.gun === 3 ? .91 : 1)
  const sin = Math.sin(p.yaw), cos = Math.cos(p.yaw)
  const scale = speed*dt / Math.max(1, Math.hypot(cmd.forward, cmd.right))
  const forward=p.slot===2 && cmd.forward>0 ? cmd.forward*(1+lunge(p)/speed) : cmd.forward
  const { x, z } = p
  slide(p, map, "x", (cmd.right*cos + forward*sin)*scale,fighters)
  slide(p, map, "z", (cmd.right*sin - forward*cos)*scale,fighters)
  if (shove && shove.left>0) {
    const step=dt*shove.left
    slide(p,map,"x",shove.x*step,fighters)
    slide(p,map,"z",shove.z*step,fighters)
    shove.left=Math.max(0,shove.left-dt)
  }
  p.speed = Math.hypot(p.x-x, p.z-z)/dt
  p.vy -= 18.8*dt
  p.y += p.vy*dt
  const floor = floorAt(p.x, p.z, map.solids, radius-.0001)
  p.grounded = p.y <= floor
  if (p.grounded) {
    p.y = floor
    p.vy = 0
  }
}
