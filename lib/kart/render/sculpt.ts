import { BufferGeometry, Float32BufferAttribute, Vector3 } from "three";
import type { XYZ } from "./geometry";

// Shape-preserving cubic interpolation. A local maximum (e.g. a wheel arch)
// has zero slope, so neither the paint nor its trim overshoots the guide.
function slope(a: number, b: number) {
  return a * b > 0 ? 2 * a * b / (a + b) : 0;
}

export function refine<T extends number[]>(guides: T[], steps: number): T[] {
  if (steps <= 1 || guides.length < 3) return guides;
  const rows: T[] = [];
  for (let i = 1; i < guides.length; i++) {
    const a = guides[i - 1], b = guides[i];
    rows.push(a);
    for (let j = 1; j < steps; j++) {
      const t = j / steps, v = 1 - t;
      rows.push(a.map((x, k) => {
        const delta = b[k] - x;
        const enter = i === 1 ? delta : slope(x - guides[i - 2][k], delta);
        const exit = i === guides.length - 1 ? delta : slope(delta, guides[i + 1][k] - b[k]);
        return x + delta * t * t * (3 - 2 * t) + t * v * (v * enter - t * exit);
      }) as T);
    }
  }
  rows.push(guides[guides.length - 1]);
  return rows;
}

// Clockwise rings viewed along the sweep. Separate cap vertices leave a clean
// machined edge. Central differences keep highlights symmetric on mirrored parts.
export function loft(rings: XYZ[][]) {
  const vertices: number[] = [], normals: number[] = [], indices: number[] = [], uv: number[] = [];
  const n = rings[0].length, last = rings.length - 1;
  const along = new Vector3(), across = new Vector3(), tmp = new Vector3();
  for (let i = 0; i <= last; i++) {
    const row = rings[i];
    for (let j = 0; j < n; j++) {
      const k = (j + 1) % n;
      vertices.push(...row[j]);
      uv.push(j / n, i / last);
      along.fromArray(rings[Math.min(i + 1, last)][j]).sub(tmp.fromArray(rings[Math.max(0, i - 1)][j]));
      across.fromArray(row[k]).sub(tmp.fromArray(row[(j + n - 1) % n]));
      normals.push(...along.cross(across).normalize().toArray());
      if (!i) continue;
      const a = i * n + j, b = i * n + k;
      indices.push(a - n, a, b - n, a, b, b - n);
    }
  }
  for (const i of [0, last]) {
    const start = vertices.length / 3;
    const row = rings[i];
    along.fromArray(row[1]).sub(tmp.fromArray(row[0]));
    across.fromArray(row[Math.floor(n / 2)]).sub(tmp.fromArray(row[0]));
    along.cross(across).normalize().multiplyScalar(i ? -1 : 1);
    for (let j = 0; j < n; j++) {
      vertices.push(...row[j]);
      normals.push(...along.toArray());
      uv.push(j / n, i / last);
      if (j > 1) indices.push(start, start + j - (i ? 0 : 1), start + j - (i ? 1 : 0));
    }
  }
  const geometry = new BufferGeometry();
  geometry.setAttribute("position", new Float32BufferAttribute(vertices, 3));
  geometry.setAttribute("normal", new Float32BufferAttribute(normals, 3));
  geometry.setAttribute("uv", new Float32BufferAttribute(uv, 2));
  geometry.setIndex(indices);
  return geometry;
}
