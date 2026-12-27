import { BufferGeometry, DoubleSide, Float32BufferAttribute, MeshStandardMaterial } from "three";
import type { Parts, XYZ } from "./geometry";
import { surfaceMap } from "./surfaceMap";

export function inlays() {
  const weave = surfaceMap("twill", 33);
  weave.repeat.set(5, 3);
  weave.anisotropy = 4;
  return {
    carbon: new MeshStandardMaterial({ map: weave, side: DoubleSide, roughness: 0.31, metalness: 0.42 }),
    grille: new MeshStandardMaterial({ map: surfaceMap("honeycomb", 16), side: DoubleSide, roughness: 0.45, metalness: 0.55 }),
  };
}

// Project the perforations in panel coordinates, keeping cell size constant
// when the width or taper changes between editions.
export function insert(parts: Parts, material: MeshStandardMaterial, corners: XYZ[], size = 0.178) {
  const geometry = new BufferGeometry();
  const [a,b] = corners;
  const dx = b[0]-a[0], dz = b[2]-a[2];
  const length = Math.hypot(dx,dz);
  const uv = corners.flatMap(([x,y,z]) => [((x-a[0])*dx+(z-a[2])*dz)/(length*size), (y-a[1])/size]);
  const indices: number[] = [];
  for (let i = 2; i < corners.length; i++) indices.push(0,i-1,i);
  geometry.setAttribute("position", new Float32BufferAttribute(corners.flat(),3));
  geometry.setAttribute("uv", new Float32BufferAttribute(uv,2));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  parts.add(geometry,"white",undefined,undefined,undefined,material);
}
