import { BufferGeometry, Float32BufferAttribute, type Material } from "three";
import type { Paint, Parts, XYZ } from "./geometry";

export type Profile = number | ((azimuth: number) => number);
const pitch = (profile: Profile, a: number) => typeof profile === "number" ? profile : profile(a);
const front = (a: number) => Math.max(0, Math.cos(a));

// The chin guard flares forward below the visor, then rolls under the jaw.
function surface(a: number, b: number, offset: number): XYZ {
  const y = Math.sin(b), ring = Math.cos(b);
  const chin = Math.pow(front(a), 5) * Math.max(0, -y) * (1 - y * y);
  return [
    Math.sin(a) * ring * (0.471 + offset),
    y * (0.47 + offset),
    0.018 - Math.cos(a) * ring * (0.51 + offset) - chin * 0.239,
  ];
}

export const windowAngle = 1.24;
export const brow = (a: number) => 0.522 - 0.207 * Math.sin(a) ** 2;
export const jaw = (a: number) => -0.591 + 0.342 * Math.sin(a) ** 2;

// Shell, edge seals, racing stripes and glass share a continuous set of profiles.
export function helmetPanels(parts: Parts) {
  return function panel(
    color: Paint, material: Material, left: number, right: number,
    bottom: Profile, top: Profile, offset = 0, rows = 4,
  ) {
    const cols = Math.max(2, Math.ceil((right - left) * (parts.lowDetail ? 4.5 : parts.compact ? 8 : 13)));
    const segments = Math.ceil(rows * (parts.lowDetail ? 0.43 : parts.compact ? 0.6 : 1));
    const position: number[] = [], uv: number[] = [], triangles: number[] = [];
    for (let i = 0; i <= cols; i++) {
      const u = i / cols, a = left + u * (right - left);
      const low = pitch(bottom, a), high = pitch(top, a);
      for (let j = 0; j <= segments; j++) {
        const v = j / segments;
        position.push(...surface(a, low + v * (high - low), offset));
        uv.push(u, v);
        if (!i || !j) continue;
        const k = i * (segments + 1) + j, l = k - segments - 1;
        triangles.push(l-1, l, k-1, k-1, l, k);
      }
    }
    const geometry = new BufferGeometry();
    geometry.setAttribute("position", new Float32BufferAttribute(position, 3));
    geometry.setAttribute("uv", new Float32BufferAttribute(uv, 2));
    geometry.setIndex(triangles);
    geometry.computeVertexNormals();
    parts.add(geometry, color, undefined, undefined, undefined, material);
  };
}

export type Panels = ReturnType<typeof helmetPanels>;
