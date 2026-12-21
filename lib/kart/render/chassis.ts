import { TorusGeometry } from "three";
import { panel, shell, type Section } from "./coachwork";
import { type Parts, type surfaces } from "./geometry";

type Surfaces = ReturnType<typeof surfaces>;
const carbon = "#151927";
const alloy = "#667282";

function nose(body: Parts, m: Surfaces, paint: string, trim: string, model: number) {
  const tip = [-1.82, -1.94, -1.74][model];
  const width = [0.53, 0.37, 0.88][model];
  const base: Section[] = [
    [tip, 0, 0.345, width, 0.178], [-1.51, 0, 0.449, 0.81, 0.17], [-1.02, 0, 0.591, 0.72, 0.29],
    [-0.76, 0, 0.68, 0.87, 0.34], [-0.51, 0, 0.531, 0.984, 0.253],
  ];
  shell(body, paint, base);
  shell(body, carbon, [[tip - 0.034, 0, 0.206, width + 0.06, 0.072], [-1.62, 0, 0.193, 1.68, 0.136],
    [-1.38, 0, 0.208, 2.23, 0.126], [-1.27, 0, 0.22, 1.96, 0.1]], m.rubber);
  body.round(carbon, [0, 0.811, -0.76], [0.648, 0.121, 0.164], 0.052, [0.4, 0, 0], m.glass);
  for (const s of [-1, 1]) {
    const side = (sections: Section[]) => sections.map(([z, x, y, w, h]): Section => [z, s * x, y, w, h]);
    shell(body, paint, side([[tip + 0.075, width * 0.49, 0.295, 0.12, 0.135], [-1.602, 0.622, 0.344, 0.6, 0.234],
      [-1.43, 0.762, 0.412, 0.834, 0.28], [-1.28, 0.966, 0.444, 0.418, 0.135]]));
    shell(body, carbon, side([[-1.663, 0.534, 0.394, 0.32, 0.054], [-1.539, 0.806, 0.475, 0.478, 0.082],
      [-1.425, 1.008, 0.528, 0.247, 0.058]]));
    body.rod("#e2ffff", [s * 0.462, 0.41, -1.678], [s * 1.099, 0.536, -1.48], 0.027, m.bright);
    body.rod("#9ddcff", [s * 0.61, 0.389, -1.654], [s * 1.085, 0.492, -1.49], 0.011, m.bright);
    body.rod(trim, [s * 0.399, 0.22, -1.676], [s * 1.108, 0.247, -1.424], 0.018);
    panel(body, trim, [[s * 0.2, 0.463, tip + 0.033], [s * 0.323, 0.534, -1.517],
      [s * 0.268, 0.764, -0.978], [s * 0.213, 0.744, -1.008], [s * 0.211, 0.546, -1.51]]);
    body.rod(alloy, [s * 0.273, 0.491, -0.737], [s * 0.98, 0.391, -0.904], 0.051, m.metal);
    body.rod(carbon, [s * 0.256, 0.311, -1.217], [s * 0.929, 0.37, -0.87], 0.044);
    if (model !== 0) {
      shell(body, paint, side([[-1.285, 0.992, 0.61, 0.075, 0.078], [-0.96, 0.984, 0.823, 0.39, 0.071],
        [-0.756, 0.996, 0.85, 0.438, 0.083], [-0.418, 0.929, 0.64, 0.381, 0.115]]));
    }
  }
}

function rear(body: Parts, m: Surfaces, paint: string, trim: string, model: number, wing: number) {
  shell(body, paint, [[0.35, 0, 0.58, 1.66, 0.36], [0.904, 0, 0.704, 1.31, 0.532],
    [1.37, 0, 0.622, 1.512, 0.54], [1.544, 0, 0.513, 1.524, 0.457]]);
  body.round(carbon, [0, 0.545, 1.525], [1.458, 0.353, 0.148], 0.066);
  body.round(carbon, [0, 0.259, 1.44], [1.945, 0.16, 0.391], 0.058, [0.17, 0, 0], m.rubber);
  for (let i = -3; i <= 3; i++) body.box(alloy, [i * 0.258, 0.206, 1.48], [0.03, 0.168, 0.38], [0.21, 0, 0], m.metal);
  for (const s of [-1, 1]) {
    const jet = s * 0.39;
    body.rod(alloy, [jet, 0.507, 1.54], [jet, 0.507, 1.689], 0.196, m.metal, 28);
    body.rod(carbon, [jet, 0.507, 1.688], [jet, 0.507, 1.695], 0.158, m.rubber, 28);
    body.add(new TorusGeometry(0.119, 0.016, 6, 28), "#60e9ff", [jet, 0.507, 1.7], undefined, undefined, m.bright);
    body.rod("#49aafa", [jet, 0.507, 1.692], [jet, 0.507, 1.698], 0.061, m.bright);
    shell(body, paint, [[0.59, s * 0.759, 0.745, 0.471, 0.24], [0.932, s * 0.881, 0.893, 0.528, 0.157],
      [1.217, s * 0.91, 0.888, 0.544, 0.143], [1.46, s * 0.928, 0.776, 0.5, 0.233]]);
    body.round(carbon, [0.905 * s, 0.768, 1.46], [0.522, 0.181, 0.062], 0.03, [0, 0, s * 0.153]);
    for (let i = 0; i < 3; i++) {
      body.box("#ff3727", [(0.765 + i * 0.137) * s, 0.739 + i * 0.022, 1.499], [0.106, 0.077, 0.017], [0, 0, s * 0.343], m.bright);
    }
    body.box(carbon, [0.464 * s, wing - 0.221, 1.14], [0.074, 0.554, 0.117], [0.38, 0, 0.064 * s], m.metal);
    body.round(paint, [0.942 * s, wing - 0.042, 1.284], [0.074, 0.294, 0.559], 0.035, [0.161, 0, 0]);
    if (model === 1) body.box(trim, [s * 0.871, wing + 0.073, 1.17], [0.067, 0.39, 0.248], [0.6, 0, -0.33 * s]);
  }
  body.round(model === 2 ? paint : carbon, [0, wing, 1.27], [1.887, 0.121, 0.4], 0.044, [-0.049, 0, 0]);
  body.box(trim, [0, wing + 0.068, 1.431], [1.856, 0.028, 0.076]);
  if (model === 2) body.round(carbon, [0, wing - 0.19, 1.16], [1.861, 0.092, 0.26], 0.034);
}

export function chassis(body: Parts, m: Surfaces, paint: string, trim: string, model: number) {
  const wing = [1.245, 1.156, 1.327][model];
  body.round(carbon, [0, 0.24, 0], [1.437, 0.226, 2.976], 0.079, undefined, m.rubber);
  body.round(carbon, [0, 0.43, 0], [1.404, 0.322, 1.804], 0.158, undefined, m.rubber);
  for (const s of [-1, 1]) {
    body.rod(carbon, [s * 0.584, 0.474, -0.576], [s * 0.538, 0.88, 0.616], 0.109, m.rubber);
    body.round(paint, [s * 0.841, 0.439, 0.014], [0.53, 0.456, 0.938], 0.095);
    body.round(carbon, [s * 0.96, 0.232, 0.013], [0.376, 0.139, 1.037], 0.055);
    body.box(trim, [s * 1.145, 0.26, 0.027], [0.027, 0.036, 0.894]);
    shell(body, paint, [[-0.531, s * 0.722, 0.52, 0.296, 0.056], [-0.098, s * 0.734, 0.639, 0.503, 0.216],
      [0.417, s * 0.807, 0.753, 0.454, 0.28], [0.621, s * 0.812, 0.843, 0.377, 0.152]]);
    for (let i = 0; i < 4; i++) {
      body.box(carbon, [s * 0.78, 0.729 + i * 0.033, -0.197 + i * 0.115], [0.266, 0.039, 0.055], [0.12, 0, 0]);
    }
    body.rod(trim, [s * 0.504, 0.692, -0.373], [s * 0.599, 0.985, 0.57], 0.038);
  }
  nose(body, m, paint, trim, model);
  rear(body, m, paint, trim, model, wing);
  return wing;
}
