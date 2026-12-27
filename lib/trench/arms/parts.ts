import {
  BoxGeometry, BufferGeometry, Color, CylinderGeometry, Float32BufferAttribute,
  LatheGeometry, Mesh, SphereGeometry, TorusGeometry, Vector2,
  type Material,
} from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import { mergeGeometryParts } from "../../mergeGeometryParts";

const finishes = {
  steel: [0x47494a, 0.87],
  iron: [0x2f3336, 0.79],
  black: [0x181819, 0.34],
  nickel: [0x8d8e89, 0.96],
  bolt: [0x65686b, 0.91],
  brass: [0xad763a, 0.93],
  copper: [0xaa562f, 0.78],
  walnut: [0x683720, -1],
  stain: [0x482519, -1],
  sleeve: [0x3f474b, -2],
  cuff: [0x565e5c, -2],
  leather: [0x452a1a, 0.06],
  hide: [0x643f27, 0.06],
  stitch: [0xad926e, 0.02],
  glass: [0x194558, 2],
} as const;
type Finish = keyof typeof finishes;
type Axis = "x" | "y" | "z";

// In local millimetres the muzzle points down -Z. Each moving assembly
// becomes a single mesh irrespective of how many different finishes it has.
export class Parts {
  private pieces: BufferGeometry[] = [];

  private add(geometry: BufferGeometry, finish: Finish, edge = 0) {
    const [hex, metal] = finishes[finish];
    const color = new Color(hex);
    const normal = geometry.getAttribute("normal");
    const colors = new Float32Array(normal.count * 3);
    const props = new Float32Array(normal.count * 2);
    for (let i = 0; i < normal.count; i++) {
      color.toArray(colors, i * 3);
      props[i * 2] = metal;
      props[i * 2 + 1] = edge * Math.min(1, (1 - Math.max(
        Math.abs(normal.getX(i)), Math.abs(normal.getY(i)), Math.abs(normal.getZ(i))
      )) * 4);
    }
    geometry.setAttribute("albedo", new Float32BufferAttribute(colors, 3));
    geometry.setAttribute("finish", new Float32BufferAttribute(props, 2));
    this.pieces.push(geometry);
  }

  block(m: Finish, x: number, y: number, z: number, w: number, h: number, d: number, bevel = 0, tilt = 0) {
    const g = bevel ? new RoundedBoxGeometry(w, h, d, 1, bevel) : new BoxGeometry(w, h, d);
    this.add(g.rotateX(tilt).translate(x, y, z), m, bevel ? 1 : 0);
  }

  drum(m: Finish, x: number, y: number, z: number, r: number, length: number, axis: Axis = "z", steps = 24, end = r) {
    const g = new CylinderGeometry(end, r, length, steps);
    if (axis === "z") g.rotateX(-Math.PI / 2);
    if (axis === "x") g.rotateZ(-Math.PI / 2);
    this.add(g.translate(x, y, z), m);
  }

  turned(m: Finish, x: number, y: number, z: number, profile: [number, number][], steps = 32) {
    const g = new LatheGeometry(profile.map(([radius, depth]) => new Vector2(radius, depth)), steps);
    this.add(g.rotateX(-Math.PI / 2).translate(x, y, z), m);
  }

  stock(profile: [number, number, number, number][]) {
    const g = new LatheGeometry(profile.map(([z, width]) => new Vector2(width, -z)), 28);
    const position = g.getAttribute("position");
    for (let i = 0; i < position.count; i++) {
      const [, width, low, high] = profile[i % profile.length];
      position.setZ(i, (low + high + (high - low) * position.getZ(i) / width) / 2);
    }
    g.computeVertexNormals();
    this.add(g.rotateX(-Math.PI / 2), "walnut");
  }

  oval(m: Finish, x: number, y: number, z: number, w: number, h: number, d: number, roll = 0, tilt = 0) {
    const g = new SphereGeometry(1, 16, 10);
    this.add(g.scale(w / 2, h / 2, d / 2).rotateZ(roll).rotateX(tilt).translate(x, y, z), m);
  }

  ring(m: Finish, x: number, y: number, z: number, r: number, tube: number) {
    this.add(new TorusGeometry(r, tube, 6, 32).translate(x, y, z), m);
  }

  screw(x: number, y: number, z: number, radius: number, axis: Axis = "y") {
    this.drum("black", x, y, z, radius * 1.18, 1, axis, 14);
    this.drum("bolt", x, y, z, radius, 2.1, axis, 14);
    this.block("black", x, y, z, axis === "x" ? 2.3 : radius * 1.65, axis === "y" ? 2.3 : 0.8, axis === "x" ? radius * 1.65 : 0.8);
  }

  round(x: number, y: number) {
    this.drum("brass", x, y, 8, 6.7, 51, "z", 16, 5.6);
    this.drum("brass", x, y, 36, 6.9, 3, "z", 16);
    this.drum("copper", x, y, 38, 2.8, 1.2, "z", 10);
    this.drum("brass", x, y, -22, 5.7, 11, "z", 12, 3.9);
    this.drum("copper", x, y, -35, 4, 18, "z", 12, .6);
  }

  mesh(material: Material) {
    const geometry = mergeGeometryParts(this.pieces);
    if (!geometry) throw new Error("Missing assembly geometry");
    this.pieces = [];
    return new Mesh(geometry, material);
  }
}
