/** 合院构件累加器：各类构件按材质写入同一组缓冲，最后一次性合成网格。 */
import * as THREE from "three";

export const PARTS = [
  "brick", "cut", "square", "strip", "stone", "tile", "farTile", "paint", "deco", "paper", "glass", "plaster", "metal",
] as const;
/** cut 为磨砖与砖雕构件；farTile 为远处街坊的平面瓦顶；deco 为梁枋彩画。 */
export type Part = (typeof PARTS)[number];

export type Rgb = readonly [number, number, number];
export type Point3 = readonly [number, number, number];
type Buffers = { position: number[]; normal: number[]; uv: number[]; color: number[]; index: number[] };

const WHITE: Rgb = [1, 1, 1];
/** 贴图平铺单元（米）；未列出的材质直接以米为单位。 */
const TILE: Partial<Record<Part, number>> = { brick: 1.92, square: 3.2, strip: 1.92, stone: 1.6, plaster: 1.8, cut: 1.6, paint: 0.9 };

/** 线性空间的彩绘用色。 */
export const PAINT = {
  red: [0.215, 0.03, 0.018],
  darkRed: [0.12, 0.018, 0.012],
  green: [0.03, 0.098, 0.062],
  blue: [0.022, 0.06, 0.15],
  black: [0.014, 0.012, 0.012],
  wood: [0.13, 0.072, 0.036],
  gold: [0.6, 0.38, 0.1],
  cream: [0.62, 0.57, 0.45],
} satisfies Record<string, Rgb>;

export class Builder {
  private readonly buffers = new Map<Part, Buffers>();
  private matrix = new THREE.Matrix4();

  /** 在子坐标系内执行；可嵌套。 */
  within(matrix: THREE.Matrix4, draw: () => void) {
    const { matrix: outer } = this;
    this.matrix = outer.clone().multiply(matrix);
    draw();
    this.matrix = outer;
  }

  /** 平移并绕竖轴旋转。 */
  place(x: number, y: number, z: number, yaw: number, draw: () => void) {
    this.within(new THREE.Matrix4().makeRotationY(yaw).setPosition(x, y, z), draw);
  }

  private at(part: Part): Buffers {
    let buffers = this.buffers.get(part);
    if (!buffers) {
      buffers = { position: [], normal: [], uv: [], color: [], index: [] };
      this.buffers.set(part, buffers);
    }
    return buffers;
  }

  /** 写入一个顶点并返回编号。 */
  vertex(part: Part, x: number, y: number, z: number, nx: number, ny: number, nz: number, u: number, v: number, color: Rgb = WHITE): number {
    const b = this.at(part);
    const e = this.matrix.elements;
    b.position.push(e[0] * x + e[4] * y + e[8] * z + e[12], e[1] * x + e[5] * y + e[9] * z + e[13], e[2] * x + e[6] * y + e[10] * z + e[14]);
    b.normal.push(e[0] * nx + e[4] * ny + e[8] * nz, e[1] * nx + e[5] * ny + e[9] * nz, e[2] * nx + e[6] * ny + e[10] * nz);
    b.uv.push(u, v);
    b.color.push(color[0], color[1], color[2]);
    return b.position.length / 3 - 1;
  }

  triangle(part: Part, a: number, b: number, c: number) {
    this.at(part).index.push(a, b, c);
  }

  /** 逆时针四边形；uv 缺省按边长（米）铺贴。 */
  quad(part: Part, a: Point3, b: Point3, c: Point3, d: Point3, color: Rgb = WHITE, uv?: readonly [number, number, number, number]) {
    const ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2];
    const vx = d[0] - a[0], vy = d[1] - a[1], vz = d[2] - a[2];
    let nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx;
    if (nx === 0 && ny === 0 && nz === 0) {
      const wx = c[0] - a[0], wy = c[1] - a[1], wz = c[2] - a[2];
      nx = uy * wz - uz * wy; ny = uz * wx - ux * wz; nz = ux * wy - uy * wx;
    }
    const n = Math.hypot(nx, ny, nz) || 1;
    nx /= n; ny /= n; nz /= n;
    const k = 1 / (TILE[part] ?? 1);
    const [u0, v0, u1, v1] = uv ?? [0, 0, Math.hypot(ux, uy, uz) * k, Math.hypot(vx, vy, vz) * k];
    const i = this.vertex(part, a[0], a[1], a[2], nx, ny, nz, u0, v0, color);
    this.vertex(part, b[0], b[1], b[2], nx, ny, nz, u1, v0, color);
    this.vertex(part, c[0], c[1], c[2], nx, ny, nz, u1, v1, color);
    this.vertex(part, d[0], d[1], d[2], nx, ny, nz, u0, v1, color);
    this.at(part).index.push(i, i + 1, i + 2, i, i + 2, i + 3);
  }

  /** 中心点与尺寸定义的方料；贴图按局部坐标对齐，相邻砖墙的灰缝连续。skip 可省去看不见的面。 */
  box(part: Part, w: number, h: number, d: number, x: number, y: number, z: number, color: Rgb = WHITE, skip = "") {
    const x0 = x - w / 2, x1 = x + w / 2, y0 = y - h / 2, y1 = y + h / 2, z0 = z - d / 2, z1 = z + d / 2;
    const k = 1 / (TILE[part] ?? 1);
    if (!skip.includes("f")) this.quad(part, [x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1], color, [x0 * k, y0 * k, x1 * k, y1 * k]);
    if (!skip.includes("b")) this.quad(part, [x1, y0, z0], [x0, y0, z0], [x0, y1, z0], [x1, y1, z0], color, [-x1 * k, y0 * k, -x0 * k, y1 * k]);
    if (!skip.includes("r")) this.quad(part, [x1, y0, z1], [x1, y0, z0], [x1, y1, z0], [x1, y1, z1], color, [-z1 * k, y0 * k, -z0 * k, y1 * k]);
    if (!skip.includes("l")) this.quad(part, [x0, y0, z0], [x0, y0, z1], [x0, y1, z1], [x0, y1, z0], color, [z0 * k, y0 * k, z1 * k, y1 * k]);
    if (!skip.includes("t")) this.quad(part, [x0, y1, z1], [x1, y1, z1], [x1, y1, z0], [x0, y1, z0], color, [x0 * k, -z1 * k, x1 * k, -z0 * k]);
    if (!skip.includes("u")) this.quad(part, [x0, y0, z0], [x1, y0, z0], [x1, y0, z1], [x0, y0, z1], color, [x0 * k, z0 * k, x1 * k, z1 * k]);
  }

  /** 两点之间的方料，用于椽子、斜撑。up 决定截面朝向。 */
  beam(part: Part, from: Point3, to: Point3, w: number, h: number, color: Rgb = WHITE, capColor: Rgb = color) {
    const dir = new THREE.Vector3(to[0] - from[0], to[1] - from[1], to[2] - from[2]);
    const length = dir.length();
    dir.normalize();
    const side = new THREE.Vector3().crossVectors(Math.abs(dir.y) > 0.98 ? AXIS_Z : AXIS_Y, dir).normalize();
    const up = new THREE.Vector3().crossVectors(dir, side);
    this.within(new THREE.Matrix4().makeBasis(side, up, dir).setPosition(from[0], from[1], from[2]), () => {
      this.box(part, w, h, length, 0, 0, length / 2, color, "fb");
      this.quad(part, [-w / 2, -h / 2, length], [w / 2, -h / 2, length], [w / 2, h / 2, length], [-w / 2, h / 2, length], capColor);
    });
  }

  /** 绕竖轴旋转体；profile 自下而上为 [半径, 高度]。 */
  lathe(part: Part, profile: readonly (readonly [number, number])[], x: number, y: number, z: number, sides = 16, color: Rgb = WHITE) {
    const k = 1 / (TILE[part] ?? 1);
    let travelled = 0;
    const index = this.at(part).index;
    for (let p = 1; p < profile.length; p += 1) {
      const [r0, y0] = profile[p - 1];
      const [r1, y1] = profile[p];
      const run = Math.hypot(r1 - r0, y1 - y0);
      if (run < 1e-6) continue;
      const nr = (y1 - y0) / run, ny = (r0 - r1) / run;
      let first = 0;
      for (let s = 0; s <= sides; s += 1) {
        const a = (s / sides) * Math.PI * 2;
        const c = Math.sin(a), q = Math.cos(a);
        const u = (s / sides) * Math.max(r0, r1) * 6.283 * k;
        const i = this.vertex(part, x + c * r0, y + y0, z + q * r0, c * nr, ny, q * nr, u, travelled * k, color);
        this.vertex(part, x + c * r1, y + y1, z + q * r1, c * nr, ny, q * nr, u, (travelled + run) * k, color);
        if (s === 0) first = i;
        else index.push(first + s * 2 - 2, first + s * 2, first + s * 2 + 1, first + s * 2 - 2, first + s * 2 + 1, first + s * 2 - 1);
      }
      travelled += run;
    }
  }

  /** 沿 x 轴的圆料（檩、脊筒）。 */
  roller(part: Part, radius: number, length: number, x: number, y: number, z: number, sides = 10, color: Rgb = WHITE, vRange?: readonly [number, number]) {
    const k = 1 / (TILE[part] ?? 1);
    const index = this.at(part).index;
    let first = 0;
    for (let s = 0; s <= sides; s += 1) {
      const a = (s / sides) * Math.PI * 2;
      const ny = Math.cos(a), nz = Math.sin(a);
      const v = vRange ? vRange[0] + (vRange[1] - vRange[0]) * (0.5 + 0.5 * ny) : (s / sides) * radius * 6.283 * k;
      const i = this.vertex(part, x - length / 2, y + ny * radius, z + nz * radius, 0, ny, nz, 0, v, color);
      this.vertex(part, x + length / 2, y + ny * radius, z + nz * radius, 0, ny, nz, vRange ? 1 : length * k, v, color);
      if (s === 0) first = i;
      else index.push(first + s * 2 - 2, first + s * 2, first + s * 2 + 1, first + s * 2 - 2, first + s * 2 + 1, first + s * 2 - 1);
    }
  }

  /** 把 zy 平面内的轮廓沿 x 拉伸成墙体；outline 为 [z, y]，逆时针（从 +x 看 z 朝左）。 */
  slab(part: Part, outline: readonly (readonly [number, number])[], x0: number, x1: number, color: Rgb = WHITE) {
    const k = 1 / (TILE[part] ?? 1);
    const contour = outline.map(([z, y]) => new THREE.Vector2(z, y));
    if (THREE.ShapeUtils.isClockWise(contour)) contour.reverse();
    const faces = THREE.ShapeUtils.triangulateShape(contour, []);
    for (const [x, sign] of [[x1, 1], [x0, -1]] as const) {
      const ids = contour.map((p) => this.vertex(part, x, p.y, p.x, sign, 0, 0, -sign * p.x * k, p.y * k, color));
      for (const [a, b, c] of faces) {
        if (sign > 0) this.triangle(part, ids[a], ids[c], ids[b]);
        else this.triangle(part, ids[a], ids[b], ids[c]);
      }
    }
    contour.forEach((p, i) => {
      const q = contour[(i + 1) % contour.length];
      const run = Math.hypot(q.x - p.x, q.y - p.y);
      const vertical = Math.abs(q.y - p.y) > Math.abs(q.x - p.x);
      const uv = vertical ? undefined : ([x0 * k, 0, x1 * k, run * k] as const);
      if (vertical) {
        // 立面砖缝须保持水平，按高度铺贴。
        const ids: number[] = [];
        const nz = (q.y - p.y) / run, ny = -(q.x - p.x) / run;
        for (const [x, r] of [[x0, p], [x1, p], [x1, q], [x0, q]] as const) ids.push(this.vertex(part, x, r.y, r.x, 0, ny, nz, x * k, r.y * k, color));
        if (nz > 0) { this.triangle(part, ids[0], ids[1], ids[2]); this.triangle(part, ids[0], ids[2], ids[3]); }
        else { this.triangle(part, ids[0], ids[1], ids[2]); this.triangle(part, ids[0], ids[2], ids[3]); }
      } else {
        this.quad(part, [x0, p.y, p.x], [x1, p.y, p.x], [x1, q.y, q.x], [x0, q.y, q.x], color, uv);
      }
    });
  }

  /** 并入现成几何；uvScale 省略时保留原 UV。 */
  geometry(part: Part, source: THREE.BufferGeometry, color: Rgb = WHITE, uvScale = 1) {
    const position = source.getAttribute("position");
    const normal = source.getAttribute("normal");
    const uv = source.getAttribute("uv");
    let first = -1;
    for (let i = 0; i < position.count; i += 1) {
      const id = this.vertex(part, position.getX(i), position.getY(i), position.getZ(i), normal.getX(i), normal.getY(i), normal.getZ(i),
        uv ? uv.getX(i) * uvScale : 0, uv ? uv.getY(i) * uvScale : 0, color);
      if (first < 0) first = id;
    }
    const target = this.at(part).index;
    if (source.index) for (let i = 0; i < source.index.count; i += 1) target.push(first + source.index.getX(i));
    else for (let i = 0; i < position.count; i += 1) target.push(first + i);
    source.dispose();
  }

  build(): { part: Part; geometry: THREE.BufferGeometry }[] {
    return [...this.buffers].map(([part, b]) => {
      const geometry = new THREE.BufferGeometry();
      geometry.setAttribute("position", new THREE.Float32BufferAttribute(b.position, 3));
      geometry.setAttribute("normal", new THREE.Float32BufferAttribute(b.normal, 3));
      geometry.setAttribute("uv", new THREE.Float32BufferAttribute(b.uv, 2));
      geometry.setAttribute("color", new THREE.Float32BufferAttribute(b.color, 3));
      geometry.setIndex(b.index);
      geometry.computeBoundingSphere();
      return { part, geometry };
    });
  }
}

const AXIS_Y = new THREE.Vector3(0, 1, 0);
const AXIS_Z = new THREE.Vector3(0, 0, 1);
