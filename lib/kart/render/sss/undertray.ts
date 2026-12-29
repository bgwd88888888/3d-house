import { shell, type Section } from "../coachwork";
import { black, graphite, mirror, sides, stroke, type Kit } from "./construction";

// Viewed from underneath during a roll. Leave the wheel wells open through
// full steering lock, and sweep the two tunnels up into the rear diffuser.
export function undertray({ body, spec, m }: Kit) {
  const carbon = m.carbon ?? m.rubber;
  shell(body, graphite, [[-1.931,0,0.173,0.916,0.063],[-1.53,0,0.12,1.504,0.088],
    [-1.11,0,0.117,1.319,0.072],[-0.634,0,0.114,1.41,0.083],[-0.377,0,0.109,2.19,0.081],
    [0.368,0,0.111,2.276,0.081],[0.688,0,0.123,1.437,0.09],[1.157,0,0.128,1.315,0.104],
    [1.576,0,0.139,1.876,0.089],[1.861,0,0.146,1.421,0.061]], carbon);
  body.round("#414757", [0,0.091,-0.067],[0.369,0.072,2.765],0.032,undefined,m.metal);
  body.box(black, [0,0.051,-0.054], [0.286,0.012,2.587], undefined, m.rubber);
  for (const s of sides) {
    const tunnel: Section[] = [[-1.566,0.452,0.099,0.259,0.041],[-1.219,0.467,0.084,0.361,0.045],
      [-0.493,0.439,0.067,0.36,0.055],[0.397,0.476,0.071,0.371,0.056],
      [1.106,0.452,0.078,0.261,0.049],[1.707,0.494,0.122,0.384,0.041]];
    shell(body, black, mirror(tunnel,s), m.rubber);
    for (const x of [0.297,0.608]) {
      stroke(body,m.metal,"#626779",s,0.017,[[x,0.078,-1.443],[x,0.043,-0.412],[x,0.046,0.531],[x,0.079,1.257]]);
    }
    for (let i=0;i<9;i++) {
      const z = -1.216+i*0.29;
      body.rod(spec.alloy,[s*0.155,0.064,z],[s*0.155,0.043,z],0.016,m.metal,6);
      if (i > 1 && i < 6) body.box("#474d5b",[s*0.868,0.066,z*0.57+0.078],
        [0.426,0.038,0.049],[0,0.369*s,0],m.metal);
    }
    for (let i=0;i<4;i++) {
      const x = 0.172 + i * 0.208;
      shell(body,graphite,mirror([[1.29,x*0.71,0.105,0.028,0.045],[1.598,x,0.102,0.035,0.124],
        [1.82,x*1.237,0.149,0.026,0.17],[1.929,x*1.281,0.203,0.016,0.119]],s),m.metal);
    }
  }
}
