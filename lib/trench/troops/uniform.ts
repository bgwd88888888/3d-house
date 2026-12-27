import { Sculpt, type Point } from "./sculpt";

const leather = 0x5d3722, buckle = 0x9d8857;
const fabric = (ally: boolean) => ally ? 0x657487 : 0xb9a066;
const shade = (ally: boolean) => ally ? 0x465262 : 0x897345;

function wrinkles(v: { x: number; y: number; z: number }, a: number, row: number) {
  const crease = Math.cos(a * 5 - row * 0.73);
  const fold = Math.sin(2 * a + row * 2.32);
  v.x *= 1 + 0.053 * crease;
  v.z *= 1 + 0.05 * fold;
  v.y += 0.009 * fold;
  return 0.96 + crease * 0.1 + fold * 0.1;
}

function kit(model: Sculpt, ally: boolean) {
  const webbing = ally ? 0x9e906a : 0x705230;
  const pack = ally ? 0x50544a : 0x766b46;
  model.box(pack, [0, 0.334, -0.18], [0.319, 0.295, 0.134]);
  model.box(0x544d35, [0, 0.398, -0.251], [0.323, 0.108, 0.018], [0.08, 0, 0]);
  model.link(shade(ally), [-0.187, 0.5, -0.194], [0.187, 0.5, -0.194], 0.067);
  model.link(webbing, [-0.145, 0.55, 0.063], [-0.054, 0.427, 0.166], 0.042, 0.017);
  model.link(webbing, [-0.054, 0.427, 0.166], [0.116, 0.126, 0.135], 0.042, 0.017);
  model.box(pack, [0, 0.237, -0.259], [0.178, 0.083, 0.034]);
  model.box(webbing, [0, 0.26, -0.277], [0.185, 0.023, 0.01]);
  for (const s of [-1, 1]) {
    const x = 0.122 * s;
    model.oval(shade(ally), [s * 0.186, 0.5, -0.194], [0.016, 0.066, 0.066]);
    model.link(leather, [x, 0.567, -0.23], [x, 0.567, -0.166], 0.028, 0.013);
    model.link(leather, [x, 0.529, -0.265], [x, 0.568, -0.228], 0.028, 0.013);
    model.link(leather, [x, 0.19, -0.264], [x, 0.532, -0.264], 0.026, 0.013);
    model.box(buckle, [x, 0.328, -0.275], [0.031, 0.025, 0.009]);
    model.box(leather, [x, 0.328, -0.281], [0.023, 0.016, 0.004]);
    model.box(pack, [s * 0.168, 0.299, -0.18], [0.046, 0.166, 0.101]);
    model.box(webbing, [s * 0.186, 0.356, -0.18], [0.022, 0.033, 0.109]);
    const path: Point[] = [
      [x, 0.506, -0.123], [x, 0.565, -0.027], [x, 0.55, 0.057],
      [x * 1.15, 0.431, 0.112], [x * 1.21, 0.28, 0.105], [x * 1.2, 0.135, 0.084],
    ];
    for (let i = 1; i < path.length; i++) model.link(webbing, path[i-1], path[i], 0.035, 0.017);
    model.box(buckle, [x * 1.13, 0.45, 0.108], [0.04, 0.023, 0.014], [-0.42, 0, 0]);
    for (let i = 0; i < 3; i++) {
      const yaw = (0.43 + i * 0.32) * s;
      const pouchX = Math.sin(yaw) * 0.196, pouchZ = Math.cos(yaw) * 0.14;
      model.box(leather, [pouchX, 0.113, pouchZ], [0.055, 0.097, 0.061], [0, yaw, 0]);
      model.box(0x744a30, [pouchX, 0.143, pouchZ], [0.058, 0.038, 0.072], [0, yaw, 0]);
      model.box(buckle, [pouchX + Math.sin(yaw) * 0.037, 0.131, pouchZ + Math.cos(yaw) * 0.037],
        [0.009, 0.009, 0.004], [0, yaw, 0]);
    }
  }
  model.oval(pack, [-0.198, 0.031, -0.078], [0.054, 0.098, 0.069], [0, 0, -0.13]);
  model.box(webbing, [-0.248, 0.031, -0.078], [0.012, 0.155, 0.021], [0, 0, -0.13]);
  model.box(pack, [0.19, 0.001, -0.092], [0.093, 0.183, 0.143], [0.14, -0.21, 0.05]);
  model.box(webbing, [0.222, 0.052, -0.097], [0.043, 0.069, 0.145], [0.14, -0.21, 0.05]);
}

export function torso(ally: boolean) {
  const model = new Sculpt(), cloth = fabric(ally), seam = shade(ally);
  model.profile(cloth, [
    [-0.119, 0.211, 0.134, 0, 0.63], [-0.101, 0.214, 0.136], [-0.033, 0.19, 0.137],
    [0.051, 0.182, 0.126, 0, 0.68], [0.12, 0.161, 0.104], [0.156, 0.174, 0.118, 0, 0.56],
    [0.177, 0.192, 0.13], [0.21, 0.178, 0.122, 0, 0.75], [0.274, 0.179, 0.124],
    [0.335, 0.203, 0.139], [0.407, 0.222, 0.137, 0.002],
    [0.471, 0.232, 0.115], [0.515, 0.22, 0.097], [0.561, 0.134, 0.081], [0.576, 0.083, 0.074],
  ], 18, wrinkles);
  model.profile(leather, [[0.083, 0.18, 0.126], [0.143, 0.18, 0.126]], 16);
  model.box(buckle, [0, 0.112, 0.128], [0.079, 0.058, 0.017]);
  model.box(0x61472b, [0, 0.112, 0.139], [0.057, 0.037, 0.006]);
  model.oval(0x865537, [-0.016, 0.608, 0.024], [0.061, 0.094, 0.064], [0.32, 0, 0.16], 12);
  model.profile(seam, [[0.538, 0.095, 0.086], [0.589, 0.083, 0.079]], 14);
  for (const s of [-1, 1]) {
    model.box(ally ? 0x435063 : 0x843526, [s * 0.045, 0.548, 0.076], [0.047, 0.03, 0.009], [0, 0.43*s, 0]);
    model.box(seam, [s * 0.077, 0.341, 0.13], [0.103, 0.118, 0.019], [0, 0.22*s, 0]);
    model.box(cloth, [s * 0.077, 0.383, 0.142], [0.107, 0.045, 0.022], [0, 0.22*s, 0]);
  }
  for (let i = 0; i < 4; i++) {
    model.oval(buckle, [0, 0.224 + i * 0.082, i === 3 ? 0.123 : 0.139], [0.008, 0.008, 0.004]);
  }
  kit(model, ally);
  return model.build();
}

export function sleeve(ally: boolean, upper: boolean) {
  const model = new Sculpt();
  if (upper) {
    model.profile(fabric(ally), [
      [-0.052, 0.035, 0.038], [-0.016, 0.069, 0.073], [0.028, 0.072, 0.077],
      [0.046, 0.065, 0.069, 0, 0.61], [0.084, 0.078, 0.073], [0.15, 0.073, 0.072],
      [0.24, 0.082, 0.084], [0.304, 0.084, 0.087], [0.344, 0.069, 0.063], [0.365, 0.028, 0.036],
    ], 10, wrinkles);
  } else {
    model.profile(fabric(ally), [
      [0, 0.048, 0.045], [0.05, 0.049, 0.046], [0.058, 0.046, 0.044, 0, 0.59],
      [0.078, 0.068, 0.059], [0.122, 0.064, 0.058], [0.16, 0.057, 0.059, 0, 0.65],
      [0.193, 0.07, 0.071], [0.224, 0.061, 0.063, 0, 0.74],
      [0.245, 0.075, 0.073], [0.281, 0.067, 0.066], [0.305, 0.036, 0.04],
    ], 10, wrinkles);
    model.oval(0xa06745, [0, -0.007, 0], [0.036, 0.047, 0.035]);
  }
  return model.build();
}

export function thigh(ally: boolean) {
  const model = new Sculpt();
  model.profile(shade(ally), [
    [-0.053, 0.055, 0.05], [-0.01, 0.077, 0.076], [0.035, 0.089, 0.091],
    [0.061, 0.073, 0.078, 0, 0.63], [0.079, 0.092, 0.086], [0.12, 0.091, 0.083],
    [0.179, 0.095, 0.098], [0.224, 0.093, 0.105, 0, 0.86], [0.281, 0.1, 0.105],
    [0.37, 0.099, 0.103, 0, 0.58], [0.432, 0.075, 0.095],
  ], 11, wrinkles);
  return model.build();
}

export function shin(ally: boolean) {
  const model = new Sculpt();
  model.profile(shade(ally), [
    [0.24, 0.056, 0.068], [0.287, 0.078, 0.077], [0.31, 0.091, 0.091],
    [0.33, 0.072, 0.078, 0, 0.63], [0.354, 0.083, 0.083],
    [0.404, 0.08, 0.075], [0.443, 0.057, 0.049],
  ], 10, wrinkles);
  const wraps: Parameters<Sculpt["profile"]>[1] = [];
  for (let i = 0; i < 8; i++) {
    const r = 0.051 + i * 0.0026, y = 0.024 + i * 0.033;
    wraps.push([y, r, r + 0.008, 0, 0.62], [y + 0.009, r + 0.003, r + 0.01]);
  }
  model.profile(ally ? 0x555852 : 0x796e48, wraps, 9);
  return model.build();
}

export function boot() {
  const model = new Sculpt();
  model.profile(0x39291f, [
    [-0.099, 0.056, 0.133, 0.056, 0.58], [-0.077, 0.061, 0.139, 0.056, 0.5],
    [-0.069, 0.059, 0.136, 0.057], [-0.04, 0.054, 0.129, 0.056],
    [-0.022, 0.053, 0.087, 0.024], [0.003, 0.051, 0.065], [0.062, 0.052, 0.059],
  ], 12);
  for (let i = 0; i < 3; i++) model.box(0x201914, [0, -0.028 + i * 0.018, 0.102 - i * 0.019],
    [0.062, 0.006, 0.01], [0, 0, i * 0.06]);
  return model.build();
}
