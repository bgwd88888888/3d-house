import { MathUtils, SphereGeometry, TorusGeometry } from "three";
import { Parts, type surfaces } from "./geometry";

export function pilot(body: Parts, m: ReturnType<typeof surfaces>, paint: string, trim: string) {
  const dark = "#141827";
  body.round(dark, [0, 0.76, 0.37], [0.8, 0.95, 0.29], 0.14, [0.16, 0, 0], m.rubber);
  body.sphere(paint, [0, 0.91, 0.036], [0.378, 0.45, 0.305]);
  body.add(new TorusGeometry(0.231, 0.037, 8, 32), dark, [0, 1.19, 0], undefined, [Math.PI / 2, 0, 0], m.rubber);
  body.add(new TorusGeometry(0.233, 0.022, 8, 32), dark, [0, 0.91, -0.515], undefined, [0.5, 0, 0], m.rubber);
  body.rod(dark, [0, 0.91, -0.515], [0, 0.53, -0.78], 0.043, m.metal);
  for (const s of [-1, 1]) {
    body.sphere(trim, [s * 0.297, 1.049, -0.04], [0.137, 0.137, 0.17]);
    body.rod(paint, [0.31 * s, 1.05, -0.04], [0.397 * s, 0.83, -0.22], 0.106);
    body.rod(dark, [0.397 * s, 0.83, -0.22], [0.24 * s, 0.93, -0.525], 0.086, m.rubber);
    body.sphere(trim, [0.236 * s, 0.935, -0.516], [0.093, 0.102, 0.099]);
    body.rod(dark, [s * 0.14, 0.55, 0.04], [s * 0.25, 0.714, -0.61], 0.136, m.rubber);
  }

  const helmet = new Parts(m.enamel);
  helmet.sphere(dark, [0, -0.105, -0.013], [0.416, 0.334, 0.432], undefined, m.rubber);
  helmet.sphere(paint, [0, 0.033, 0.018], [0.449, 0.425, 0.46]);
  // Two broad crown stripes follow the curvature of the helmet from visor to nape.
  for (const s of [-1, 1]) {
    helmet.add(new SphereGeometry(1, 12, 36, Math.PI / 2 + (s > 0 ? 0.052 : -0.235), 0.183),
      trim, [0, 0.033, 0.018], [0.454, 0.463, 0.429], [-Math.PI / 2, 0, 0]);
    helmet.rod(dark, [s * 0.401, 0.007, -0.058], [s * 0.456, 0.007, -0.058], 0.127, m.rubber, 24);
    helmet.rod("#bcc6d5", [s * 0.456, 0.007, -0.058], [s * 0.467, 0.007, -0.058], 0.084, m.metal, 20);
    helmet.rod(trim, [s * 0.467, 0.007, -0.058], [s * 0.47, 0.007, -0.058], 0.04, m.bright, 6);
    helmet.round(dark, [s * 0.25, 0.337, -0.057], [0.066, 0.066, 0.245], 0.03, [0.13, 0, -s * 0.6], m.rubber);
  }
  const shield = (start: number, arc: number) =>
    new SphereGeometry(1, 42, 14, Math.PI + 0.14, Math.PI - 0.28, MathUtils.degToRad(start), MathUtils.degToRad(arc));
  helmet.add(shield(61, 55), dark, [0, 0, -0.042], [0.464, 0.454, 0.48], undefined, m.rubber);
  helmet.add(shield(65, 45), "#33658d", [0, 0, -0.047], [0.468, 0.46, 0.485], undefined, m.glass);
  helmet.add(shield(65, 3), "#9aeaff", [0, 0, -0.049], [0.469, 0.461, 0.486], undefined, m.bright);
  helmet.round(paint, [0, -0.247, -0.302], [0.48, 0.158, 0.268], 0.074, [0.34, 0, 0]);
  helmet.round(dark, [0, -0.241, -0.437], [0.236, 0.064, 0.028], 0.012, [0.34, 0, 0], m.rubber);
  helmet.round(dark, [0, 0.018, 0.454], [0.325, 0.097, 0.053], 0.026);
  helmet.box("#ff3029", [0, 0.019, 0.483], [0.222, 0.027, 0.008], undefined, m.bright);
  const group = helmet.group();
  group.position.set(0, 1.531, -0.014);
  return group;
}
