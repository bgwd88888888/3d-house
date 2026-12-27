import { zones } from "../catalog"

export type Solid = {
  x: number; z: number; w: number; d: number; h: number
  kind: "block" | "crate" | "barrier" | "step" | "deck" | "pillar" | "wall"
  style: number
}
export type Arena = ReturnType<typeof buildMap>

export function buildMap(index: number) {
  const zone = zones[index]
  const { w, d } = zone
  const solids: Solid[] = []
  function add(kind: Solid["kind"], x: number, z: number, w: number, d: number, h: number, style = 0) {
    solids.push({ kind, x, z, w, d, h, style })
  }
  const builds = {
    port(s: number) {
      add("block", 5*s, 17*s, 7.4, 2.9, 3.1, 0)
      add("block", -8*s, 13*s, 3.1, 7.6, 6.1, 1)
      add("block", 12.8*s, 7.3*s, 3, 7, 3.2, 2)
      add("block", -3.5*s, 3.9*s, 7, 2.9, 3, 0)
      add("block", -10.7*s, .1*s, 6.5, 2.9, 3, 1)
      add("crate", -1*s, 13*s, 2.1, 2.1, 2, 0)
      add("crate", 5*s, 8.4*s, 2.6, 2.6, 1.25, 1)
      add("crate", -14*s, 16*s, 2.2, 2.2, 2.1)
      add("crate", 7*s, 2.4*s, 1.8, 1.8, 1.65)
      add("barrier", 16*s, 12*s, 4, .75, 1.06)
      add("barrier", -4*s, 19*s, 4, .75, 1)
      add("crate", 16*s, 1.1*s, 1.5, 1.5, 1.25, 2)
      stairs(s, -17, 6, 3, 6, 1.7)
    },
    sand(s: number) {
      add("block", -7*s, 17*s, 9, 4, 5.8)
      add("block", 11*s, 14*s, 5, 8, 4, 1)
      add("block", 2*s, 11*s, 6, 3, 4.4, 2)
      add("block", -15*s, 6*s, 7, 5, 5.5, 3)
      add("block", 8*s, 1*s, 6, 4, 4.4, 4)
      add("pillar", 2.4*s, 0, 1.45, 2.2, 4.7)
      add("crate", 6*s, 15*s, 1.6, 1.6, 1.6)
      add("crate", -5*s, 6*s, 2.4, 2.4, 1.2)
      add("crate", 17*s, 16*s, 2, 2, 2)
      add("crate", 16*s, 2*s, 2.5, 2.5, 1.5)
      add("barrier", -16*s, 21*s, 4, .8, 1)
      stairs(s, 20, 5.5, 4, 6, 1.8)
    },
    snow(s: number) {
      add("block", 1.4*s, 23*s, 8, 4, 3.6)
      add("block", 11*s, 15*s, 7, 10, 5.2, 1)
      add("block", -9*s, 7*s, 8, 4, 4, 2)
      add("block", 1.8*s, 3*s, 3, 6, 3, 3)
      add("crate", 3*s, 14*s, 2, 2, 1.6, 2)
      add("crate", -3*s, 18*s, 2.4, 2.4, 2.3, 1)
      add("crate", 16*s, 5*s, 2, 2, 2, 2)
      add("crate", -13*s, 20*s, 2.5, 2.5, 2.3)
      add("barrier", -7*s, 23*s, 5, .8, 1.1)
      add("barrier", -16*s, 1*s, 5, .8, 1)
      add("barrier", 11*s, 24*s, 6, .8, 1.1)
      stairs(s, -18.5, 13, 5, 8, 2.3)
    },
    neon(s: number) {
      add("block", 2.5*s, 14*s, 7, 3, 5.5)
      add("block", -8*s, 10*s, 4, 8, 7, 1)
      add("block", 13*s, 6*s, 8, 5, 7.5, 2)
      add("block", -4*s, 1*s, 4, 5, 4, 3)
      add("crate", 10*s, 15*s, 1.6, 1.6, 2.4, 2)
      add("crate", 1.8*s, 7.2*s, 2.1, 2.1, 1.8, 1)
      add("crate", -13*s, 2*s, 1.7, 1.7, 2.25, 2)
      add("barrier", -11*s, 16.5*s, 4, .8, 1.1)
      add("barrier", -14*s, 10*s, 4, .75, 1)
      add("crate", -8*s, 4*s, 1.4, 1.4, 1.05, 0)
    },
    garden(s: number) {
      add("block", 6*s, 16*s, 9, 2, 3.1)
      add("block", -12*s, 14*s, 7, 5, 4.7, 1)
      add("block", -3.5*s, 8*s, 3, 6, 3.1, 2)
      add("block", 12*s, 4*s, 6, 5, 4.3, 3)
      add("pillar", 3*s, 3*s, .85, .85, 4.2)
      add("pillar", -3*s, 3*s, .85, .85, 4.2)
      add("block", 19*s, 0, 6, 1.3, 3.2, 4)
      add("crate", 6*s, 8*s, 2.4, 2.4, 1.3)
      add("barrier", -6*s, 18*s, 3.8, .8, .95)
      add("crate", 14*s, 14*s, 2, 2, 1.8)
      stairs(s, 19, 9, 5.8, 6, 1.55)
    },
    villa(s: number) {
      add("block", -7*s, 18*s, 10, 3, 4.2)
      add("block", 12*s, 14*s, 6, 7, 6.5, 1)
      add("block", 4*s, 8*s, 4, 3.5, 3.8, 2)
      add("block", -14*s, 5*s, 6, 6, 4.3, 3)
      add("block", -5*s, .2*s, 3.3, 3.1, 2.7, 4)
      add("barrier", 16*s, 1*s, 6, 1, 1.15)
      add("barrier", 5*s, 19*s, 5, .8, 1.1)
      add("crate", -4*s, 12*s, 2.5, 2.5, 1.5, 2)
      add("crate", -18*s, 15*s, 2.3, 2.3, 2, 0)
      stairs(s, 20, 9, 6, 12, 2)
    }
  }
  function stairs(s: number, x: number, z: number, width: number, depth: number, height: number) {
    add("deck", x*s, z*s, width, depth, height)
    const count = Math.ceil(height / .24)
    for (const end of [-1, 1]) {
      for (let i = 1; i < count; i++) {
        const center = z*s + end * (depth / 2 + (count - i - .5) * .44)
        if (Math.abs(center) < d/2) add("step", x*s, center, width, .44, height * i/count)
      }
    }
  }
  for (const s of [-1, 1]) {
    builds[zone.theme](s)
    add("wall", (w/2 + .45)*s, 0, .9, d + 2, 5)
    add("wall", 0, (d/2 + .45)*s, w, .9, 6)
  }
  if (zone.theme === "garden") add("deck", 0, 0, 7, 7, .26)
  if (zone.theme === "villa") {
    add("deck", 0, 0, 6, 6, .96)
    for (let i = 1; i <= 3; i++)
      for (const s of [-1, 1]) add("step", 0, s*(4.75 - i*.5), 6, .5, i*.24)
  }
  return { index, zone, w, d, solids }
}
