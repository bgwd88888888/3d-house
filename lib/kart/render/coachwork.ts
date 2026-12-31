import { BufferGeometry, Float32BufferAttribute, type Material } from "three";
import { Parts, type Paint, type XYZ } from "./geometry";
import { loft, refine } from "./sculpt";

export type Section = [z: number, x: number, y: number, width: number, height: number];

// The narrow shoulder either side of the crown picks up a line of reflected light.
const shoulder = [[0,1.018],[0.57,1],[0.67,0.98],[0.76,0.91],[0.928,0.7],[0.966,0.59],
  [1,0.12],[0.998,-0.12],[0.935,-0.662],[0.844,-0.851],[0.619,-1]];
const crown = [...shoulder, ...shoulder.slice(1).reverse().map(([x, y]) => [-x, y])];
const raceCrown = crown.filter((_, i) => [0, 1, 3, 4, 6, 8, 10].includes(Math.min(i, crown.length - i)));
const edge = [[-0.78,1],[0.78,1],[1,0.42],[0.94,-0.66],[0.6,-1],[-0.6,-1],[-0.94,-0.66],[-1,0.42]];

export function shell(parts: Parts, color: Paint, sections: Section[], mat?: Material) {
  if (!parts.lowDetail) {
    const wide = sections.some(row => row[3] > 0.16 && row[4] > 0.045);
    const rim = wide ? (parts.compact ? raceCrown : crown) : edge;
    const rings = refine(sections, parts.compact ? 2 : 3).map(([z, x, y, w, h]) =>
      rim.map(([u, v]): XYZ => [x + u * w / 2, y + v * h / 2, z]));
    parts.add(loft(rings), color, undefined, undefined, undefined, mat);
    return;
  }
  const rim = [[-0.74,1],[0.74,1],[1,0.1],[0.72,-1],[-0.72,-1],[-1,0.1]];
  const vertices: number[] = [];
  const indices: number[] = [];
  function corner(i: number, j: number) {
    const [z, x, y, w, h] = sections[i];
    const [u, v] = rim[j % rim.length];
    vertices.push(x + u * w / 2, y + v * h / 2, z);
  }
  for (let j = 0; j < rim.length; j++) {
    for (let i = 0; i < sections.length; i++) {
      const a = vertices.length / 3;
      corner(i, j);
      corner(i, j + 1);
      if (i > 0) indices.push(a - 2, a, a - 1, a, a + 1, a - 1);
    }
  }
  const last = sections.length - 1;
  for (const i of [0, last]) {
    const start = vertices.length / 3;
    for (let j = 0; j < rim.length; j++) corner(i, j);
    for (let j = 2; j < rim.length; j++) {
      if (i === 0) indices.push(start, start + j - 1, start + j);
      else indices.push(start, start + j, start + j - 1);
    }
  }
  const geometry = new BufferGeometry();
  geometry.setAttribute("position", new Float32BufferAttribute(vertices, 3));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  parts.add(geometry, color, undefined, undefined, undefined, mat);
}

export function panel(parts: Parts, color: Paint, corners: XYZ[], mat?: Material) {
  const geometry = new BufferGeometry();
  geometry.setAttribute("position", new Float32BufferAttribute(corners.flat(), 3));
  const indices: number[] = [];
  for (let i = 2; i < corners.length; i++) indices.push(0, i - 1, i);
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  parts.add(geometry, color, undefined, undefined, undefined, mat);
}
