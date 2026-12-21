import { BufferGeometry, Float32BufferAttribute, type Material } from "three";
import { Parts, type Paint, type XYZ } from "./geometry";

export type Section = [z: number, x: number, y: number, width: number, height: number];

// Chamfered cross sections along the wheelbase, with a crease between adjacent panels.
export function shell(parts: Parts, color: Paint, sections: Section[], mat?: Material) {
  const rim = [[-0.68,1],[0.68,1],[0.95,0.72],[1,0.14],[0.94,-0.65],[0.65,-1],[-0.65,-1],[-0.94,-0.65],[-1,0.14],[-0.95,0.72]];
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
