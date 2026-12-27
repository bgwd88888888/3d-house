import { badge } from "./badge";
import { intake } from "./intake";
import { shell, type Section } from "../coachwork";
import { blade, black, graphite, mirror, pinstripe, sides, stroke, type Kit, type PrototypeKit } from "./construction";

function nose(kit: PrototypeKit) {
  const { body, spec, paint, trim, m } = kit;
  const split = spec.id === "glacier";
  const broad = spec.id === "regent";
  const point = split ? -1.871 : broad ? -2.009 : -2.237;
  const w = split ? 0.546 : broad ? 1.247 : spec.id === "eclipse" ? 0.652 : 0.212;
  const hood: Section[] = [[point,0,0.279,w,0.193],[-1.773,0,0.406,broad ? 1.43 : 0.845,0.314],
    [-1.423,0,0.523,broad ? 1.382 : 0.915,0.418],[-1.059,0,0.67,1.148,0.364],
    [-0.772,0,0.726,1.178,0.264],[-0.421,0,0.614,1.398,0.275]];
  shell(body, paint, hood);
  if (!body.lowDetail) badge(kit);
  const lip: Section[] = [[point-0.027,0,0.173,w+0.043,0.095],[-1.822,0,0.143,1.81,0.127],
    [-1.676,0,0.164,2.526,0.13],[-1.36,0,0.213,2.278,0.105]];
  shell(body, graphite, lip, m.rubber);
  for (const s of sides) {
    pinstripe(body, hood.slice(0,5), s, trim, 0.247, 0.091);
    const side = mirror([[-2.019,0.835,0.188,0.054,0.078],[-1.893,0.809,0.196,0.591,0.087],
      [-1.689,0.903,0.198,0.83,0.138],[-1.467,1.176,0.31,0.301,0.116]],s);
    shell(body, spec.dark, side);
    pinstripe(body, side, s, spec.light, 0.283, 0.034, m.bright);
    shell(body, black, mirror([[-1.913,0.617,0.31,0.276,0.155],[-1.764,0.811,0.361,0.76,0.238],
      [-1.525,0.807,0.398,0.755,0.302],[-1.263,0.889,0.484,0.52,0.367]],s),m.rubber);
    if (!body.lowDetail) intake(kit,s);
  }
}

function phoenix({ body, spec, paint, trim, m }: Kit, s: number) {
  shell(body, paint, mirror([[-2.147,0.597,0.309,0.061,0.089],[-1.895,0.764,0.494,0.47,0.16],
    [-1.564,0.821,0.652,0.66,0.188],[-1.302,0.923,0.863,0.5,0.149],[-0.877,0.899,1.012,0.091,0.083]],s));
  shell(body, spec.dark, mirror([[-2.079,0.611,0.313,0.086,0.081],[-1.864,0.809,0.467,0.546,0.119],
    [-1.483,1.073,0.609,0.31,0.174],[-1.315,1.146,0.768,0.162,0.062]],s),m.glass);
  if (body.lowDetail) stroke(body,m.bright,"#fff8bc",s,0.026,[[0.603,0.349,-2.136],[0.807,0.495,-1.959],[1.075,0.593,-1.833],[1.206,0.725,-1.58]]);
  if (body.lowDetail) stroke(body,m.bright,"#ff741a",s,0.019,[[0.771,0.404,-1.991],[1.045,0.503,-1.825],[1.132,0.59,-1.692]]);
  for (let i = 0; i < 3; i++) {
    const y = 0.225 + i * 0.119;
    blade(body, i === 1 ? trim : paint, s, [[0.927,y,-1.946,0.094],[1.095,y+0.083,-1.794,0.137],
      [1.278,y+0.198,-1.527,0.134],[1.332,y+0.302,-1.16,0.011]],0.109);
  }
  const crest = mirror([[-2.257,0.059,0.392,0.045,0.046],[-1.723,0.184,0.604,0.157,0.066],
    [-1.291,0.35,0.806,0.135,0.065],[-0.961,0.612,0.974,0.015,0.037]],s);
  shell(body,trim,crest);
  pinstripe(body,crest,s,spec.light,0.08,0.025,m.bright);
  if (body.lowDetail) for (let i=0;i<3;i++) body.box(graphite,[s*(0.119+i*0.049),0.761+i*0.043,-1.366+i*0.11],
    [0.167,0.04,0.077],[-0.336,-s*0.29,0],m.rubber);
  else for (let i=0;i<4;i++) {
    const z = -1.371+i*0.084, y = 0.784+i*0.027;
    body.box("#596176",[s*(0.085+i*0.017),y,z],[0.136+i*0.032,0.024,0.043],[-0.378,-s*0.294,0],m.metal);
  }
}

function glacier({ body, spec, paint, trim, m }: Kit, s: number) {
  const prong = mirror([[-2.356,0.546,0.199,0.071,0.063],[-2.045,0.559,0.325,0.221,0.177],
    [-1.684,0.593,0.529,0.409,0.319],[-1.327,0.709,0.745,0.391,0.267],[-0.726,0.851,1.057,0.062,0.038]],s);
  shell(body,paint,prong);
  pinstripe(body,prong,s,trim,-0.18,0.073);
  stroke(body, m.bright, spec.light, s, 0.017, [[0.514,0.244,-2.36],[0.453,0.42,-2],[0.411,0.631,-1.681],[0.528,0.826,-1.36]]);
  shell(body,spec.dark,mirror([[-2.031,0.692,0.351,0.096,0.083],[-1.91,0.875,0.488,0.538,0.184],
    [-1.573,1.086,0.63,0.382,0.115],[-1.156,1.161,0.887,0.083,0.053]],s),m.glass);
  if (body.lowDetail) for (let k = 0; k < 3; k++) {
    const x = 0.716 + k * 0.136;
    stroke(body,m.bright,k ? spec.light : "#ffffff",s,0.027,[[x,0.406+k*0.034,-2.002+k*0.044],
      [x+0.155,0.548+k*0.04,-1.897+k*0.046],[x+0.178,0.579+k*0.042,-1.821+k*0.061]]);
  }
  for (const k of [0,1]) {
    const y = 0.286 + k * 0.21;
    blade(body, k ? paint : trim, s, [[1.027,y,-1.853,0.064],[1.199,y+0.095,-1.71,0.211],
      [1.297,y+0.214,-1.419,0.107],[1.46,y+0.41,-1.019,0.006]],0.147);
  }
  shell(body, trim, mirror([[-1.861,0.062,0.401,0.108,0.068],[-1.362,0.097,0.762,0.184,0.064],
    [-1.046,0.174,0.844,0.069,0.083]],s));
}

function eclipse({ body, spec, trim, paint, m }: Kit, s: number) {
  const shellTop = mirror([[-2.206,0.304,0.368,0.154,0.061],[-2.046,0.553,0.448,0.476,0.188],
    [-1.824,0.773,0.599,0.749,0.204],[-1.532,0.914,0.669,0.637,0.198],[-1.271,0.95,0.835,0.489,0.141],
    [-0.948,1.069,0.985,0.184,0.085]],s);
  shell(body,paint,shellTop);
  pinstripe(body,shellTop,s,trim,0.189,0.061);
  const lamp = [[0.304,0.34,-2.231],[0.609,0.428,-2.129],[0.941,0.547,-1.999],[1.203,0.61,-1.766],[1.23,0.67,-1.498]] as [number,number,number][];
  stroke(body,m.glass,black,s,0.077,lamp);
  stroke(body,m.bright,spec.light,s,0.025,lamp.map(([x,y,z])=>[x+0.017,y+0.027,z-0.061]));
  blade(body,trim,s,[[0.644,0.152,-1.927,0.061],[1.069,0.277,-1.909,0.098],[1.268,0.441,-1.697,0.065],
    [1.372,0.592,-1.392,0.019]],0.112);
  blade(body,spec.dark,s,[[0.197,0.545,-1.807,0.114],[0.443,0.741,-1.483,0.212],
    [0.569,0.875,-1.257,0.183],[0.508,1.063,-0.88,0.016]],0.203);
  stroke(body,m.bright,"#9f8cff",s,0.02,[[0.054,0.407,-2.174],[0.338,0.635,-1.674],[0.456,0.807,-1.342]]);
}

function regent({ body, spec, paint, trim, m }: Kit, s: number) {
  const plates = mirror([[-2.094,0.799,0.288,0.231,0.164],[-1.907,0.855,0.495,0.638,0.278],
    [-1.737,0.898,0.582,0.764,0.267],[-1.426,0.954,0.819,0.531,0.181],[-1.114,0.967,0.989,0.183,0.121]],s);
  shell(body,paint,plates);
  pinstripe(body,plates,s,trim,-0.213,0.12);
  shell(body,black,mirror([[-2.079,0.742,0.443,0.185,0.12],[-1.947,0.924,0.517,0.58,0.181],
    [-1.68,1.146,0.626,0.344,0.167]],s),m.glass);
  stroke(body,m.bright,spec.light,s,0.027,[[0.683,0.529,-2.077],[0.805,0.472,-2.104],[1.148,0.587,-1.964],[1.27,0.677,-1.73]]);
  stroke(body,m.metal,trim,s,0.042,[[0.058,0.187,-2.087],[0.493,0.19,-2.065],[0.668,0.481,-2.06],[1.179,0.658,-1.899]]);
  for (let i=0;i<4;i++) {
    body.box(i ? trim : spec.light,[s*(0.064+i*0.119),0.313,-2.049],[0.04,0.184,0.03],[0,0,-s*0.326],i ? m.metal : m.bright);
    const y = 0.24 + i*0.117;
    blade(body,i===3 ? trim : paint,s,[[1.056,y,-1.903,0.093],[1.232,y+0.049,-1.761,0.164],
      [1.34,y+0.192,-1.586,0.118],[1.423,y+0.261,-1.422,0.009]],0.187);
  }
  const horn = mirror([[-1.941,0.233,0.442,0.145,0.093],[-1.552,0.41,0.676,0.238,0.17],
    [-1.287,0.534,0.846,0.178,0.188],[-0.948,0.606,1.197,0.008,0.011]],s);
  shell(body,trim,horn);
  pinstripe(body,horn,s,spec.light,0,0.043,m.bright);
}

const fronts = { phoenix, glacier, eclipse, regent };
export function front(kit: PrototypeKit) {
  nose(kit);
  for (const s of sides) fronts[kit.spec.id](kit, s);
}
