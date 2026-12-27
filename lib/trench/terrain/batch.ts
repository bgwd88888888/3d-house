import {
  BufferGeometry, Color, Float32BufferAttribute, Material, Mesh, Scene, Vector3,
} from "three";

export const v = (x: number, y: number, z: number) => new Vector3(x, y, z);

export function sequence(seed: number) {
  return (min = 0, max = 1) => {
    seed = Math.imul(seed, 1664525) + 1013904223 >>> 0;
    return min + seed / 4294967296 * (max - min);
  };
}

// Build the static scenery directly in world space, one indexed mesh per surface.
export class Batch {
  private xyz: number[] = [];
  private uv: number[] = [];
  private rgb: number[] = [];
  private indices: number[] = [];
  private tint = new Color();

  vertex(p: Vector3, u: number, v: number, color: number, light = 1) {
    const { r, g, b } = this.tint.setHex(color);
    this.rgb.push(r * light, g * light, b * light);
    this.uv.push(u, v);
    return this.xyz.push(p.x, p.y, p.z) / 3 - 1;
  }

  tri(a: number, b: number, c: number) {
    this.indices.push(a, b, c);
  }

  face(a: number, b: number, c: number, d: number) {
    this.indices.push(a, b, d, b, c, d);
  }

  quad(a: Vector3, b: Vector3, c: Vector3, d: Vector3, color: number, light = 1) {
    const width = a.distanceTo(b) * 0.7;
    const height = a.distanceTo(d) * 0.7;
    const i = this.vertex(a, 0, 0, color, light);
    this.vertex(b, width, 0, color, light);
    this.vertex(c, width, height, color, light);
    this.vertex(d, 0, height, color, light);
    this.face(i, i + 1, i + 2, i + 3);
  }

  beam(a: Vector3, b: Vector3, height: number, depth: number, color: number, roll = 0) {
    const { up, side } = axes(a, b, roll);
    up.multiplyScalar(height * 0.5);
    side.multiplyScalar(depth * 0.5);
    const corners = (p: Vector3) => [
      p.clone().add(up).add(side), p.clone().sub(up).add(side),
      p.clone().sub(up).sub(side), p.clone().add(up).sub(side),
    ];
    const l = corners(a);
    const r = corners(b);
    for (let i = 0; i < 4; i++) {
      const j = (i + 1) % 4;
      this.quad(l[i], l[j], r[j], r[i], color, i === 1 ? 0.62 : 1);
    }
    this.quad(l[3], l[2], l[1], l[0], color, 0.78);
    this.quad(r[0], r[1], r[2], r[3], color, 0.78);
  }

  rod(a: Vector3, b: Vector3, r1: number, r2: number, color: number, n = 6, cap = false) {
    const { up, side } = axes(a, b);
    const h = a.distanceTo(b) / Math.max(0.5, r1 * 10);
    for (let i = 0; i <= n; i++) {
      const angle = i / n * Math.PI * 2;
      const normal = up.clone().multiplyScalar(Math.cos(angle)).addScaledVector(side, Math.sin(angle));
      const j = this.vertex(a.clone().addScaledVector(normal, r1), i / n, 0, color, 0.75);
      this.vertex(b.clone().addScaledVector(normal, r2), i / n, h, color);
      if (i) this.face(j - 2, j, j + 1, j - 1);
      if (cap && i > 1 && i < n) this.tri(j - i * 2 + 1, j - 1, j + 1);
    }
  }

  add(scene: Scene, name: string, material: Material, casts = true) {
    const geo = new BufferGeometry();
    geo.setAttribute("position", new Float32BufferAttribute(this.xyz, 3));
    geo.setAttribute("uv", new Float32BufferAttribute(this.uv, 2));
    geo.setAttribute("color", new Float32BufferAttribute(this.rgb, 3));
    geo.setIndex(this.indices);
    geo.computeVertexNormals();
    geo.computeBoundingSphere();
    const mesh = new Mesh(geo, material);
    mesh.name = name;
    mesh.castShadow = casts;
    mesh.receiveShadow = true;
    mesh.matrixAutoUpdate = false;
    scene.add(mesh);
    return mesh;
  }
}

function axes(a: Vector3, b: Vector3, roll = 0) {
  const axis = b.clone().sub(a).normalize();
  const reference = Math.abs(axis.y) > 0.99 ? v(1, 0, 0) : v(0, 1, 0);
  const side = axis.clone().cross(reference).normalize();
  if (roll) side.applyAxisAngle(axis, roll);
  return { side, up: side.clone().cross(axis) };
}
