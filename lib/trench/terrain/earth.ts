import { clamp } from "../battle/rules";

// The same continuous surface supports soldiers, impacts and the visible ground mesh.
export const holes = [
  [-2.65, 5.4, 1.18, 0.2], [3.3, 7.1, 1.6, 0.28], [-0.18, 9, 1.68, 0.24],
  [-6, 12.2, 2.2, 0.46], [6.5, 15.3, 2.5, 0.43], [-1.7, 18.8, 2.1, 0.32],
  [1.5, 25.2, 2, 0.24], [-11, 23, 3.5, 0.55], [14, 31, 3, 0.5],
  [8, 36.7, 3.4, 0.42], [-4.7, 33.2, 3.4, 0.36], [-22, 38, 4, 0.53],
  [-10, 46, 4, 0.5], [3, 50, 4.9, 0.42], [24, 52, 5, 0.55],
] as const;

const { sin, cos, abs } = Math;

function bowl(x: number, d: number) {
  let y = 0;
  for (const [cx, cd, radius, depth] of holes) {
    const dx = x - cx;
    const dz = d - cd;
    if (abs(dx) > radius * 1.5 || abs(dz) > radius * 1.5) continue;
    const r = Math.sqrt(dx * dx + dz * dz) / radius;
    const lip = 1 - Math.min(1, abs(r - 0.94) * 2.9);
    y += depth * (lip * lip * (0.45 + 0.2 * sin(7 * x + d)) - clamp(1 - r * r * 1.7));
  }
  return y;
}

export function groundY(x: number, z: number) {
  const d = -z;
  if (d <= 1.65) return -0.35 + clamp(-d - 1.16) * (2.3 + 0.13 * sin(x * 3));
  const outer = clamp((abs(x) - 2.8 - d * 0.49) * 0.13);
  const horizon = clamp((d - 54) / 24);
  const ridges = 1.25 + 0.55 * sin(0.39 * x + 0.24 * d) + 0.38 * cos(0.42 * d - 0.13 * x);
  const bumps = 0.033 * sin(2 * d - x) + 0.016 * cos(3.1 * x + d) + 0.013 * cos(8 * x + 5 * d);
  const y = 0.05 + bumps + bowl(x, d) + 0.008 * d +
    0.1 * sin(d * 0.55 + x * 0.16) * cos(x * 0.68) + outer * ridges + horizon * (1.3 + ridges);
  if (d < 2.75) return -0.35 + clamp((d - 1.65) * 4) * (y + 0.35 + 0.48 * (1 - (d - 1.65) / 1.1));
  return y;
}
