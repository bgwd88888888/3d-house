/** 干垒石墙、院门、石板小径与院中木作陶器。坐标沿用 COTTAGE_YARD，寻路障碍无需改动。 */
import * as THREE from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import { HOUSE } from "@/lib/cottage/house";
import { fbm2, seeded } from "@/lib/cottage/random";
import { GROUND_LEVEL } from "@/lib/cottage/terrain";
import { COTTAGE_YARD } from "@/lib/cottageYard";
import { mergeGeometryParts } from "@/lib/mergeGeometryParts";

const WALL_HEIGHT = 0.84;
const PILLAR = 0.52;

type Run = { from: [number, number]; to: [number, number] };

function wallRuns(): Run[] {
  const { minX, maxX, minZ, maxZ, gateX, gateHalf } = COTTAGE_YARD;
  const edge = gateHalf + PILLAR * 0.5;
  // 院后留出车辙通行的缺口。
  return [
    { from: [minX, maxZ], to: [gateX - edge, maxZ] },
    { from: [gateX + edge, maxZ], to: [maxX, maxZ] },
    { from: [maxX, maxZ], to: [maxX, minZ] },
    { from: [maxX, minZ], to: [16.9, minZ] },
    { from: [13.5, minZ], to: [minX, minZ] },
    { from: [minX, minZ], to: [minX, maxZ] },
  ];
}

function wallRun({ from, to }: Run): THREE.BufferGeometry {
  const length = Math.hypot(to[0] - from[0], to[1] - from[1]);
  const dirX = (to[0] - from[0]) / length;
  const dirZ = (to[1] - from[1]) / length;
  const columns = Math.ceil(length / 0.14);
  // 自外侧墙脚翻过墙顶到内侧墙脚；墙身下宽上窄。
  const profile: [number, number][] = [
    [0.27, -0.25], [0.26, 0], [0.25, 0.14], [0.24, 0.28], [0.23, 0.42], [0.22, 0.56], [0.21, 0.7], [0.2, 0.84],
    [0, 0.86],
    [-0.2, 0.84], [-0.21, 0.7], [-0.22, 0.56], [-0.23, 0.42], [-0.24, 0.28], [-0.25, 0.14], [-0.26, 0], [-0.27, -0.25],
  ];
  const position: number[] = [];
  const uv: number[] = [];
  const index: number[] = [];
  let travelled = 0;
  for (let c = 0; c <= columns; c += 1) {
    const s = (c / columns) * length;
    const x = from[0] + dirX * s;
    const z = from[1] + dirZ * s;
    const sag = (fbm2(s * 0.35 + from[0], from[1], 2) - 0.5) * 0.12;
    travelled = 0;
    profile.forEach(([out, y], p) => {
      const bulge = (fbm2(s * 2.6 + p * 3.7, y * 5 + (out > 0 ? 0 : 40), 2) - 0.5) * 0.07;
      const o = out + Math.sign(out) * bulge;
      const h = y > 0 ? y * (1 + sag) : y;
      position.push(x - dirZ * o, GROUND_LEVEL + h, z + dirX * o);
      if (p) travelled += Math.hypot(out - profile[p - 1][0], y - profile[p - 1][1]);
      uv.push((s + from[0] + from[1]) / 2.5, travelled / 2.5);
      if (c && p) {
        const n = profile.length;
        const a = (c - 1) * n + p - 1;
        index.push(a, a + n, a + 1, a + 1, a + n, a + n + 1);
      }
    });
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute("position", new THREE.Float32BufferAttribute(position, 3));
  geometry.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  geometry.setIndex(index);
  geometry.computeVertexNormals();
  return geometry;
}

function block(w: number, h: number, d: number, x: number, y: number, z: number, radius = 0.012) {
  return new RoundedBoxGeometry(w, h, d, 2, Math.min(radius, w / 2.01, h / 2.01, d / 2.01)).translate(x, y, z);
}

/** 立砌的压顶石：厚薄不一、朝同一方向斜靠。 */
export function layCopeStones(): THREE.Matrix4[] {
  const rand = seeded(33);
  const matrices: THREE.Matrix4[] = [];
  const object = new THREE.Object3D();
  for (const { from, to } of wallRuns()) {
    const length = Math.hypot(to[0] - from[0], to[1] - from[1]);
    const yaw = Math.atan2(-(to[1] - from[1]), to[0] - from[0]);
    let s = 0.04;
    while (s < length - 0.05) {
      const thick = 0.07 + rand() * 0.1;
      const tall = 0.19 + rand() * 0.09;
      const t = (s + thick / 2) / length;
      const sag = (fbm2(t * length * 0.35 + from[0], from[1], 2) - 0.5) * 0.12;
      object.position.set(
        from[0] + (to[0] - from[0]) * t,
        GROUND_LEVEL + WALL_HEIGHT * (1 + sag) + tall * 0.42,
        from[1] + (to[1] - from[1]) * t,
      );
      object.rotation.set((rand() - 0.5) * 0.12, yaw + (rand() - 0.5) * 0.12, -0.2 + (rand() - 0.5) * 0.14, "YXZ");
      object.scale.set(thick, tall, 0.4 + rand() * 0.09);
      object.updateMatrix();
      matrices.push(object.matrix.clone());
      s += thick * 0.98 + 0.012;
    }
  }
  return matrices;
}

/** 单位石块，表面起伏由低频噪声推出。 */
export function makeRubbleGeometry(): THREE.BufferGeometry {
  const geometry = new THREE.BoxGeometry(1, 1, 1, 3, 4, 4);
  const position = geometry.getAttribute("position");
  const p = new THREE.Vector3();
  for (let i = 0; i < position.count; i += 1) {
    p.fromBufferAttribute(position, i);
    const round = 1 - 0.17 * Math.pow(Math.max(Math.abs(p.y), Math.abs(p.z)) * 2, 6) * Math.pow(Math.min(Math.abs(p.y), Math.abs(p.z)) * 2, 2);
    const bump = 0.93 + 0.14 * fbm2(p.x * 2.2 + 5 + p.z * 1.7, p.y * 2.4 + p.z * 1.1, 2);
    position.setXYZ(i, p.x * bump, p.y * round * bump, p.z * round * bump);
  }
  geometry.computeVertexNormals();
  return geometry;
}

type Point = [number, number];

function clip(polygon: Point[], nx: number, nz: number, d: number): Point[] {
  const out: Point[] = [];
  polygon.forEach((a, i) => {
    const b = polygon[(i + 1) % polygon.length];
    const da = a[0] * nx + a[1] * nz - d;
    const db = b[0] * nx + b[1] * nz - d;
    if (da <= 0) out.push(a);
    if (da * db < 0) {
      const t = da / (da - db);
      out.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]);
    }
  });
  return out;
}

/** 两轮切角把多边形磨成不规则的圆角石板。 */
function soften(polygon: Point[]): Point[] {
  let points = polygon;
  for (let round = 0; round < 2; round += 1) {
    points = points.flatMap((a, i): Point[] => {
      const b = points[(i + 1) % points.length];
      return [
        [a[0] * 0.8 + b[0] * 0.2, a[1] * 0.8 + b[1] * 0.2],
        [a[0] * 0.2 + b[0] * 0.8, a[1] * 0.2 + b[1] * 0.8],
      ];
    });
  }
  return points;
}

function slab(outline: Point[], top: number, tone: number, rand: () => number): THREE.BufferGeometry {
  const points = soften(outline);
  const cx = points.reduce((sum, p) => sum + p[0], 0) / points.length;
  const cz = points.reduce((sum, p) => sum + p[1], 0) / points.length;
  const tiltX = (rand() - 0.5) * 0.025;
  const tiltZ = (rand() - 0.5) * 0.025;
  const position: number[] = [];
  const color: number[] = [];
  const uv: number[] = [];
  const rings: [number, number][] = [[0, 0.004], [0.62, 0.003], [0.955, 0], [1, -0.013], [1.012, -0.09]];
  const put = (p: Point, scale: number, drop: number) => {
    const x = cx + (p[0] - cx) * scale;
    const z = cz + (p[1] - cz) * scale;
    position.push(x, top + drop + (x - cx) * tiltX + (z - cz) * tiltZ, z);
    uv.push(x / 1.3 + tone * 7, z / 1.3 + tone * 3);
    const c = 0.72 + tone * 0.5;
    color.push(c * (0.98 + tone * 0.06), c * 0.97, c * (0.95 - tone * 0.08));
  };
  for (let r = 1; r < rings.length; r += 1) {
    points.forEach((a, i) => {
      const b = points[(i + 1) % points.length];
      const [s0, d0] = rings[r - 1];
      const [s1, d1] = rings[r];
      put(a, s0, d0); put(b, s1, d1); put(a, s1, d1);
      if (r > 1) { put(a, s0, d0); put(b, s0, d0); put(b, s1, d1); }
    });
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute("position", new THREE.Float32BufferAttribute(position, 3));
  geometry.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  geometry.setAttribute("color", new THREE.Float32BufferAttribute(color, 3));
  geometry.computeVertexNormals();
  if (geometry.getAttribute("normal").getY(0) < 0) {
    const index = Array.from({ length: position.length / 3 }, (_, i) => i);
    for (let i = 0; i < index.length; i += 3) [index[i], index[i + 1]] = [index[i + 1], index[i]];
    geometry.setIndex(index);
    geometry.computeVertexNormals();
  }
  return geometry;
}

/** 石径：主路是相互咬合的冰裂纹石板，去池塘的岔路是间隔的汀步。 */
export function buildFlagstones(): THREE.BufferGeometry {
  const rand = seeded(246);
  const parts: THREE.BufferGeometry[] = [];
  const x0 = HOUSE.doorX;
  const sites: Point[] = [];
  const startZ = 6.42;
  const endZ = 15.75;
  for (let row = 0; row < 17; row += 1) {
    const z = startZ + (row + 0.5) * ((endZ - startZ) / 17);
    const count = row % 3 === 1 ? 3 : 2;
    for (let c = 0; c < count; c += 1) {
      sites.push([x0 + ((c + 0.5) / count - 0.5) * 1.4 + (rand() - 0.5) * 0.26, z + (rand() - 0.5) * 0.3]);
    }
  }
  sites.forEach((site, i) => {
    const wobble = () => (rand() - 0.5) * 0.16;
    let polygon: Point[] = [
      [x0 - 0.74 + wobble(), startZ], [x0 + 0.74 + wobble(), startZ], [x0 + 0.74 + wobble(), endZ], [x0 - 0.74 + wobble(), endZ],
    ];
    sites.forEach((other, j) => {
      if (i === j) return;
      const dx = other[0] - site[0];
      const dz = other[1] - site[1];
      const d = Math.hypot(dx, dz);
      if (d > 2.4) return;
      const nx = dx / d;
      const nz = dz / d;
      polygon = clip(polygon, nx, nz, ((other[0] + site[0]) * nx + (other[1] + site[1]) * nz) / 2 - 0.017 - rand() * 0.014);
    });
    if (polygon.length > 2) parts.push(slab(polygon, 0.012 + rand() * 0.012, rand(), rand));
  });
  for (let i = 0; i < 8; i += 1) {
    const t = i / 7;
    const cx = 3.75 + t * 4.7;
    const cz = 8.75 + t * 0.55 + (i % 2 ? 0.1 : -0.1);
    const sides = 7;
    const outline = Array.from({ length: sides }, (_, s): Point => {
      const angle = (s / sides) * Math.PI * 2 + rand() * 0.4;
      const r = 0.27 + rand() * 0.09;
      return [cx + Math.cos(angle) * r, cz + Math.sin(angle) * r * 1.15];
    });
    parts.push(slab(outline, 0.008 + rand() * 0.01, rand(), rand));
  }
  const merged = mergeGeometryParts(parts);
  if (!merged) throw new Error("石径合并失败");
  return merged;
}

function gateLeaf(side: number, open: number): THREE.BufferGeometry[] {
  const w = 1.24;
  const parts: THREE.BufferGeometry[] = [
    block(0.075, 1.16, 0.06, 0.04, 0.62, 0),
    block(0.065, 1.0, 0.055, w - 0.04, 0.56, 0),
    block(w, 0.085, 0.04, w / 2, 0.24, 0.004),
    block(w, 0.085, 0.04, w / 2, 0.84, 0.004),
  ];
  for (let i = 0; i < 9; i += 1) {
    const x = 0.14 + (i * (w - 0.28)) / 8;
    // 上缘走一条下垂弧线，每根板条顶部削圆。
    const top = 1.02 - Math.sin((i / 8) * Math.PI) * 0.1;
    parts.push(block(0.068, top - 0.1, 0.02, x, (top + 0.1) / 2, 0.03, 0.009));
    parts.push(new THREE.CylinderGeometry(0.034, 0.034, 0.02, 14).rotateX(Math.PI / 2).translate(x, top, 0.03));
  }
  const brace = block(Math.hypot(w - 0.12, 0.52), 0.07, 0.03, 0, 0, 0);
  brace.rotateZ(Math.atan2(0.52, w - 0.12)).translate(w / 2, 0.54, -0.022);
  parts.push(brace);
  const { gateX, gateHalf, maxZ } = COTTAGE_YARD;
  for (const part of parts) {
    if (side > 0) part.scale(-1, 1, 1);
    part.rotateY(side > 0 ? -open : open);
    part.translate(gateX + side * (gateHalf - 0.02), GROUND_LEVEL + 0.03, maxZ);
  }
  // 镜像后三角形绕序相反，翻回正面。
  if (side > 0) {
    return parts.map((part) => {
      const flat = part.index ? part.toNonIndexed() : part;
      for (const name of ["position", "normal", "uv"]) {
        const attribute = flat.getAttribute(name);
        const size = attribute.itemSize;
        const array = attribute.array as Float32Array;
        for (let i = 0; i < attribute.count; i += 3) {
          for (let k = 0; k < size; k += 1) {
            const a = (i + 1) * size + k;
            const b = (i + 2) * size + k;
            [array[a], array[b]] = [array[b], array[a]];
          }
        }
      }
      return flat;
    });
  }
  return parts;
}

/** 橡木长椅，靠在前墙花境外侧。 */
function bench(x: number, z: number, yaw: number): THREE.BufferGeometry[] {
  const parts: THREE.BufferGeometry[] = [];
  const w = 1.5;
  for (const s of [-1, 1]) {
    parts.push(
      block(0.06, 0.62, 0.06, s * (w / 2 - 0.05), 0.31, 0.24),
      block(0.06, 0.96, 0.06, s * (w / 2 - 0.05), 0.48, -0.22),
      block(0.065, 0.04, 0.56, s * (w / 2 - 0.05), 0.64, 0.02),
      block(0.045, 0.07, 0.46, s * (w / 2 - 0.05), 0.38, 0),
    );
  }
  for (let i = 0; i < 5; i += 1) parts.push(block(w - 0.02, 0.026, 0.082, 0, 0.43, 0.22 - i * 0.098, 0.008));
  parts.push(block(w - 0.06, 0.075, 0.034, 0, 0.92, -0.23), block(w - 0.06, 0.05, 0.034, 0, 0.55, -0.22), block(w - 0.1, 0.07, 0.03, 0, 0.36, 0.23));
  for (let i = 0; i < 13; i += 1) parts.push(block(0.045, 0.34, 0.016, -w / 2 + 0.14 + (i * (w - 0.28)) / 12, 0.73, -0.225, 0.006));
  for (const part of parts) part.rotateY(yaw).translate(x, GROUND_LEVEL, z);
  return parts;
}

export type Pot = { x: number; z: number; radius: number; height: number; base: number };
export const POTS: Pot[] = [
  { x: HOUSE.doorX - 0.72, z: HOUSE.halfZ + 1.62, radius: 0.19, height: 0.34, base: 0.11 },
  { x: HOUSE.doorX + 0.7, z: HOUSE.halfZ + 1.7, radius: 0.16, height: 0.28, base: 0.11 },
  { x: HOUSE.doorX + 1.32, z: HOUSE.halfZ + 2.18, radius: 0.24, height: 0.42, base: GROUND_LEVEL },
  { x: HOUSE.doorX - 1.38, z: HOUSE.halfZ + 2.1, radius: 0.21, height: 0.36, base: GROUND_LEVEL },
];

export type YardGeometry = {
  rubble: THREE.BufferGeometry;
  ashlar: THREE.BufferGeometry;
  oak: THREE.BufferGeometry;
  clay: THREE.BufferGeometry;
  soil: THREE.BufferGeometry;
};

export function buildYard(): YardGeometry {
  const rubble = wallRuns().map(wallRun);
  const ashlar: THREE.BufferGeometry[] = [];
  const oak: THREE.BufferGeometry[] = [];
  const clay: THREE.BufferGeometry[] = [];
  const soil: THREE.BufferGeometry[] = [];
  const { gateX, gateHalf, maxZ, minX, maxX, minZ } = COTTAGE_YARD;
  const pillar = (x: number, z: number, height: number) => {
    const body = new THREE.BoxGeometry(PILLAR, height + 0.2, PILLAR).translate(x, GROUND_LEVEL + height / 2 - 0.1, z);
    const uv = body.getAttribute("uv");
    for (let i = 0; i < uv.count; i += 1) uv.setXY(i, (uv.getX(i) * PILLAR + x) / 2.5, (uv.getY(i) * height) / 2.5 + 0.13);
    rubble.push(body);
    ashlar.push(
      block(PILLAR + 0.12, 0.09, PILLAR + 0.12, x, GROUND_LEVEL + height + 0.045, z, 0.02),
      new THREE.SphereGeometry(0.155, 24, 16).translate(x, GROUND_LEVEL + height + 0.27, z),
      new THREE.CylinderGeometry(0.07, 0.13, 0.07, 16).translate(x, GROUND_LEVEL + height + 0.12, z),
    );
  };
  for (const s of [-1, 1]) pillar(gateX + s * (gateHalf + PILLAR / 2), maxZ, 1.34);
  for (const [x, z] of [[minX, minZ], [minX, maxZ], [maxX, minZ], [maxX, maxZ], [13.5, minZ], [16.9, minZ]]) {
    const body = new THREE.BoxGeometry(0.6, 1.28, 0.6).translate(x, GROUND_LEVEL + 0.44, z);
    const uv = body.getAttribute("uv");
    for (let i = 0; i < uv.count; i += 1) uv.setXY(i, (uv.getX(i) * 0.6 + x) / 2.5, (uv.getY(i) * 1.28) / 2.5);
    rubble.push(body);
    ashlar.push(block(0.68, 0.1, 0.68, x, GROUND_LEVEL + 1.13, z, 0.025));
  }
  oak.push(...gateLeaf(-1, 1.22), ...gateLeaf(1, 0.16), ...bench(-9.3, 7.4, 1.9));
  for (const { x, z, radius, height, base } of POTS) {
    const profile = [[0.62, 0], [0.66, 0.03], [0.88, 0.74], [1.02, 0.76], [1.04, 0.97], [1, 1], [0.92, 1], [0.86, 0.8], [0.6, 0.78]]
      .map(([r, y]) => new THREE.Vector2(r * radius, y * height));
    clay.push(new THREE.LatheGeometry(profile, 28).translate(x, base, z));
    soil.push(new THREE.CircleGeometry(radius * 0.9, 20).rotateX(-Math.PI / 2).translate(x, base + height * 0.88, z));
  }
  const merge = (parts: THREE.BufferGeometry[]) => {
    const merged = mergeGeometryParts(parts);
    if (!merged) throw new Error("院落几何合并失败");
    return merged;
  };
  return { rubble: merge(rubble), ashlar: merge(ashlar), oak: merge(oak), clay: merge(clay), soil: merge(soil) };
}
