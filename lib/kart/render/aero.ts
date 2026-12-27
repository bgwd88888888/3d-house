import { insert } from "./finish";
import { projector } from "./optics";
import { type Section, panel, shell } from "./coachwork";
import { type Parts, type surfaces, type XYZ } from "./geometry";

type Surfaces = ReturnType<typeof surfaces>;
const carbon = "#141b2a";
const light = "#daffff";

function headlamp(body: Parts, m: Surfaces, side: number, model: number) {
  const line = (a: XYZ, b: XYZ, width: number, color = light) => {
    body.rod(color, [a[0] * side, a[1], a[2]], [b[0] * side, b[1], b[2]], width, m.bright, 7);
  };
  if (model === 1) {
    line([0.429, 0.411, -1.877], [0.867, 0.53, -1.8], 0.018, "#60fdff");
    line([0.867, 0.53, -1.8], [1.173, 0.715, -1.39], 0.021);
    for (let i = 0; i < 3; i++) {
      const x = 0.674 + 0.092 * i;
      line([x, 0.448, -1.819], [x + 0.088, 0.501 + i * 0.014, -1.803], 0.012);
    }
  } else if (model === 2) {
    for (let i = 0; i < 4; i++) {
      const x = 0.544 + i * 0.112;
      const y = 0.454 + i * 0.015;
      const z = -1.865 + i * 0.02;
      body.box(light, [x * side, y, z], [0.081, 0.042, 0.035], [0, -side * 0.19, side * 0.15], m.bright);
    }
    line([0.503, 0.403, -1.864], [0.957, 0.466, -1.8], 0.015, "#ff941b");
    line([0.957, 0.466, -1.8], [1.146, 0.615, -1.519], 0.018, "#ffb138");
  } else {
    line([0.464, 0.455, -1.873], [0.833, 0.507, -1.806], 0.018);
    line([0.833, 0.507, -1.806], [1.088, 0.586, -1.584], 0.018);
    line([1.088, 0.586, -1.584], [1.163, 0.72, -1.386], 0.018);
    line([0.951, 0.487, -1.776], [1.132, 0.552, -1.579], 0.013, "#71e7ff");
  }
}

// Follow the tire envelope while leaving steering clearance at the front.
function fender(body: Parts, m: Surfaces, paint: string, trim: string, s: number, front: boolean, model: number) {
  const z = front ? -0.883 : 1.012;
  const narrow = front && model === 1;
  const rise = model === 2 ? 0.057 : model === 0 ? 0.023 : 0;
  const width = narrow ? 0.36 : model === 2 ? 0.63 : 0.576;
  const rows = [
    [-0.68, 0.48, 0.58], [-0.49, 0.665, 0.98], [-0.283, 0.82, 1],
    [-0.086, 0.894, 1.045], [0.147, 0.89, 1.07], [0.339, 0.804, 1.025],
    [0.484, front ? 0.59 : 0.764, 0.926], [0.605, front ? 0.5 : 0.705, 0.74],
  ];
  const arch: Section[] = rows.map(([d, y, w]) => [z + d, s * 0.943, y + rise, w * width, narrow ? 0.094 : 0.148]);
  shell(body, paint, arch);
  const lip: Section[] = arch.map(([d, x, y, w]) => [d, x + s * (w * 0.5 - 0.027), y - 0.038, 0.073, 0.047]);
  shell(body, carbon, lip, m.rubber);
  const rail: Section[] = arch.map(([d, x, y, w, h]) => [d, x + s * w * 0.27, y + h * 0.5, 0.045, 0.012]);
  shell(body, trim, rail);
  if (front && !narrow) {
    const grille: Section[] = arch.slice(2, 6).map(([d,x,y,w,h]) => [d,x - s * w * 0.1,y + h * 0.51, w * 0.285, 0.012]);
    shell(body, carbon, grille, m.rubber);
    if (!body.lowDetail) {
      for (const [d,x,y,w] of grille) body.box("#364053", [x,y + 0.008,d], [w,0.02,0.041], [0.1,0,0], m.metal);
    }
  }
}

function splitter(body: Parts, m: Surfaces, paint: string, trim: string, s: number, model: number) {
  const apex = model === 1 ? -2.044 : model === 2 ? -1.89 : -1.969;
  const outer = model === 2 ? 1.224 : 1.184;
  const strip = (rows: Section[]) => rows.map(([z,x,y,w,h]): Section => [z,x*s,y,w,h]);
  shell(body, carbon, strip([[apex,0.178,0.212,0.21,0.051], [-1.81,0.588,0.213,0.83,0.074],
    [-1.631,0.884,0.222,0.691,0.083],[-1.36,outer-0.059,0.264,0.193,0.089]]), m.carbon ?? m.rubber);
  shell(body, trim, strip([[apex-0.01,0.179,0.21,0.213,0.02],[-1.846,0.604,0.202,0.746,0.018],
    [-1.663,0.96,0.207,0.563,0.017],[-1.412,outer,0.261,0.14,0.018]]));
  shell(body, carbon, strip([[-1.858,0.386,0.317,0.121,0.149],[-1.737,0.67,0.34,0.701,0.21],
    [-1.581,0.878,0.39,0.642,0.233],[-1.38,0.98,0.491,0.47,0.227]]), m.rubber);
  shell(body, paint, strip([[-1.844,0.382,0.392,0.096,0.072],[-1.749,0.607,0.445,0.612,0.095],
    [-1.539,0.863,0.524,0.592,0.162],[-1.284,0.958,0.719,0.512,0.146]]));
  const brow = strip([[-1.847,0.464,0.43,0.06,0.039],[-1.78,0.711,0.48,0.554,0.086],
    [-1.558,1.035,0.559,0.246,0.067],[-1.36,1.14,0.693,0.119,0.05]]);
  shell(body, "#101429", brow, m.glass);
  headlamp(body, m, s, model);
  if (m.grille) {
    insert(body,m.grille,[[s*0.395,0.247,-1.866],[s*0.873,0.262,-1.799],[s*0.926,0.361,-1.79],
      [s*0.58,0.403,-1.844],[s*0.375,0.375,-1.874]],0.122);
    for (let i=0; i<3; i++) projector(body,m,[s*(0.584+0.115*i),0.429+i*0.016,-1.863+i*0.021],0.037,"#76f9ff");
  }
  shell(body, paint, strip([[-1.786,0.942,0.294,0.128,0.114],[-1.612,1.078,0.36,0.226,0.259],
    [-1.355,outer-0.082,0.556,0.154,0.252],[-1.172,1.179,0.771,0.093,0.085]]));
  for (const k of [0,1]) {
    shell(body, carbon, strip([[-1.751,0.91,0.258+k*0.092,0.14,0.026],[-1.557,1.126,0.288+k*0.098,0.22,0.03],
      [-1.371,1.211,0.37+k*0.107,0.105,0.052]]), m.rubber);
  }
}

export function bodywork(body: Parts, m: Surfaces, paint: string, trim: string, model: number) {
  for (const s of [-1, 1]) {
    for (const front of [true, false]) fender(body, m, paint, trim, s, front, model);
    splitter(body, m, paint, trim, s, model);
    const x = 1.152*s;
    shell(body, carbon, [[-0.493,x,0.181,0.135,0.126],[-0.142,x,0.16,0.17,0.12],[0.49,x,0.249,0.176,0.219]],m.rubber);
    body.rod(trim, [s*1.222,0.161,-0.45],[s*1.236,0.236,0.473],0.016,m.bright);
    panel(body, carbon, [[1.11*s,0.664,-0.454],[1.197*s,0.28,-0.49],[1.197*s,0.28,0.407],[1.13*s,0.513,0.166]],m.rubber);
    shell(body, paint, [[-0.46,s*1.08,0.269,0.135,0.067],[0.014,s*1.114,0.411,0.174,0.138],
      [0.396,s*1.082,0.69,0.242,0.276],[0.856,s*0.985,0.907,0.202,0.108]]);
    body.rod(trim,[s*1.214,0.28,-0.384],[s*1.214,0.663,0.392],0.023);
    body.rod(carbon,[s*0.461,0.695,-0.678],[s*0.627,0.897,-0.592],0.032,m.metal);
    body.round(paint,[s*0.659,0.927,-0.59],[0.231,0.114,0.159],0.055,[0,0,s*0.19]);
    body.box("#92d4ec",[s*0.659,0.927,-0.511],[0.182,0.064,0.015],[0,0,s*0.19],m.glass);
  }
}
