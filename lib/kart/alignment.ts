import type { Knot } from "./circuits";

export type Vertex = [x: number, z: number, radius?: number];
type XY = [number, number];

// Round each surveyed corner with a tangent arc. Spacing the straight knots
// separately keeps the short hairpins round even after a very long straight.
export function alignment(vertices: Vertex[], drop: number, summit: number, ripple: number, peaks = 1): Knot[] {
  const points: XY[] = [];
  const lengths: number[] = [];
  let distance = 0;
  function add(x: number, z: number) {
    const last = points[points.length - 1];
    const gap = last ? Math.hypot(x - last[0], z - last[1]) : 0;
    if (last && gap < 0.01) return;
    if (last && gap > 17) {
      const n = Math.ceil(gap / 14);
      for (let i = 1; i < n; i++) {
        points.push([last[0] + (x - last[0]) * i / n, last[1] + (z - last[1]) * i / n]);
        lengths.push(distance + gap * i / n);
      }
    }
    distance += gap;
    points.push([x, z]);
    lengths.push(distance);
  }
  for (const [i, [x, z, r = 36]] of vertices.entries()) {
    if (!i) { add(x, z); continue; }
    const [px, pz] = vertices[i - 1];
    const [nx, nz] = vertices[(i + 1) % vertices.length];
    const a = Math.atan2(z - pz, x - px);
    const delta = Math.atan2(nz - z, nx - x) - a;
    const arc = Math.atan2(Math.sin(delta), Math.cos(delta));
    const reach = r * Math.tan(Math.abs(arc / 2));
    const signed = Math.sign(arc) * r;
    const cx = x - reach * Math.cos(a) - signed * Math.sin(a);
    const cz = z - reach * Math.sin(a) + signed * Math.cos(a);
    const n = Math.max(2, Math.ceil(Math.abs(arc) * r / 8));
    for (let j = 0; j <= n; j++) {
      const heading = a + arc * j / n;
      add(cx + signed * Math.sin(heading), cz - signed * Math.cos(heading));
    }
  }
  add(0, 0);
  points.pop();
  return points.map(([x, z], i) => {
    const t = (lengths[i] / distance - summit) * Math.PI * 2;
    return [x, 22 + drop * (1 + Math.cos(t * peaks)) / 2 + ripple * Math.sin(4 * t) * Math.sin(t), z];
  });
}
