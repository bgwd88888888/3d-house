/**
 * 太湖石假山：先用距离场拼出石身，再掏出孔洞与水蚀窝，最后用 surface nets 化为网格。
 * 「瘦皱漏透」都来自几何本身，侧看能透过孔洞见到后面的院墙。
 */
import * as THREE from "three";
import { Builder, type Part, type Point3, type Rgb } from "@/lib/courtyard/builder";
import { ROCKERY } from "@/lib/courtyard/layout";
import { fbm2, seeded, smoothstep } from "@/lib/cottage/random";

/** 椭球石瓣 [x, y, z, rx, ry, rz]，y 从地面起算。 */
type Lobe = readonly [number, number, number, number, number, number];
/** 贯通的孔道 [x, y, 沿 z 的倾斜, 半径, 竖向压缩]；压缩小于 1 时孔洞竖长。 */
type Tunnel = readonly [number, number, number, number, number];
type Stone = { x: number; z: number; yaw: number; seed: number; cell: number; lobes: readonly Lobe[]; tunnels: readonly Tunnel[] };

/** 主峰云头雨脚：上大下小、腰细而偏；配石高低错落，主次分明。 */
const STONES: readonly Stone[] = [
  {
    x: -0.1, z: -0.15, yaw: 0.95, seed: 3, cell: 0.033,
    lobes: [
      [0, 0.05, 0, 0.8, 0.46, 0.54], [0.56, 0.26, 0.1, 0.4, 0.4, 0.36], [-0.08, 0.66, 0.02, 0.58, 0.52, 0.42],
      [0.1, 1.12, 0, 0.46, 0.5, 0.35], [-0.52, 1.2, 0.08, 0.3, 0.42, 0.24], [0.46, 1.6, 0.06, 0.44, 0.5, 0.34],
      [-0.26, 1.78, -0.04, 0.5, 0.46, 0.36], [0.14, 2.14, 0, 0.66, 0.46, 0.4], [0.66, 2.46, 0.1, 0.36, 0.4, 0.28],
      [-0.5, 2.36, -0.02, 0.44, 0.34, 0.34], [0.02, 2.66, -0.02, 0.5, 0.36, 0.32], [0.26, 2.92, 0.02, 0.36, 0.24, 0.26],
    ],
    tunnels: [
      [0.04, 1.62, 0.3, 0.17, 0.6], [0.5, 2.04, -0.4, 0.1, 1.3], [-0.4, 2.12, 0.2, 0.13, 0.75], [0.28, 1.06, -0.2, 0.07, 1.2], [-0.16, 0.56, 0.35, 0.14, 0.7],
      [0.2, 2.56, 0.1, 0.09, 0.6], [-0.66, 2.5, -0.3, 0.07, 1.4], [0.7, 1.56, 0.3, 0.08, 0.6], [0.5, 0.36, -0.3, 0.1, 1.2], [-0.42, 1.36, 0.1, 0.075, 0.55],
    ],
  },
  {
    x: -1.2, z: -0.75, yaw: 0.5, seed: 17, cell: 0.036,
    lobes: [
      [0, 0.05, 0, 0.5, 0.42, 0.4], [0.06, 0.5, 0, 0.38, 0.44, 0.31], [-0.08, 0.98, 0, 0.36, 0.4, 0.28],
      [0.16, 1.34, 0.02, 0.4, 0.32, 0.27], [-0.02, 1.62, 0, 0.34, 0.24, 0.22],
    ],
    tunnels: [[0.07, 1.16, 0.2, 0.09, 0.6], [-0.02, 0.6, -0.3, 0.08, 1.2], [0.2, 1.5, 0.2, 0.05, 1]],
  },
  {
    x: 1.12, z: 0.55, yaw: 1.2, seed: 29, cell: 0.036,
    lobes: [
      [-0.35, 0.1, 0, 0.48, 0.42, 0.42], [0.32, 0.08, 0.05, 0.46, 0.36, 0.38], [-0.38, 0.5, 0, 0.34, 0.42, 0.32],
      [0.02, 0.58, 0, 0.42, 0.26, 0.32], [0.46, 0.4, 0.03, 0.3, 0.26, 0.28],
    ],
    tunnels: [[0.06, 0.28, 0.2, 0.13, 1.3], [-0.38, 0.6, -0.3, 0.07, 0.6]],
  },
  {
    x: -0.45, z: 1.25, yaw: 0.2, seed: 41, cell: 0.036,
    lobes: [[0, 0.08, 0, 0.52, 0.36, 0.4], [0.3, 0.22, 0, 0.34, 0.26, 0.3], [-0.26, 0.38, 0, 0.3, 0.3, 0.28]],
    tunnels: [[0.06, 0.36, 0.2, 0.07, 1.4]],
  },
  {
    x: 1.25, z: -0.9, yaw: 2, seed: 53, cell: 0.036,
    lobes: [[0, 0.05, 0, 0.44, 0.4, 0.36], [0.08, 0.42, 0, 0.34, 0.36, 0.28], [-0.08, 0.72, 0, 0.32, 0.24, 0.24]],
    tunnels: [[0.02, 0.48, 0.3, 0.08, 0.6]],
  },
];

const smin = (a: number, b: number, k: number) => {
  const h = Math.max(0, k - Math.abs(a - b)) / k;
  return Math.min(a, b) - h * h * k * 0.25;
};
const smax = (a: number, b: number, k: number) => -smin(-a, -b, k);

function lattice(x: number, y: number, z: number): number {
  let h = Math.imul(x, 374761393) ^ Math.imul(y, 668265263) ^ Math.imul(z, 1440662683);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}

/** 水蚀窝：抖动网格上的球坑，返回陷入球内的深度；一侧相邻两格即可覆盖。 */
function scallop(x: number, y: number, z: number, size: number, tall: number, seed: number): number {
  const px = x / size, py = y / (size * tall), pz = z / size;
  const ix = Math.floor(px - 0.5), iy = Math.floor(py - 0.5), iz = Math.floor(pz - 0.5);
  let deepest = -1;
  for (let i = ix; i <= ix + 1; i += 1) for (let j = iy; j <= iy + 1; j += 1) for (let k = iz; k <= iz + 1; k += 1) {
    const dx = px - i - 0.5 - (lattice(i, j, k + seed) - 0.5) * 0.5;
    const dy = py - j - 0.5 - (lattice(i + 57, j, k + seed) - 0.5) * 0.5;
    const dz = pz - k - 0.5 - (lattice(i, j + 91, k + seed) - 0.5) * 0.5;
    const depth = 0.5 + 0.16 * lattice(i, j, k + seed + 31) - Math.sqrt(dx * dx + dy * dy + dz * dz);
    if (depth > deepest) deepest = depth;
  }
  return deepest * size;
}

/** 石身大形的距离函数：石瓣相融、扭转，再减去孔道。每块石头要算十几万次，参数先摊平成数组。 */
function bodyOf({ lobes, tunnels, seed }: Stone): (x: number, y: number, z: number) => number {
  const l = Float64Array.from(lobes.flat()), t = Float64Array.from(tunnels.flat());
  return (x, y, z) => {
    const wx = x + 0.07 * Math.sin(y * 4.1 + z * 2.3 + seed) + 0.03 * Math.sin(y * 9.7 + seed * 2);
    const wy = y + 0.06 * Math.sin(x * 5.3 + z * 3.1 + seed);
    const wz = z + 0.06 * Math.sin(y * 5.2 + x * 3.4 + seed * 1.7);
    let d = 10;
    for (let i = 0; i < l.length; i += 6) {
      const rx = l[i + 3], ry = l[i + 4], rz = l[i + 5];
      const ex = (wx - l[i]) / rx, ey = (wy - l[i + 1]) / ry, ez = (wz - l[i + 2]) / rz;
      const k0 = Math.sqrt(ex * ex + ey * ey + ez * ez);
      const gx = ex / rx, gy = ey / ry, gz = ez / rz;
      d = smin(d, k0 < 0.05 ? -Math.min(rx, ry, rz) : (k0 * (k0 - 1)) / Math.sqrt(gx * gx + gy * gy + gz * gz), 0.1);
    }
    // 孔壁粗细不匀，两端略张开；离石身远的地方不必再算孔。
    if (d < 0.3) {
      const wobble = 1 + 0.28 * Math.sin(wx * 11 + wy * 7 + seed), flare = 0.12 * Math.abs(wz);
      for (let i = 0; i < t.length; i += 5) {
        const ox = wx - t[i] - t[i + 2] * wz, oy = (wy - t[i + 1] - t[i + 2] * 0.4 * wz) * t[i + 4];
        d = smax(d, t[i + 3] * wobble + flare - Math.sqrt(ox * ox + oy * oy), 0.05);
      }
    }
    // 顺着石身往下流的竖向褶皱。
    return d + 0.03 * (Math.abs(Math.sin((wx - wz) * 8.5 + 1.4 * Math.sin(wy * 2.6 + seed))) - 0.6);
  };
}

/** 在大形上刻两级水蚀窝，坑与坑之间留下锐脊，即所谓「皱」；越往里越刻不动，石心不会被掏空。 */
function carve(body: number, x: number, y: number, z: number, seed: number): number {
  const wide = scallop(x, y, z, 0.27, 1.5, seed);
  const d = smax(body, wide * 0.62 - Math.max(0, -body) * 0.8 - 0.012, 0.012);
  const small = scallop(x + 5, y, z, 0.125, 1.6, seed + 9);
  return smax(d, small * 0.6 - Math.max(0, -d) * 0.8 - 0.006, 0.008);
}

const BLOCK = 4;

type Field = { nx: number; ny: number; nz: number; cell: number; origin: [number, number, number]; fine: Float32Array; body: (x: number, y: number, z: number) => number };

/** 粗格先定大形，只有贴近表面的块才细算；粗格随后还用来估算遮蔽。 */
function sampleField(stone: Stone): Field {
  const { cell, lobes } = stone;
  const distance = bodyOf(stone);
  const pad = 0.16;
  const low = [0, 1, 2].map((a) => Math.min(...lobes.map((l) => l[a] - l[a + 3])) - pad);
  const high = [0, 1, 2].map((a) => Math.max(...lobes.map((l) => l[a] + l[a + 3])) + pad);
  low[1] = -0.06;
  const [bx, by, bz] = [0, 1, 2].map((a) => Math.ceil((high[a] - low[a]) / (cell * BLOCK)));
  const span = cell * BLOCK;
  const coarse = new Float32Array((bx + 1) * (by + 1) * (bz + 1));
  const at = (i: number, j: number, k: number) => i + (bx + 1) * (j + (by + 1) * k);
  for (let k = 0; k <= bz; k += 1) for (let j = 0; j <= by; j += 1) for (let i = 0; i <= bx; i += 1) {
    coarse[at(i, j, k)] = distance(low[0] + i * span, low[1] + j * span, low[2] + k * span);
  }
  const [nx, ny, nz] = [bx * BLOCK, by * BLOCK, bz * BLOCK];
  const fine = new Float32Array(nx * ny * nz);
  for (let k = 0; k < bz; k += 1) for (let j = 0; j < by; j += 1) for (let i = 0; i < bx; i += 1) {
    const corner = coarse[at(i, j, k)];
    let near = false;
    for (let c = 0; c < 8 && !near; c += 1) near = Math.abs(coarse[at(i + (c & 1), j + ((c >> 1) & 1), k + (c >> 2))]) < span * 0.87 + 0.1;
    for (let c = 0; c < BLOCK; c += 1) for (let b = 0; b < BLOCK; b += 1) for (let a = 0; a < BLOCK; a += 1) {
      const gx = i * BLOCK + a, gy = j * BLOCK + b, gz = k * BLOCK + c;
      const x = low[0] + gx * cell, y = low[1] + gy * cell, z = low[2] + gz * cell;
      fine[gx + nx * (gy + ny * gz)] = near ? carve(distance(x, y, z), x, y, z, stone.seed) : corner;
    }
  }
  soften(fine, nx, ny, nz);
  const body = (x: number, y: number, z: number) => {
    const fx = THREE.MathUtils.clamp((x - low[0]) / span, 0, bx - 0.001);
    const fy = THREE.MathUtils.clamp((y - low[1]) / span, 0, by - 0.001);
    const fz = THREE.MathUtils.clamp((z - low[2]) / span, 0, bz - 0.001);
    const i = Math.floor(fx), j = Math.floor(fy), k = Math.floor(fz);
    const u = fx - i, v = fy - j, w = fz - k;
    const row = (jj: number, kk: number) => coarse[at(i, jj, kk)] * (1 - u) + coarse[at(i + 1, jj, kk)] * u;
    return (row(j, k) * (1 - v) + row(j + 1, k) * v) * (1 - w) + (row(j, k + 1) * (1 - v) + row(j + 1, k + 1) * v) * w;
  };
  return { nx, ny, nz, cell, origin: [low[0], low[1], low[2]], fine, body };
}

/** 沿三轴各做一次 1-2-1 平滑，去掉比格子还薄的夹缝。 */
function soften(values: Float32Array, nx: number, ny: number, nz: number) {
  for (const [stride, count] of [[1, nx], [nx, ny], [nx * ny, nz]] as const) {
    for (let i = 0; i < values.length; i += 1) {
      const at = Math.floor(i / stride) % count;
      if (at === 0 || at === count - 1) continue;
      values[i] = values[i] * 0.5 + (values[i - stride] + values[i + stride]) * 0.25;
    }
  }
}

export type RawMesh = { position: number[]; index: number[] };

/** surface nets：每个跨面格子放一个顶点，跨面棱连成四边形；再剔除飞石与石心空腔。 */
function polygonise({ nx, ny, nz, cell, origin, fine }: Field): RawMesh {
  const position: number[] = [];
  const quads: number[] = [];
  const ids = new Int32Array(nx * ny * nz).fill(-1);
  const strides = [1, nx, nx * ny];
  for (let k = 0; k < nz - 1; k += 1) for (let j = 0; j < ny - 1; j += 1) for (let i = 0; i < nx - 1; i += 1) {
    const base = i + nx * (j + ny * k);
    let mask = 0;
    for (let c = 0; c < 8; c += 1) if (fine[base + (c & 1) + ((c >> 1) & 1) * nx + (c >> 2) * nx * ny] < 0) mask |= 1 << c;
    if (mask === 0 || mask === 255) continue;
    let count = 0, sx = 0, sy = 0, sz = 0;
    for (let c = 0; c < 8; c += 1) for (let axis = 0; axis < 3; axis += 1) {
      const bit = 1 << axis;
      if (c & bit || ((mask >> c) & 1) === ((mask >> (c | bit)) & 1)) continue;
      const from = base + (c & 1) + ((c >> 1) & 1) * nx + (c >> 2) * nx * ny;
      const t = fine[from] / (fine[from] - fine[from + strides[axis]]);
      sx += (c & 1) + (axis === 0 ? t : 0); sy += ((c >> 1) & 1) + (axis === 1 ? t : 0); sz += (c >> 2) + (axis === 2 ? t : 0);
      count += 1;
    }
    ids[base] = position.length / 3;
    position.push(origin[0] + (i + sx / count) * cell, origin[1] + (j + sy / count) * cell, origin[2] + (k + sz / count) * cell);
    const inside = fine[base] < 0;
    for (let axis = 0; axis < 3; axis += 1) {
      const p = [i, j, k];
      if (p[(axis + 1) % 3] === 0 || p[(axis + 2) % 3] === 0 || inside === (fine[base + strides[axis]] < 0)) continue;
      const u = strides[(axis + 1) % 3], v = strides[(axis + 2) % 3];
      const ring = [ids[base], ids[base - u], ids[base - u - v], ids[base - v]];
      if (!inside) ring.reverse();
      quads.push(ring[0], ring[1], ring[2], ring[3]);
    }
  }
  return keepLargest(position, quads);
}

function keepLargest(position: number[], quads: number[]): RawMesh {
  const parent = Int32Array.from({ length: position.length / 3 }, (_, i) => i);
  const find = (i: number) => {
    while (parent[i] !== i) { parent[i] = parent[parent[i]]; i = parent[i]; }
    return i;
  };
  for (let q = 0; q < quads.length; q += 4) for (let s = 1; s < 4; s += 1) parent[find(quads[q + s])] = find(quads[q]);
  const size = new Map<number, number>();
  let main = 0;
  for (let i = 0; i < parent.length; i += 1) {
    const root = find(i);
    const n = (size.get(root) ?? 0) + 1;
    size.set(root, n);
    if (n > (size.get(main) ?? 0)) main = root;
  }
  const remap = new Int32Array(parent.length).fill(-1);
  const kept: RawMesh = { position: [], index: [] };
  const take = (i: number) => {
    if (remap[i] < 0) {
      remap[i] = kept.position.length / 3;
      kept.position.push(position[i * 3], position[i * 3 + 1], position[i * 3 + 2]);
    }
    return remap[i];
  };
  for (let q = 0; q < quads.length; q += 4) {
    if (find(quads[q]) !== main) continue;
    const [a, b, c, d] = [take(quads[q]), take(quads[q + 1]), take(quads[q + 2]), take(quads[q + 3])];
    // 沿短对角线切分，薄脊处不会折出反面。
    if (gap(kept.position, a, c) <= gap(kept.position, b, d)) kept.index.push(a, b, c, a, c, d);
    else kept.index.push(b, c, d, b, d, a);
  }
  return relax(kept);
}

/** 顶点向邻点均值靠拢：磨掉格子留下的阶梯，水蚀石面应当圆润。 */
function relax({ position, index }: RawMesh): RawMesh {
  const sum = new Float32Array(position.length);
  const count = new Uint16Array(position.length / 3);
  for (let t = 0; t < index.length; t += 3) for (let s = 0; s < 3; s += 1) {
    const [i, j, k] = [index[t + s], index[t + ((s + 1) % 3)], index[t + ((s + 2) % 3)]];
    for (let a = 0; a < 3; a += 1) sum[i * 3 + a] += position[j * 3 + a] + position[k * 3 + a];
    count[i] += 2;
  }
  return { position: position.map((v, i) => v * 0.45 + (0.55 * sum[i]) / count[Math.floor(i / 3)]), index };
}

const gap = (p: number[], a: number, b: number) => Math.hypot(p[a * 3] - p[b * 3], p[a * 3 + 1] - p[b * 3 + 1], p[a * 3 + 2] - p[b * 3 + 2]);

/** 按面积加权的顶点法线（未归一）。 */
function meshNormals({ position, index }: RawMesh): Float32Array {
  const normal = new Float32Array(position.length);
  for (let t = 0; t < index.length; t += 3) {
    const [nx, ny, nz] = faceNormal(position, index, t);
    for (let s = 0; s < 3; s += 1) {
      const at = index[t + s] * 3;
      normal[at] += nx; normal[at + 1] += ny; normal[at + 2] += nz;
    }
  }
  return normal;
}

function faceNormal(position: number[], index: number[], t: number): Point3 {
  const [i, j, k] = [index[t] * 3, index[t + 1] * 3, index[t + 2] * 3];
  const ux = position[j] - position[i], uy = position[j + 1] - position[i + 1], uz = position[j + 2] - position[i + 2];
  const vx = position[k] - position[i], vy = position[k + 1] - position[i + 1], vz = position[k + 2] - position[i + 2];
  return [uy * vz - uz * vy, uz * vx - ux * vz, ux * vy - uy * vx];
}

/** 薄缝处个别三角形会翻折：先磨平它们的顶点，仍翻着的改绕序，免得露出针孔。 */
function mend(mesh: RawMesh): RawMesh {
  const folded = () => {
    const normal = meshNormals(mesh);
    const found: number[] = [];
    for (let t = 0; t < mesh.index.length; t += 3) {
      const n = faceNormal(mesh.position, mesh.index, t);
      let facing = 0;
      for (let s = 0; s < 3; s += 1) {
        const at = mesh.index[t + s] * 3, l = Math.sqrt(normal[at] ** 2 + normal[at + 1] ** 2 + normal[at + 2] ** 2) || 1;
        facing += (n[0] * normal[at] + n[1] * normal[at + 1] + n[2] * normal[at + 2]) / l;
      }
      if (facing <= 0) found.push(t);
    }
    return found;
  };
  const smooth = relax(mesh);
  for (const t of folded()) for (let s = 0; s < 9; s += 1) {
    const at = mesh.index[t + Math.floor(s / 3)] * 3 + (s % 3);
    mesh.position[at] = smooth.position[at];
  }
  for (let pass = 0; pass < 3; pass += 1) for (const t of folded()) {
    [mesh.index[t + 1], mesh.index[t + 2]] = [mesh.index[t + 2], mesh.index[t + 1]];
  }
  return mesh;
}

type Shade = (x: number, y: number, z: number, nx: number, ny: number, nz: number) => Rgb;

/** 平滑着色后写入累加器；岩石的 uv 固定为 [石质, 苔藓偏好]，由岩石材质解读。 */
export function pushMesh(b: Builder, part: Part, mesh: RawMesh, uv: readonly [number, number] | readonly (readonly [number, number])[], shade: Shade) {
  const { position, index } = mesh;
  const normal = meshNormals(mesh);
  let first = -1;
  for (let i = 0; i < position.length; i += 3) {
    const [x, y, z] = [position[i], position[i + 1], position[i + 2]];
    const l = Math.hypot(normal[i], normal[i + 1], normal[i + 2]) || 1;
    const [nx, ny, nz] = [normal[i] / l, normal[i + 1] / l, normal[i + 2] / l];
    const own = uv[i / 3];
    const [u, v] = typeof own === "object" ? own : (uv as readonly [number, number]);
    const id = b.vertex(part, x, y, z, nx, ny, nz, u, v, shade(x, y, z, nx, ny, nz));
    if (first < 0) first = id;
  }
  for (let t = 0; t < index.length; t += 3) b.triangle(part, first + index[t], first + index[t + 1], first + index[t + 2]);
}

const spheres = new Map<number, RawMesh>();

/** 细分二十面体；顶点共用，结果缓存。 */
function sphere(detail: number): RawMesh {
  const cached = spheres.get(detail);
  if (cached) return cached;
  const source = new THREE.IcosahedronGeometry(1, detail);
  const points = source.getAttribute("position");
  const mesh: RawMesh = { position: [], index: [] };
  const seen = new Map<string, number>();
  for (let i = 0; i < points.count; i += 1) {
    const p = [points.getX(i), points.getY(i), points.getZ(i)];
    const key = p.map((v) => Math.round(v * 1e4)).join();
    let id = seen.get(key);
    if (id === undefined) {
      id = mesh.position.length / 3;
      seen.set(key, id);
      mesh.position.push(...p);
    }
    mesh.index.push(id);
  }
  source.dispose();
  spheres.set(detail, mesh);
  return mesh;
}

/** 毛石：十余个随机劈面围成的凸体，棱角略磨圆；size 为半长、半高、半宽。 */
export function boulder(rand: () => number, size: readonly [number, number, number], detail: number, flatTop = false): RawMesh {
  const faces = Array.from({ length: 10 }, () => {
    const y = rand() * 2 - 1, a = rand() * Math.PI * 2, r = Math.sqrt(1 - y * y);
    return [r * Math.cos(a), y * 0.8, r * Math.sin(a), 0.56 + rand() * 0.42];
  });
  faces.push([(rand() - 0.5) * 0.16, 1, (rand() - 0.5) * 0.16, flatTop ? 0.62 : 0.8], [0, -1, 0, 0.8]);
  const { position, index } = sphere(detail);
  const phase = rand() * 20;
  const out: number[] = [];
  for (let i = 0; i < position.length; i += 3) {
    const [x, y, z] = [position[i], position[i + 1], position[i + 2]];
    let sum = 1;
    for (const [nx, ny, nz, d] of faces) {
      const dot = (x * nx + y * ny + z * nz) / d;
      if (dot > 0.3) sum += dot ** 26;
    }
    // 层理让侧面有横向的凹凸，顶面留一点起伏。
    const r = sum ** (-1 / 26) * (1 + 0.03 * Math.sin(y * 11 + phase + x * 2) + 0.07 * (fbm2(x * 2.4 + phase, z * 2.4 + y * 2.1, 3) - 0.5));
    out.push(x * r * size[0], y * r * size[1], z * r * size[2]);
  }
  return { position: out, index };
}

/** 就地旋转、平移一块石头。 */
export function placed({ position, index }: RawMesh, x: number, y: number, z: number, yaw: number, pitch = 0): RawMesh {
  const m = new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(pitch, yaw, 0, "YXZ")).setPosition(x, y, z);
  const p = new THREE.Vector3();
  const out: number[] = [];
  for (let i = 0; i < position.length; i += 3) {
    p.set(position[i], position[i + 1], position[i + 2]).applyMatrix4(m);
    out.push(p.x, p.y, p.z);
  }
  return { position: out, index };
}

/** 一丛书带草：细长叶片向四周弯垂；uv 按草叶约定 [摆幅, 4.x]。 */
export function sedge(b: Builder, rand: () => number, x: number, y: number, z: number, size: number) {
  const blades = Math.round(18 + size * 40);
  for (let i = 0; i < blades; i += 1) {
    const a = rand() * Math.PI * 2, reach = size * (0.35 + rand() * 0.75), tall = size * (0.6 + rand() * 0.5), wide = 0.0028 + rand() * 0.0022;
    const [c, s] = [Math.cos(a), Math.sin(a)];
    const root = [x + c * size * 0.12 * rand(), z + s * size * 0.12 * rand()];
    const tone = 0.6 + rand() * 0.7, dry = rand() < 0.08 ? 0.05 : 0;
    const ids: number[] = [];
    for (let k = 0; k <= 3; k += 1) {
      const t = k / 3, out = reach * t ** 1.5, up = tall * (1.55 * t - 0.95 * t * t), half = wide * (1 - t * 0.85);
      const color: Rgb = [(0.022 + 0.022 * t + dry) * tone, (0.05 + 0.034 * t + dry * 0.6) * tone, (0.014 + 0.008 * t) * tone];
      for (const e of [-1, 1]) ids.push(b.vertex("paint", root[0] + c * out - s * half * e, y + up, root[1] + s * out + c * half * e, -c * t * 0.7, 0.8, -s * t * 0.7, 0.05 * t, 4.8, color));
      if (k > 0) {
        const at = k * 2;
        b.triangle("paint", ids[at - 2], ids[at - 1], ids[at + 1]);
        b.triangle("paint", ids[at - 2], ids[at + 1], ids[at]);
      }
    }
  }
}

/** 后园土坡在假山一带的平均高度；石头按此半埋，坡面稍有出入也不会悬空。 */
const SOIL = 0.16;

/** 假山写入 "stone"，脚下散置的黄石写入 "cut"；两者用同一种岩石着色器、不同贴图；草写入 "paint"。 */
export function buildRockery(): Builder {
  const b = new Builder();
  b.place(ROCKERY.x, 0, ROCKERY.z, 0, () => {
    for (const stone of STONES) {
      const field = sampleField(stone);
      const mesh = mend(polygonise(field));
      b.place(stone.x, SOIL - 0.08, stone.z, stone.yaw, () => {
        pushMesh(b, "stone", mesh, [0, 0.5], (x, y, z, nx, ny, nz) => {
          let open = 1;
          for (const h of [0.1, 0.24, 0.5]) open -= Math.max(0, h - field.body(x + nx * h, y + ny * h, z + nz * h)) / h * 0.3;
          const hollow = smoothstep(0.01, 0.14, -field.body(x, y, z));
          const v = Math.max(0.12, open) * (1 - 0.45 * hollow);
          return [v, v, v];
        });
      });
    }
    // 三两块黄石半埋在土里，散在假山脚下。
    const rand = seeded(5);
    for (const [x, z, size] of [[-2.05, 0.55, 0.3], [-1.72, 1.02, 0.2], [-2.2, -0.1, 0.15], [0.35, 2.0, 0.27], [0.86, 1.86, 0.17], [2.1, -0.25, 0.26], [2.02, 0.32, 0.16], [0.2, -1.75, 0.28], [-0.3, -1.95, 0.18]] as const) {
      const rock = placed(boulder(rand, [size * 1.35, size * (0.85 + rand() * 0.4), size], size > 0.2 ? 5 : 4, rand() < 0.4), x, SOIL - size * 0.08, z, rand() * 6, (rand() - 0.5) * 0.4);
      const tone = 0.72 + rand() * 0.36;
      pushMesh(b, "cut", rock, [1, 0.45], (_x, y) => {
        const v = tone * (0.45 + 0.55 * smoothstep(SOIL - 0.02, SOIL + 0.16, y));
        return [v, v, v * 0.98];
      });
    }
    const bodies = STONES.map((stone) => ({ stone, distance: bodyOf(stone) }));
    const clear = (x: number, z: number) => bodies.every(({ stone, distance }) => {
      const [dx, dz] = [x - stone.x, z - stone.z], [c, s] = [Math.cos(stone.yaw), Math.sin(stone.yaw)];
      return distance(c * dx - s * dz, 0.12, s * dx + c * dz) > 0.05;
    });
    for (let i = 0; i < 58; i += 1) {
      const a = rand() * Math.PI * 2, r = 0.7 + 1.5 * Math.sqrt(rand());
      const [x, z] = [Math.cos(a) * r, Math.sin(a) * r];
      if (clear(x, z)) sedge(b, rand, x, SOIL - 0.06, z, 0.2 + rand() * 0.16);
    }
  });
  return b;
}
