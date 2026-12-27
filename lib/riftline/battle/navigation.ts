import type { Arena } from "./maps"
import type { Point } from "./types"
import { clamp, floorAt, radius } from "./geometry"

export type Navigation = ReturnType<typeof buildNavigation>

// A shared half-metre grid. Edges are directional so a drop is not a route up a wall.
export function buildNavigation(map: Arena) {
  const width = map.w*2, depth = map.d*2
  const count = width*depth
  const heights = new Float32Array(count)
  const queue = new Int32Array(count)
  const parent = new Int32Array(count)
  const cell = (x: number, z: number) =>
    clamp(Math.floor(z*2 + depth/2), 0, depth-1)*width + clamp(Math.floor(x*2 + width/2), 0, width-1)
  const center = (i: number) => ({ x: (i%width+.5-width/2)/2, y: heights[i], z: (Math.floor(i/width)+.5-depth/2)/2 })
  for (let i = 0; i < count; i++) {
    const { x, z } = center(i)
    heights[i] = floorAt(x, z, map.solids, radius+.02)
  }
  const directions = [1, -1, width, -width, width+1, width-1, -width+1, -width-1]
  const graph = Array.from({ length: count }, (_, i) => {
    if (heights[i] > 2.35) return []
    return directions.map(v => v+i).filter(j => {
      if (!(heights[j] <= heights[i]+.29)) return false
      const dx = j%width - i%width, dz = j-i-dx
      return Math.abs(dx) <= 1 && heights[i+dx] <= heights[i]+.29 && heights[i+dz] <= heights[i]+.29
    })
  })
  function nearest(p: Point) {
    const id = cell(p.x, p.z)
    if (graph[id].length && heights[id] <= p.y+.29) return id
    for (let r=1; r<=8; r++) {
      for (const v of directions) {
        const i = id + v*r
        if (graph[i]?.length && heights[i] <= p.y+.29) return i
      }
    }
    return id
  }
  function route(a: Point, b: Point, maxSteps: number) {
    const start = nearest(a), end = cell(b.x, b.z)
    let best = start, dist = Infinity, head = 0, tail = 1
    parent.fill(-1)
    parent[start] = start
    queue[0] = start
    while (head < tail) {
      const i = queue[head++]
      const delta = (i%width - end%width)**2 + (Math.floor(i/width)-Math.floor(end/width))**2
      if (delta < dist) {
        dist = delta
        best = i
        if (dist === 0) break
      }
      for (const j of graph[i]) {
        if (parent[j] >= 0) continue
        parent[j] = i
        queue[tail++] = j
      }
    }
    const path = [best]
    while (best !== start) {
      best = parent[best]
      path.push(best)
    }
    let k = path.length-1
    const stride = path[k-1]-start
    while (k > 0 && path[k-1]-path[k] === stride && path.length-k <= maxSteps) k--
    return path[k]
  }
  return { route, center, cell }
}
