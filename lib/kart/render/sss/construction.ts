import { BufferGeometry, CatmullRomCurve3, Float32BufferAttribute, TubeGeometry, Vector3, type Material } from "three";
import { refine } from "../sculpt";
import type { Edition } from "../../series";
import { type Section, shell } from "../coachwork";
import type { Parts, XYZ, surfaces } from "../geometry";

export const graphite = "#10121e";
export const black = "#060817";
export const sides = [-1, 1];
export interface Kit {
  spec: Edition;
  m: ReturnType<typeof surfaces>;
  paint: string;
  trim: string;
  body: Parts;
}
export type PrototypeKit = Kit & { spec: Exclude<Edition, { chassis: number }> };

export function mirror(rows: Section[], side: number) {
  return rows.map(([z, x, y, width, h]): Section => [z, x * side, y, width, h]);
}

export function stroke(parts: Parts, mat: Material, color: string, side: number, width: number, path: XYZ[]) {
  if (!parts.lowDetail && path.length > 2) {
    const curve = new CatmullRomCurve3(path.map(([x,y,z]) => new Vector3(side*x,y,z)));
    const steps = (path.length - 1) * (parts.compact ? 2 : 4);
    parts.add(new TubeGeometry(curve, steps, width, parts.compact ? 4 : 6), color, undefined, undefined, undefined, mat);
    return;
  }
  for (let i = 1; i < path.length; i++) {
    const [x, y, z] = path[i - 1];
    const [u, v, w] = path[i];
    parts.rod(color, [side * x, y, z], [side * u, v, w], width, mat, 6);
  }
}

// Swept, bevelled plate. The width follows the local tangent, including on curved wing tips.
export type Rib = [x: number, y: number, z: number, width: number];
export function blade(parts: Parts, color: string, side: number, ribs: Rib[], thickness: number, mat?: Material) {
  const positions: number[] = [], index: number[] = [];
  const rows = parts.lowDetail ? ribs : refine(ribs, parts.compact || ribs.length > 9 ? 2 : 3);
  const path = rows.map(([x, y, z]) => new Vector3(side * x, y, z));
  const profile = !parts.lowDetail && !parts.compact ? [
    [-1,0],[-0.946,-0.36],[-0.65,-0.83],[-0.39,-0.97],[0.22,-1],[0.41,-0.968],[0.96,-0.24],
    [1,0],[0.94,0.24],[0.47,0.94],[0.35,1],[-0.38,0.952],[-0.69,0.81],[-0.954,0.35],
  ] : [[-1, 0], [-0.6, -0.78], [0.32, -1], [1, 0], [0.44, 1], [-0.67, 0.82]];
  const n = profile.length;
  for (let i = 0; i < path.length; i++) {
    const dir = path[Math.min(i + 1, path.length - 1)].clone().sub(path[Math.max(i - 1, 0)]).normalize();
    const across = new Vector3(-dir.y, dir.x, 0).normalize();
    const normal = dir.clone().cross(across);
    const width = rows[i][3];
    for (let k = 0; k < n; k++) {
      const [u, v] = profile[k];
      const p = path[i].clone().addScaledVector(across, width * u * 0.5)
        .addScaledVector(normal, Math.min(thickness, width) * v * 0.5);
      positions.push(p.x, p.y, p.z);
      if (!i) continue;
      const a = i * n + k, b = i * n + (k + 1) % n;
      index.push(a - n, b - n, a, b - n, b, a);
    }
  }
  const end = (path.length - 1) * n;
  for (let i = 2; i < n; i++) index.push(0, i, i - 1, end, end + i - 1, end + i);
  const shape = new BufferGeometry();
  shape.setAttribute("position", new Float32BufferAttribute(positions, 3));
  shape.setIndex(index);
  shape.computeVertexNormals();
  parts.add(shape, color, undefined, undefined, undefined, mat);
}

export function pinstripe(body: Parts, rows: Section[], s: number, color: string, offset: number, size: number, mat?: Material) {
  shell(body, color, rows.map(([z, x, y, w, h]): Section => [
    z, x + w * offset * s, y + h * 0.5 + 0.005, Math.min(size, w * 0.28), 0.013,
  ]), mat);
}
