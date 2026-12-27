import { shell, type Section } from "../coachwork";
import { blade, graphite, mirror, sides, stroke, type Kit } from "./construction";

// Span, tip height and rake of the outboard fins. Keep the swept tips
// outside the steered tire and the rear blades clear of the nozzle bores.
const profiles = {
  phoenix: [1.43, 0.66, 0.17],
  glacier: [1.47, 0.54, 0.28],
  eclipse: [1.39, 0.51, 0.09],
  regent: [1.44, 0.74, 0.06],
  falcon: [1.35, 0.53, 0.19],
  zero: [1.42, 0.58, 0.27],
  thunder: [1.41, 0.69, 0.12],
};

function canard({ body, m, spec, paint }: Kit, s: number) {
  const [span, rise, rake] = profiles[spec.id];
  const z = "chassis" in spec ? -1.86 : -2.025;
  const lip: Section[] = [[z,0.68,0.164,0.06,0.021],[z+0.119,0.842,0.149,0.493,0.047],
    [-1.565,1.114,0.193,0.416,0.082],[-1.371,1.294,0.278,0.15,0.099],
    [-1.232,span-0.024,rise*0.64,0.019,0.021]];
  shell(body, graphite, mirror(lip,s), m.carbon ?? m.rubber);
  shell(body, paint, mirror([[z+0.105,1.057,0.184,0.042,0.023],[-1.632,1.21,0.25,0.172,0.084],
    [-1.442,1.314,0.351,0.139,0.151],[-1.318+rake*0.5,span-0.041,rise*0.86,0.076,0.087],
    [-1.294+rake,span,rise,0.012,0.01]],s));
  stroke(body, m.metal, spec.alloy, s, 0.016, [[0.719,0.163,z],[1.079,0.148,z+0.116],
    [1.307,0.205,-1.574],[1.375,0.308,-1.368]]);
  stroke(body, m.bright, spec.light, s, 0.012, [[1.219,0.234,-1.701],[1.357,0.343,-1.489],
    [span-0.012,rise*0.86,-1.315+rake*0.5],[span,rise,-1.294+rake]]);
}

function sill({ body, m, spec, trim }: Kit, s: number) {
  const [span, rise] = profiles[spec.id];
  shell(body, graphite, mirror([[-0.452,1.143,0.167,0.167,0.042],[-0.231,1.219,0.138,0.27,0.087],
    [0.273,1.262,0.148,0.279,0.106],[0.526,1.281,0.243,0.147,0.099]],s), m.carbon ?? m.rubber);
  for (let i = 0; i < 3; i++) {
    const z = i*0.153-0.142;
    const x = 1.354+i*0.022;
    shell(body, i === 2 ? trim : spec.dark, mirror([[z-0.082,x-0.052,0.166,0.136,0.043],
      [z+0.114,x,0.221+i*0.036,0.061,0.11],[z+0.261,span+0.019,rise*(0.47+i*0.158),0.012,0.024]],s));
  }
  stroke(body, m.bright, spec.light, s, 0.013, [[1.243,0.168,-0.419],[1.365,0.139,-0.177],
    [1.407,0.141,0.264],[1.356,0.229,0.513]]);
}

function rearFins({ body, m, spec, paint }: Kit, s: number) {
  const [span, rise, rake] = profiles[spec.id];
  const tip = span - 0.066;
  blade(body, graphite, s, [[0.022,0.134,1.914,0.081],[0.477,0.135,1.88,0.105],
    [0.937,0.184,1.796,0.153],[1.183,0.266,1.665,0.174],[1.217,0.563,1.473,0.047]],0.207,m.metal);
  blade(body, paint, s, [[0.793,0.136,1.921,0.041],[1.083,0.173,1.875,0.102],
    [1.242,0.295,1.745,0.145],[tip,rise,1.545+rake,0.014]],0.122);
  stroke(body, m.bright, spec.light, s, 0.017, [[0.2,0.139,2.026],[0.513,0.147,1.98],
    [0.925,0.189,1.908],[1.17,0.274,1.795],[1.211,0.385,1.647]]);
  stroke(body, m.metal, spec.alloy, s, 0.019, [[0.826,0.121,1.925],[1.114,0.148,1.892],
    [1.297,0.287,1.776],[tip,rise,1.546+rake]]);
}

export function aeroKit(kit: Kit) {
  const { body, m } = kit;
  for (const s of sides) {
    canard(kit,s);
    sill(kit,s);
    rearFins(kit,s);
  }
  body.box(graphite,[0,0.144,1.996],[0.327,0.117,0.081],undefined,m.glass);
  for (let i = -3; i <= 3; i++) for (const y of [0.121,0.158]) {
    body.box("#ff2645",[i*0.041,y,2.04],[0.031,0.027,0.01],undefined,m.bright);
  }
}
