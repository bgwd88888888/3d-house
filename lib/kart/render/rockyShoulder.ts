import { Color, Float32BufferAttribute } from "three";
import type { Track, TrackPoint } from "../track";
import { randomSource, type XYZ } from "./geometry";
import { align } from "./road";
import { loft } from "./sculpt";

// Only the inner edge follows the bank. Sink the roots a little below
// the 3.49 m drop across the 10.62 m verge to avoid floating in turns.
export function shoulderSite(track: Track, p: TrackPoint, s: number, setback: number, radius: number) {
  const pose = align(p, s * (p.width + setback), -.48 - setback * (.33 + s * p.bank));
  if (track.nearBranch(pose.elements[12], pose.elements[14], radius)) return;
  return pose;
}

// Unequal facets share a tilted bedding plane. Bake the light, weathered
// crown and darker foot into the mesh so loose stones can use the lit batch.
export function stone(seed: number, base: string, top: string) {
  const random = randomSource(seed);
  const tilt = (random() - 0.5) * 0.54;
  const radius = Array.from({ length: 7 }, () => 0.73 + random() * 0.4);
  const shape = loft([[-1, 0.79], [0.08, 1], [0.67, 0.83], [0.94, 0.49]].map(([h, scale]) =>
    radius.map((r, i): XYZ => {
      const a = i * 2 * Math.PI / radius.length + 0.09 * h;
      const x = scale * r * Math.cos(a);
      const z = scale * r * Math.sin(a);
      return [x + tilt * h, h - tilt * x + 0.15 * (random() - 0.5), z];
    })));
  const positions = shape.getAttribute("position");
  const shadow = new Color(base), highlight = new Color(top);
  const colors = new Float32BufferAttribute(new Float32Array(positions.count * 3), 3);
  for (let i = 0; i < positions.count; i++) {
    const y = positions.getY(i);
    const c = shadow.clone().lerp(highlight, Math.min(1, Math.max(0, y * 0.68 + 0.29)));
    colors.setXYZ(i, c.r, c.g, c.b);
  }
  return { shape, colors };
}
