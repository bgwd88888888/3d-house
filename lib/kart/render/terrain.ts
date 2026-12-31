import { Box3, BufferGeometry, Color, DoubleSide, Float32BufferAttribute, Mesh, MeshLambertMaterial, PlaneGeometry, Sphere, Vector3 } from "three";
import { clamp, lerp } from "../track";
import type { Scenery } from "./scenery";
import { groundMap } from "./surfaceMap";

const spacing = 10;
const reach = 190;

// Generate continuous normals on the complete grid before the culling tiles
// share those attributes. Each quad uses the same diagonal as the height query.
export function smoothHills(geo: BufferGeometry, w: number, h: number) {
  const indices: number[] = [];
  for (let j=0;j<h-1;j++) for (let i=0;i<w-1;i++) {
    const k = j*w+i;
    indices.push(k,k+w,k+1,k+1,k+w,k+w+1);
  }
  geo.setIndex(indices);
  geo.computeVertexNormals();
  geo.setIndex(null);
}

// Share the hillside vertices, but cull tiles outside the camera independently.
export function addHills(root: Scenery["root"], grid: BufferGeometry, width: number, rows: number,
  material: MeshLambertMaterial) {
  const stride = 30;
  const point = new Vector3();
  for (let z = 0; z < rows - 1; z += stride) {
    for (let x = 0; x < width - 1; x += stride) {
      const bounds = new Box3();
      const indices: number[] = [];
      for (let j = z; j <= Math.min(z + stride, rows - 1); j++) {
        for (let i = x; i <= Math.min(x + stride, width - 1); i++) {
          const k = j * width + i;
          bounds.expandByPoint(point.fromBufferAttribute(grid.attributes.position, k));
          if (i > x && j > z) indices.push(k - width - 1, k - 1, k - width, k - width, k - 1, k);
        }
      }
      const tile = new BufferGeometry();
      tile.attributes = grid.attributes;
      tile.setIndex(indices);
      tile.boundingSphere = bounds.getBoundingSphere(new Sphere());
      const hills = new Mesh(tile, material);
      hills.receiveShadow = true;
      root.add(hills);
    }
  }
}

// Blend elevations of adjacent switchbacks into a single hillside. Reserve
// clearance around both roads before adding relief to the unpaved areas.
export function valley({ track, root, id, random }: Scenery) {
  const path = track.samples.concat(...track.cuts.map(cut => cut.samples));
  const xs = path.map(p => p.x), zs = path.map(p => p.z);
  const x0 = Math.min(...xs) - 390, z0 = Math.min(...zs) - 390;
  const width = Math.ceil((Math.max(...xs) + 390 - x0) / spacing);
  const rows = Math.ceil((Math.max(...zs) + 390 - z0) / spacing);
  const size = width * rows;
  const height = new Float32Array(size), weight = new Float32Array(size);
  const distance = new Float32Array(size).fill(reach);
  const limit = new Float32Array(size).fill(Infinity);
  for (let i = 0; i < path.length; i += 5) {
    const p = path[i];
    const u = (p.x - x0) / spacing, v = (p.z - z0) / spacing;
    for (let z = Math.ceil(v - reach / spacing); z <= v + reach / spacing; z++) {
      for (let x = Math.ceil(u - reach / spacing); x <= u + reach / spacing; x++) {
        const d = Math.sqrt((u - x) ** 2 + (v - z) ** 2) * spacing;
        if (d >= reach) continue;
        const index = z * width + x;
        const w = (1 - d / reach) ** 3 / (d * d + 75);
        height[index] += p.y * w;
        weight[index] += w;
        limit[index] = Math.min(limit[index], p.y - 7 + Math.max(0, d - 36) * 1.7);
        distance[index] = Math.min(distance[index], d);
      }
    }
  }
  const position: number[] = [], color: number[] = [], uv: number[] = [];
  const snow = id === "frost", night = id === "lantern";
  const base = new Color(snow ? "#607997" : night ? "#152942" : "#55463c");
  const crest = new Color(snow ? "#ecf8ff" : night ? "#494571" : "#a59a54");
  const tint = new Color();
  for (let i = 0; i < size; i++) {
    const x = i % width, z = Math.floor(i / width);
    const d = distance[i];
    const ridge = Math.sin(x * 0.083 + Math.cos(z * 0.17)) * Math.cos(z * 0.082) + 0.24 * Math.sin(x * 0.25 + z * 0.13);
    const h = weight[i] ? height[i] / weight[i] : 0;
    const slope = (ridge * 0.83 + 0.12) * Math.max(0, d - 20) + random() * 6;
    const y = Math.min(limit[i], lerp(h - 7 + slope, -4, clamp((d - 115) / 75, 0, 1)));
    position.push(x0 + x * spacing, y, z0 + z * spacing);
    uv.push((x0 + x * spacing + 0.487*y)/14, (z0 + z * spacing + y)/14);
    tint.copy(base).lerp(crest, clamp((snow ? 0.36 : 0.15) + y / 550 + ridge * 0.27 + random() * 0.16, 0, 1));
    color.push(tint.r, tint.g, tint.b);
  }
  const geometry = new BufferGeometry();
  geometry.setAttribute("position", new Float32BufferAttribute(position, 3));
  geometry.setAttribute("color", new Float32BufferAttribute(color, 3));
  geometry.setAttribute("uv", new Float32BufferAttribute(uv, 2));
  smoothHills(geometry,width,rows);
  // Wind-packed snow stays on shelves. Expose darker strata where the
  // terrain is too steep for snow or soil to collect.
  const facing = geometry.getAttribute("normal");
  const colors = geometry.getAttribute("color");
  const rock = new Color(snow ? "#475979" : night ? "#271f43" : "#684537");
  for (let i = 0; i < size; i++) {
    const h = position[i * 3 + 1];
    const ridge = Math.sin(h * .36 + position[i * 3] * .045) + .5 * Math.sin(h * .82);
    const steepness = 1 - Math.abs(facing.getY(i));
    const weight = clamp((steepness - .105 + ridge * .055) * 2.18, 0, .91);
    tint.fromBufferAttribute(colors, i).lerp(rock, weight).multiplyScalar(1 + weight * ridge * .18);
    colors.setXYZ(i, tint.r, tint.g, tint.b);
  }
  const hills = new MeshLambertMaterial({ vertexColors: true, side: DoubleSide, map: groundMap(track) });
  hills.color.multiplyScalar(snow ? 1.32 : 1.12);
  addHills(root, geometry, width, rows, hills);
  const lake = new Mesh(new PlaneGeometry(width * spacing, rows * spacing),
    new MeshLambertMaterial({ color: night ? "#203063" : snow ? "#4fa4c3" : "#438795" }));
  lake.rotation.x = -Math.PI / 2;
  lake.position.set(x0 + width * spacing / 2, 0, z0 + rows * spacing / 2);
  root.add(lake);
}
