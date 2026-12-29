import { gold, ink, sides, silk, type Studio } from "./studio";

export function pilotPanda(studio: Studio) {
  const { coat, light, motions } = studio;
  const fur = "#eb6735", dark = "#492339", mask = "#933233", lens = "#217eb0";
  coat.orb(dark, [0, -0.152, 0.107], [0.276, 0.253, 0.33]);
  coat.orb(fur, [0, -0.097, 0.142], [0.259, 0.243, 0.312]);
  coat.orb("#1897b8", [0, -0.12, -0.122], [0.311, 0.089, 0.26]);
  coat.orb(fur, [0, 0.136, -0.193], [0.374, 0.307, 0.309]);
  coat.orb(silk, [0, 0.035, -0.438], [0.157, 0.099, 0.096]);
  coat.orb(ink, [0, 0.063, -0.522], [0.057, 0.04, 0.033]);
  coat.rod(gold, [-0.07, 0.388, -0.371], [0.07, 0.388, -0.371], 0.023);
  studio.gaze(0.152, 0.122, -0.465, 0.064, "#ffa431");
  studio.pendant(-0.185, -0.36, "#ff923b");
  for (const s of sides) {
    coat.orb(silk, [s * 0.276, 0.361, -0.154], [0.123, 0.142, 0.069], [-0.36, -s * 0.23, -s * 0.52]);
    coat.orb(dark, [s * 0.281, 0.37, -0.18], [0.095, 0.116, 0.064], [-0.36, -s * 0.26, -s * 0.52]);
    coat.orb(silk, [s * 0.239, 0.066, -0.359], [0.116, 0.094, 0.08], [0, -s * 0.74, s * 0.62]);
    coat.orb(mask, [s * 0.17, 0.084, -0.428], [0.085, 0.121, 0.044], [-0.195, -s * 0.546, s * 0.524]);
    coat.orb(silk, [s * 0.147, 0.232, -0.448], [0.064, 0.036, 0.033], [0, -s * 0.414, s * 0.16]);
    coat.orb(dark, [s * 0.211, -0.269, -0.108], [0.077, 0.152, 0.086], [0.46, 0, s * 0.31]);
    coat.orb(dark, [s * 0.167, -0.246, 0.282], [0.093, 0.095, 0.169], [0.43, 0, 0]);
    const goggles: [number, number, number] = [s * 0.156, 0.378, -0.347];
    const tilt: [number, number, number] = [0.799, -s * 0.33, 0];
    coat.ring(ink, goggles, 0.118, 0.031, tilt);
    coat.ring(gold, [s * 0.164, 0.401, -0.363], 0.114, 0.016, tilt);
    coat.orb(lens, goggles, [0.113, 0.113, 0.065], tilt);
    light.orb("#acffff", [s * 0.172 + 0.03, 0.45, -0.352], [0.041, 0.013, 0.016], tilt);
    coat.rod(dark, [s * 0.333, 0.015, -0.012], [s * 0.526, 0.161, 0.161], 0.055);
    coat.rod(ink, [s * 0.513, 0.083, 0.057], [s * 0.513, 0.11, 0.341], 0.109, undefined, 18);
    coat.rod(gold, [s * 0.513, 0.081, 0.087], [s * 0.513, 0.103, 0.274], 0.121, undefined, 18);
    coat.ring("#879ec2", [s * 0.513, 0.11, 0.341], 0.101, 0.017);
    light.orb("#34ffff", [s * 0.513, 0.11, 0.373], [0.075, 0.075, 0.114]);
    coat.ring("#f47635", [s * 0.513, 0.083, 0.036], 0.194, 0.025);
    const turbine = studio.joint([s * 0.513, 0.083, 0.032], part => {
      part.orb(gold, [0, 0, -0.022], [0.05, 0.05, 0.054]);
      for (let i = 0; i < 4; i++) {
        const a = i * Math.PI / 2;
        part.orb(silk, [0.102 * Math.cos(a), 0.102 * Math.sin(a), 0], [0.089, 0.033, 0.014], [0.58, 0, a]);
      }
    });
    motions.push(t => { turbine.rotation.z = s * t * 15; });
  }
  const tail = studio.joint([0, -0.105, 0.367], part => {
    for (let j = 0; j < 7; j++) {
      const w = 0.151 - (j - 3) ** 2 * 0.004;
      part.orb(j % 2 ? mask : fur, [0, 0.048 * j, j * 0.093], [w, w, 0.128], [-0.44, 0, 0]);
    }
  });
  motions.push(t => { tail.rotation.y = Math.sin(t * 3.1) * 0.774; });
}
