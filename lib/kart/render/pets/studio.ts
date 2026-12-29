import {
  Color, DoubleSide, Float32BufferAttribute, Group, MeshBasicMaterial, MeshStandardMaterial,
  SphereGeometry, TorusGeometry, Vector3,
} from "three";
import { Parts, type Paint, type XYZ } from "../geometry";
import { loft, refine } from "../sculpt";

export const sides = [-1, 1] as const;
export const gold = "#ffbd56", silk = "#fff5df", ink = "#211936";
const bead = new SphereGeometry(1, 14, 10);
const pearl = new SphereGeometry(1, 28, 20);
type Knot = [...XYZ, width: number, depth: number];

export class Clay extends Parts {
  orb(color: Paint, center: XYZ, radii: XYZ, angle?: XYZ) {
    if (this.lowDetail) return this.sphere(color, center, radii, angle);
    this.add(Math.max(...radii) > 0.22 ? pearl : bead, color, center, radii, angle);
  }

  ring(color: Paint, center: XYZ, radius: number, width: number, angle: XYZ = [0, 0, 0]) {
    this.add(new TorusGeometry(radius, width, this.lowDetail ? 4 : 7, this.lowDetail ? 14 : 28), color, center, undefined, angle);
  }

  // Sweep elliptic sections along the spine. The wide axis can be changed for a
  // flat fin, a raised ear, or an edge-on primary feather.
  plume(base: Paint, tip: Paint, path: Knot[], axis: XYZ = [1, 0, 0]) {
    const points = refine(path, this.lowDetail ? 1 : 3);
    const segments = this.lowDetail ? 6 : 12;
    const tint = new Color(base), end = new Color(tip), wide = new Vector3(...axis);
    const tangent = new Vector3(), normal = new Vector3(), p = new Vector3();
    const rings = points.map(([x, y, z, width, depth], i) => {
      tangent.fromArray(points[Math.min(i + 1, points.length - 1)])
        .sub(p.fromArray(points[Math.max(0, i - 1)])).normalize();
      normal.crossVectors(wide, tangent);
      if (normal.lengthSq() < 0.0001) normal.set(0, 0, 1).cross(tangent);
      normal.normalize();
      wide.crossVectors(tangent, normal).normalize();
      return Array.from({ length: segments }, (_, j) => {
        const theta = 2 * j * Math.PI / segments;
        return p.set(x, y, z).addScaledVector(wide, width * Math.cos(theta))
          .addScaledVector(normal, depth * Math.sin(theta)).toArray();
      });
    });
    const geometry = loft(rings);
    const rgb: number[] = [];
    const color = new Color();
    for (let i = 0; i < geometry.attributes.position.count; i++) {
      const ring = Math.floor(i / segments);
      const t = ring < points.length ? ring / (points.length - 1) : ring === points.length ? 0 : 1;
      rgb.push(...color.lerpColors(tint, end, t * t * (3 - 2 * t)).toArray());
    }
    this.add(geometry, new Float32BufferAttribute(rgb, 3));
  }
}

type Animate = (time: number, lift: number) => void;

export class Studio {
  readonly root = new Group();
  private glaze = new MeshStandardMaterial({ vertexColors: true, side: DoubleSide, roughness: 0.34, metalness: 0.1 });
  private spark = new MeshBasicMaterial({ vertexColors: true, side: DoubleSide });
  readonly coat: Clay;
  readonly light: Clay;
  readonly eyes: Clay;
  readonly motions: Animate[] = [];

  constructor(lowDetail = false) {
    this.coat = new Clay(this.glaze, lowDetail);
    this.light = new Clay(this.spark, lowDetail);
    this.eyes = new Clay(this.glaze, lowDetail);
  }

  joint(anchor: XYZ, draw: (clay: Clay) => void, parent = this.root) {
    const part = new Clay(this.glaze, this.coat.lowDetail);
    draw(part);
    const group = new Group();
    part.finish(group, false, false);
    group.position.set(...anchor);
    parent.add(group);
    return group;
  }

  gaze(x: number, y: number, z: number, size: number, iris: string, angle = 0.37) {
    for (const s of sides) {
      const rotation: XYZ = [0, -angle * s, s * 0.05];
      const eye = (color: Paint, dx: number, dy: number, dz: number, w: number, h: number, d: number) => {
        this.eyes.orb(color, [x * s + size * (dx + s * dz * Math.sin(angle)), dy * size, z - dz * size * Math.cos(angle)],
          [w * size, h * size, d * size], rotation);
      };
      eye(ink, 0, 0, 0, 0.88, 1.05, 0.49);
      eye(iris, 0, -0.07, 0.1, 0.82, 0.9, 0.48);
      eye("#110e25", 0, 0.12, 0.22, 0.7, 0.81, 0.48);
      eye("white", 0.23, 0.4, 0.67, 0.245, 0.25, 0.11);
      eye("#f7ffff", -0.21, -0.28, 0.64, 0.093, 0.093, 0.062);
    }
    const lids = new Group();
    this.eyes.finish(lids, false, false);
    lids.position.y = y;
    this.root.add(lids);
    this.motions.push(t => {
      const b = Math.max(0, 1 - Math.abs(t % 4.16 - 3.65) * 11);
      lids.scale.y = 1 - b * b * 0.94;
    });
  }

  pendant(y: number, z: number, gem: string) {
    this.coat.ring(gold, [0, y, z], 0.059, 0.014);
    this.coat.orb(gold, [0, y - 0.078, z], [0.018, 0.035, 0.015]);
    this.light.orb(gem, [0, y, z], [0.047, 0.054, 0.036]);
    this.light.orb("white", [0.013, y + 0.017, z - 0.032], [0.012, 0.016, 0.009]);
  }

  finish() {
    this.coat.finish(this.root, false, false);
    this.light.finish(this.root, false, false);
    return {
      root: this.root,
      animate: (time: number, lift: number) => {
        for (const motion of this.motions) motion(time, lift);
      },
    };
  }
}
