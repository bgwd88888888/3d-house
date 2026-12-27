import { insert } from "../finish";
import { deck } from "./deck";
import { panel, shell, type Section } from "../coachwork";
import { blade, black, graphite, mirror, pinstripe, sides, stroke, type Kit } from "./construction";

function cockpit({ body, m, spec, trim, paint }: Kit) {
  shell(body, graphite, [[-1.92,0,0.164,0.41,0.093],[-1.36,0,0.228,1.816,0.235],
    [-0.47,0,0.255,2.054,0.29],[0.68,0,0.235,1.79,0.274],[1.75,0,0.203,1.86,0.184]], m.rubber);
  shell(body, spec.dark, [[-1.37,0,0.423,1.619,0.21],[-0.51,0,0.588,1.516,0.34],
    [0.42,0,0.522,1.71,0.36],[1.406,0,0.594,2.105,0.604],[1.57,0,0.565,2.02,0.445]]);
  shell(body, "#203454", [[-1.063,0,0.735,0.628,0.051],[-0.777,0,0.839,0.877,0.117],
    [-0.634,0,0.901,1.006,0.17],[-0.56,0,0.861,1.133,0.179]], m.glass);
  for (const s of sides) {
    stroke(body, m.bright, spec.light, s, 0.011, [[0,0.964,-0.561],[0.345,0.963,-0.561],[0.518,0.913,-0.56]]);
    shell(body, paint, mirror([[-0.973,0.44,0.617,0.253,0.18],[-0.42,0.562,0.821,0.212,0.236],
      [0.103,0.557,0.761,0.223,0.295],[0.669,0.515,1.008,0.283,0.294],[1.437,0.421,0.862,0.271,0.324]],s));
    stroke(body, m.metal, spec.alloy, s, 0.038, [[0.526,0.876,-0.58],[0.614,0.82,-0.032],
      [0.568,1.12,0.687],[0.438,0.943,1.382]]);
    stroke(body, m.rubber, graphite, s, 0.042, [[0.515,0.756,-0.716],[0.683,0.934,-0.594]]);
    shell(body, trim, mirror([[-0.702,0.753,0.947,0.161,0.054],[-0.586,0.758,0.982,0.268,0.135],
      [-0.518,0.765,0.973,0.236,0.106]],s));
    body.box("#5498bb", [0.761*s,0.978,-0.514], [0.174,0.063,0.014], [0,0,0.156*s],m.glass);
  }
}

function sidepod({ body, spec, paint, trim, m }: Kit, s: number) {
  const x = s * 1.195;
  const sidewall = mirror([[-0.616,0.822,0.463,0.432,0.278],[-0.389,0.938,0.491,0.582,0.528],
    [-0.099,0.899,0.428,0.562,0.415],[0.358,0.824,0.628,0.573,0.65],[0.533,0.829,0.52,0.628,0.367]],s);
  shell(body, spec.dark, sidewall, m.enamel);
  shell(body, graphite, mirror([[-0.577,1.059,0.177,0.165,0.071],[-0.323,1.086,0.141,0.408,0.118],
    [0.426,1.118,0.211,0.434,0.232],[0.708,1.202,0.418,0.204,0.187]],s), m.rubber);
  panel(body, black, [[x,0.214,-0.46],[x,0.596,-0.347],[x,0.698,0.223],[x,0.437,0.51],[x,0.165,0.16]],m.rubber);
  shell(body, paint, mirror([[-0.52,1.043,0.33,0.269,0.044],[-0.085,1.076,0.287,0.271,0.117],
    [0.267,1.146,0.517,0.251,0.23],[0.612,1.087,0.969,0.185,0.225],[1.152,1.009,1.053,0.175,0.117]],s));
  stroke(body, m.bright, spec.light, s, 0.019, [[1.266,0.187,-0.392],[1.303,0.228,0.22],[1.268,0.445,0.523]]);
  if (m.grille) {
    shell(body,spec.dark,mirror([[-0.414,0.835,0.697,0.261,0.058],[-0.221,0.832,0.612,0.428,0.206],
      [0.092,0.826,0.658,0.504,0.276],[0.411,0.864,0.815,0.482,0.211]],s),m.carbon);
    const outer = 1.226*s;
    insert(body,m.grille,[[outer,0.317,-0.362],[outer,0.369,0.056],[outer,0.768,0.364],
      [outer,0.64,-0.129],[outer,0.511,-0.336]],0.122);
    stroke(body,m.metal,spec.alloy,s,0.012,[[1.24,0.348,-0.348],[1.24,0.383,0.033],[1.24,0.628,0.251]]);
  }
  for (let i = 0; i < 3; i++) {
    const z = i * 0.114 - 0.271;
    body.box(i ? trim : spec.light, [1.235*s,0.471+i*0.053,z], [0.029,0.203,0.027], [0.635,0,0],i ? m.metal : m.bright);
    if (!body.lowDetail) body.box(graphite, [s*0.842,0.72+i*0.032,-0.223+i*0.109],
      [0.326,0.027,0.054],[-0.307,0,0],m.rubber);
  }
  blade(body, trim, s, [[1.163,0.457,-0.452,0.061],[1.215,0.677,-0.085,0.099],
    [1.267,0.78,0.26,0.137],[1.29,0.97,0.644,0.009]],0.066);
}

function arches({ body, spec, paint, trim, m }: Kit, s: number) {
  const heavy = spec.id === "regent";
  const slim = spec.id === "glacier";
  for (const front of [true, false]) {
    const z = front ? -0.883 : 1.012;
    const w = heavy ? 0.713 : slim && front ? 0.412 : 0.584;
    const rows: Section[] = [[-0.663,0.866,0.469,0.8,0.121],[-0.471,0.949,0.694,0.956,0.17],
      [-0.226,0.969,0.878,1.047,0.167],[0.081,0.967,0.934,1.06,0.171],[0.295,0.95,0.88,0.941,0.144],
      [0.52,0.889,front ? 0.695 : 0.906,0.903,0.15],[0.653,0.914,front ? 0.459 : 0.821,0.62,0.078]];
    const arch = rows.map(([d,x,y,width,h]): Section => [z+d,x*s,y+(heavy ? 0.044 : 0),width*w,h]);
    shell(body, paint, arch);
    pinstripe(body, arch, s, trim, 0.203, heavy ? 0.116 : 0.055);
    if (!body.lowDetail) pinstripe(body, arch, s, spec.light, 0.077, 0.017, m.bright);
    shell(body, graphite, arch.map(([d,x,y,width]): Section => [d,x+s*(width/2-0.019),y-0.047,0.064,0.085]), m.rubber);
    if (!front) {
      for (let i = 0; i < 4; i++) {
        body.box(i === 3 ? spec.light : graphite, [s*0.915,1.041+(heavy ? 0.045 : 0),1.09+i*0.102],
          [w*0.57,0.047,0.051], [0.31,0,-s*0.114], i === 3 ? m.bright : m.rubber);
      }
    }
  }
}

function diffuser(kit: Kit) {
  const { body, spec, m, paint } = kit;
  shell(body, black, [[1.153,0,0.531,1.933,0.495],[1.49,0,0.517,2.307,0.79],[1.588,0,0.543,2.014,0.804]],m.rubber);
  shell(body, graphite, [[1.266,0,0.232,2.281,0.184],[1.677,0,0.161,2.126,0.129],
    [1.902,0,0.108,1.284,0.091]],m.carbon ?? m.metal);
  if (!body.lowDetail) deck(kit);
  else for (let i = -3; i <= 3; i++) {
    body.box(i % 2 ? spec.alloy : graphite,[i*0.292,0.153,1.698],[0.037,0.185,0.35],
      [0.143,0,-i*0.097],m.metal);
  }
  for (const s of sides) {
    shell(body, paint, mirror([[1.224,1.013,0.709,0.443,0.36],[1.499,1.066,0.577,0.349,0.532],
      [1.706,1.081,0.455,0.17,0.34],[1.864,0.982,0.214,0.066,0.077]],s));
    if (body.lowDetail) {
      const rise = spec.id === "regent" ? 0.058 : 0;
      shell(body,paint,mirror([[1.29,0.585,0.968+rise,1.027,0.099],
        [1.55,0.58,0.948+rise,1.15,0.116],[1.68,0.576,0.91+rise,1.073,0.081]],s));
      stroke(body,m.bright,spec.light,s,0.024,[[0.041,0.966+rise,1.701],[1.079,0.898+rise,1.695],[1.19,0.79+rise,1.602]]);
    }
    stroke(body, m.metal, spec.alloy, s, 0.04, [[0.817,0.197,1.774],[1.104,0.247,1.795],[1.203,0.594,1.608]]);
    stroke(body, m.metal, graphite, s, 0.081, [[0.471,0.774,1.425],[0.667,1.21,1.28]]);
  }
}

export function platform(kit: Kit) {
  cockpit(kit);
  for (const s of sides) {
    sidepod(kit, s);
    arches(kit, s);
  }
  diffuser(kit);
}
