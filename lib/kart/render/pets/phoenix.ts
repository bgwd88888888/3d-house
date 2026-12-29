import { gold, sides, silk, type Studio } from "./studio";

export function sunBird(studio: Studio) {
  const { coat, motions } = studio;
  const vermilion = "#ed4234", ruby = "#9e1644", flame = "#ff8330";
  coat.orb(vermilion, [0, -0.057, 0.091], [0.225, 0.256, 0.36], [-0.16, 0, 0]);
  coat.orb("#ffe1a4", [0, -0.109, -0.042], [0.207, 0.205, 0.25]);
  coat.orb(flame, [0, 0.146, -0.173], [0.295, 0.288, 0.29]);
  coat.orb(silk, [0, 0.066, -0.312], [0.244, 0.183, 0.168]);
  coat.plume(flame, gold, [[0, 0.066, -0.427, 0.084, 0.064], [0, 0.059, -0.502, 0.072, 0.041],
    [0, -0.012, -0.577, 0.006, 0.006]]);
  studio.gaze(0.145, 0.128, -0.422, 0.073, "#4ef9f4");
  for (let i = -1; i <= 1; i++) {
    coat.plume(vermilion, gold, [[i * 0.047, 0.316, -0.333, 0.063, 0.04],
      [i * 0.108, 0.488 - Math.abs(i * 0.046), -0.17, 0.082, 0.053],
      [i * 0.173, 0.54 - Math.abs(i * 0.042), 0.033, 0.044, 0.042],
      [i * 0.203, 0.688 - Math.abs(i * 0.142), 0.179, 0.003, 0.004]]);
  }
  studio.pendant(-0.123, -0.296, "#08fff3");
  for (const s of sides) {
    coat.plume(ruby, vermilion, [[s * 0.047, 0.205, -0.431, 0.017, 0.014],
      [s * 0.161, 0.252, -0.391, 0.039, 0.037], [s * 0.343, 0.303, -0.224, 0.004, 0.007]], [0, 1, 0]);
    coat.plume(gold, flame, [[s * 0.2, 0.066, -0.312, 0.061, 0.045],
      [s * 0.296, 0.096, -0.191, 0.074, 0.071], [s * 0.38, 0.222, -0.06, 0.003, 0.004]], [0, 1, 0]);
    coat.orb(gold, [s * 0.104, -0.272, 0.167], [0.054, 0.043, 0.101]);
    const wing = studio.joint([s * 0.14, 0.004, 0.052], part => {
      for (let k = 0; k < 7; k++) {
        const tip = 0.572 - k * 0.117;
        const span = 0.878 - 0.074 * k;
        const z = 0.064 + k * 0.099;
        part.plume(k > 3 ? ruby : vermilion, k % 3 ? flame : gold, [[0, 0, 0, 0.071, 0.049],
          [s * (0.335 - 0.023 * k), 0.17 - k * 0.031, 0.027 * k, 0.088, 0.092],
          [s * span * 0.791, tip * 0.582, z * 0.67, 0.101, 0.058],
          [s * span, tip, z, 0.004, 0.003]], [0, 0.8, -0.45]);
      }
      for (let j = 0; j < 4; j++) {
        part.plume(flame, "#ffec9f", [[0, 0, -0.023, 0.06, 0.076], [s * 0.224, 0.195 - j * 0.042, 0.044 * j - 0.043, 0.071, 0.063],
          [s * (0.569 - j * 0.079), 0.356 - 0.097 * j, 0.112 * j - 0.05, 0.004, 0.003]], [0, 0.6, -0.75]);
      }
    });
    motions.push((t, lift) => {
      wing.rotation.set(-Math.sin(t * 7.4 + 0.85) * 0.2, -s * (0.13 + 0.42 * lift),
        s * (-0.134 + Math.sin(t * 7.4) * (0.69 - lift * 0.4)), "YZX");
    });
  }
  for (let i = -2; i <= 2; i++) {
    const plume = studio.joint([i * 0.032, -0.139, 0.3], part => {
      const len = 1.04 - Math.abs(i) * 0.11;
      part.plume(ruby, i % 2 ? flame : gold, [[0, 0, 0, 0.048, 0.056], [0, 0.092, 0.323, 0.075, 0.043],
        [0, 0.039, len * 0.68, 0.093, 0.057], [0, 0.133, len * 0.875, 0.071, 0.042],
        [0, 0.283, len, 0.005, 0.004]]);
      part.orb(vermilion, [0, 0.133, len * 0.782], [0.056, 0.02, 0.084], [-0.42, 0, 0]);
      part.orb("#49e5eb", [0, 0.159, len * 0.786], [0.033, 0.016, 0.05], [-0.42, 0, 0]);
    });
    motions.push((t, lift) => {
      plume.rotation.set(0.09 + Math.sin(4.1 * t + i * 0.71) * 0.16 - Math.abs(i) * 0.133, i * (0.255 - lift * 0.1), -i * 0.07);
    });
  }
}
