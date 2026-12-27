import {
  BoxGeometry, BufferGeometry, Color, CylinderGeometry, DataTexture, Euler,
  Float32BufferAttribute, Quaternion, RepeatWrapping, SphereGeometry, Vector3,
  LinearFilter, LinearMipmapLinearFilter,
} from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";

export type Point = [number, number, number];
type Section = [height: number, width: number, depth: number, offsetZ?: number, shade?: number];
type Shape = (v: Vector3, angle: number, row: number) => number;
const up = new Vector3(0, 1, 0);
const origin: Point = [0, 0, 0];

// Model dimensions in metres. Rings follow the silhouette from bottom to top.
export class Sculpt {
  private pieces: BufferGeometry[] = [];

  private add(mesh: BufferGeometry, tint: number, at: Point, angle: Point | Quaternion, shades?: number[]) {
    if (angle instanceof Quaternion) mesh.applyQuaternion(angle);
    else if (angle !== origin) mesh.applyQuaternion(new Quaternion().setFromEuler(new Euler(...angle)));
    mesh.translate(...at);
    const { position, normal } = mesh.attributes;
    const uv = new Float32Array(position.count * 2);
    const colors = new Float32Array(position.count * 3);
    const paint = new Color(tint);
    for (let i = 0; i < position.count; i++) {
      const x = position.getX(i), y = position.getY(i), z = position.getZ(i);
      const value = (shades?.[i] ?? 1) * (0.9 + 0.1 * normal.getY(i)) *
        (0.98 + 0.04 * Math.sin(x * 209 + y * 153 + z * 317));
      colors[i * 3] = paint.r * value;
      colors[i * 3 + 1] = paint.g * value;
      colors[i * 3 + 2] = paint.b * value;
      uv[i * 2] = (x + z * 0.7) * 3.8;
      uv[i * 2 + 1] = (y - z * 0.6) * 3.8;
    }
    mesh.setAttribute("color", new Float32BufferAttribute(colors, 3));
    mesh.setAttribute("uv", new Float32BufferAttribute(uv, 2));
    this.pieces.push(mesh);
  }

  profile(tint: number, rows: Section[], sides = 12, shape?: Shape) {
    const points: number[] = [], shades: number[] = [], indices: number[] = [];
    const v = new Vector3();
    rows.forEach(([y, w, d, dz = 0, shade = 1], i) => {
      for (let j = 0; j < sides; j++) {
        const angle = Math.PI * 2 * j / sides;
        v.set(w * Math.sin(angle), y, dz + d * Math.cos(angle));
        shades.push(shade * (shape?.(v, angle, i) ?? 1));
        points.push(v.x, v.y, v.z);
        if (!i) continue;
        const a = i * sides + j, b = i * sides + (j + 1) % sides;
        indices.push(a - sides, b - sides, a, a, b - sides, b);
      }
    });
    const end = (rows.length - 1) * sides;
    for (let i = 1; i < sides - 1; i++) indices.push(0, i + 1, i, end, end + i, end + i + 1);
    const mesh = new BufferGeometry();
    mesh.setAttribute("position", new Float32BufferAttribute(points, 3));
    mesh.setIndex(indices);
    mesh.computeVertexNormals();
    this.add(mesh, tint, origin, origin, shades);
  }

  oval(tint: number, center: Point, radii: Point, angle: Point = origin, sides = 8) {
    this.add(new SphereGeometry(1, sides, Math.max(4, sides / 2)).scale(...radii), tint, center, angle);
  }

  box(tint: number, center: Point, size: Point, angle: Point = origin) {
    this.add(new BoxGeometry(...size), tint, center, angle);
  }

  link(tint: number, a: Point, b: Point, width: number, depth?: number) {
    const start = new Vector3(...a), end = new Vector3(...b);
    const axis = end.clone().sub(start);
    const mesh = depth === undefined
      ? new CylinderGeometry(width, width, axis.length(), 7, 1, true)
      : new BoxGeometry(width, axis.length(), depth);
    const rotation = new Quaternion().setFromUnitVectors(up, axis.normalize());
    this.add(mesh, tint, start.add(end).multiplyScalar(0.5).toArray(), rotation);
  }

  build() {
    const merged = mergeGeometries(this.pieces);
    for (const part of this.pieces) part.dispose();
    this.pieces.length = 0;
    return merged;
  }
}

// A repeating mix of thread-scale grain and broad dust stains, with no network dependency.
export function weave() {
  const size = 128, data = new Uint8Array(size * size * 4);
  let seed = 771;
  for (let i = 0; i < size * size; i++) {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    const x = i % size, y = Math.floor(i / size);
    const grain = (seed / 4294967296) * 50 + ((x + y) % 2) * 9;
    const stain = 28 * Math.sin(x * Math.PI / 32) * Math.cos(y * Math.PI / 16);
    const value = Math.min(255, 189 + grain + stain);
    data.set([value, value, value, 255], i * 4);
  }
  const map = new DataTexture(data, size, size);
  map.wrapS = map.wrapT = RepeatWrapping;
  map.magFilter = LinearFilter;
  map.minFilter = LinearMipmapLinearFilter;
  map.generateMipmaps = true;
  map.needsUpdate = true;
  return map;
}
