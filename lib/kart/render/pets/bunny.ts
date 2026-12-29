import { gold, ink, sides, type Studio } from "./studio";

export function moonRabbit(studio: Studio) {
  const { coat, motions, light } = studio;
  const snow = "#fff4fc", pink = "#ff90c1", lilac = "#bca9fd", iris = "#7951d3";
  coat.orb(snow, [0, -0.124, 0.108], [0.234, 0.249, 0.32]);
  coat.orb(lilac, [0, -0.143, -0.11], [0.27, 0.084, 0.234]);
  coat.orb(snow, [0, 0.14, -0.185], [0.313, 0.28, 0.287]);
  coat.orb(snow, [0, -0.072, 0.456], [0.114, 0.114, 0.117]);
  coat.orb("#9f3c70", [0, 0.067, -0.468], [0.028, 0.018, 0.024]);
  studio.gaze(0.137, 0.128, -0.438, 0.073, iris);
  studio.pendant(-0.19, -0.323, "#f66fa5");
  for (const s of sides) {
    coat.orb(snow, [s * 0.141, -0.255, -0.153], [0.083, 0.137, 0.091], [0.776, 0, -s * 0.276]);
    coat.orb(snow, [s * 0.145, -0.286, 0.257], [0.102, 0.091, 0.155], [0.365, 0, 0]);
    coat.orb(pink, [s * 0.147, -0.345, 0.327], [0.057, 0.048, 0.088], [0.365, 0, 0]);
    coat.orb(pink, [s * 0.201, 0.059, -0.397], [0.054, 0.026, 0.021], [0, -s * 0.711, 0]);
    coat.orb(ink, [s * 0.194, 0.176, -0.411], [0.037, 0.008, 0.009], [0, -s * 0.24, s * 0.54]);
    const ear = studio.joint([s * 0.114, 0.318, -0.112], part => {
      part.plume(snow, lilac, [[0, 0, 0, 0.069, 0.075], [s * 0.032, 0.24, 0.035, 0.113, 0.068],
        [s * 0.073, 0.402, 0.185, 0.083, 0.065], [s * 0.089, 0.412, 0.274, 0.009, 0.007]]);
      part.plume(pink, "#f7b4fc", [[0, 0.037, -0.069, 0.011, 0.009], [s * 0.032, 0.247, -0.028, 0.068, 0.024],
        [s * 0.073, 0.403, 0.101, 0.039, 0.018], [s * 0.088, 0.447, 0.195, 0.004, 0.004]]);
      part.ring(gold, [0, 0.098, 0], 0.092, 0.013, [1.679, 0, 0]);
    });
    motions.push((t, lift) => {
      ear.rotation.z = -s * (0.211 + Math.cos(3.81 * t + s) * 0.099);
      ear.rotation.x = 0.027 + lift * 0.719 + Math.sin(3.66 * t + s) * 0.119;
    });
    const wing = studio.joint([s * 0.136, -0.016, 0.149], part => {
      for (const k of sides) {
        const upper = k === 1;
        const w = upper ? 0.395 : 0.284;
        const x = (w - 0.035) * s, y = upper ? 0.24 : -0.121;
        const rotation: [number, number, number] = [0, -s * 0.324, k * s * (upper ? 0.643 : 0.496)];
        part.orb(iris, [x, y, 0.109], [w, w * 0.497, 0.046], rotation);
        part.orb(upper ? lilac : pink, [x, y, 0.109], [w * 0.83, w * 0.412, 0.052], rotation);
        part.orb(upper ? "#a4e7fd" : "#ffd7f6", [x, y, 0.109], [w * 0.598, w * 0.331, 0.059], rotation);
        part.orb("#fff8e6", [x * 1.31, y * 1.245, 0.145], [w * 0.237, w * 0.202, 0.067], rotation);
      }
      part.plume(pink, gold, [[s * 0.222, -0.116, 0.149, 0.042, 0.043],
        [s * 0.347, -0.209, 0.254, 0.039, 0.023], [s * 0.419, -0.398, 0.46, 0.008, 0.006]]);
    });
    motions.push((t, lift) => {
      wing.rotation.y = -s * (0.37 + Math.sin(8.84 * t) * 0.59 + lift * 0.264);
      wing.rotation.z = s * Math.sin(8.84 * t - 0.75) * 0.146;
    });
  }
  coat.ring(gold, [0, 0.339, -0.39], 0.061, 0.011);
  light.orb("#ffb8ec", [0, 0.339, -0.393], [0.036, 0.036, 0.031]);
}
