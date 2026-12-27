import { RingGeometry } from "three";
import { rearValance, tailLight } from "./classicTrim";
import { bodywork } from "./aero";
import { shell, type Section } from "./coachwork";
import { type Parts, type surfaces } from "./geometry";

type Surfaces = ReturnType<typeof surfaces>;
const carbon = "#151927";
const alloy = "#667282";

function nose(body: Parts, m: Surfaces, paint: string, trim: string, model: number) {
  const tip = [-1.94, -2.031, -1.89][model];
  const width = [0.583, 0.359, 0.907][model];
  const base: Section[] = [
    [tip, 0, 0.323, width, 0.199], [-1.748, 0, 0.39, 0.741, 0.267], [-1.47, 0, 0.498, 0.795, 0.31],
    [-1.032, 0, 0.626, 0.962, 0.319], [-0.745, 0, 0.702, 1.074, 0.338], [-0.469, 0, 0.586, 1.178, 0.329],
  ];
  shell(body, paint, base);
  shell(body, carbon, [[tip - 0.029, 0, 0.195, width + 0.07, 0.079], [-1.66, 0, 0.178, 1.735, 0.12],
    [-1.46, 0, 0.191, 2.247, 0.148], [-1.26, 0, 0.213, 1.981, 0.096]], m.rubber);
  body.round(carbon, [0, 0.318, tip-0.008], [width * 0.716, 0.103, 0.039], 0.017, undefined, m.rubber);
  body.box("#adffff", [0, 0.343, tip-0.03], [width * 0.421,0.018,0.01], undefined, m.bright);
  shell(body, "#2a4666", [[-0.908,0,0.858,0.485,0.056],[-0.64,0,0.905,0.838,0.135],[-0.518,0,0.88,0.88,0.192]],m.glass);
  for (const s of [-1, 1]) {
    const stripe = base.slice(0,5).map(([z,,y,w,h],i): Section =>
      [z, s*w*0.224, y+h/2+0.002, i ? w*0.151 : 0.025, 0.013]);
    shell(body, trim, stripe);
    body.rod(alloy, [s*0.273,0.491,-0.737],[s*0.98,0.391,-0.904],0.051,m.metal);
    body.rod(carbon, [s*0.256,0.311,-1.217],[s*0.929,0.37,-0.87],0.044);
    body.rod("#90e1f7", [0,0.98,-0.533],[s*0.376,0.947,-0.537],0.012,m.bright);
    if (model === 2) {
      body.round(carbon,[s*0.418,0.61,-1.299],[0.208,0.127,0.579],0.039,[-0.32,0,0],m.rubber);
      for (let k = 0; k < 4; k++) body.box(trim,[s*0.418,0.64+k*0.032,-1.448+k*0.093],[0.144,0.029,0.026]);
    }
  }
}

function rear(body: Parts, m: Surfaces, paint: string, trim: string, model: number, wing: number) {
  shell(body, paint, [[0.35, 0, 0.58, 1.66, 0.36], [0.904, 0, 0.704, 1.31, 0.532],
    [1.37, 0, 0.622, 1.512, 0.54], [1.544, 0, 0.513, 1.524, 0.457]]);
  body.round(carbon, [0, 0.545, 1.525], [1.458, 0.353, 0.148], 0.066);
  body.round(carbon, [0, 0.259, 1.44], [1.945, 0.16, 0.391], 0.058, [0.17, 0, 0], m.carbon ?? m.rubber);
  if (!body.lowDetail) rearValance(body,m,trim);
  else for (let i = -3; i <= 3; i++) body.box(alloy, [i * 0.258, 0.206, 1.48], [0.03, 0.168, 0.38], [0.21, 0, 0], m.metal);
  for (const s of [-1, 1]) {
    const x = 0.89 * s;
    body.round(carbon, [x,0.701,1.552], [0.562,0.231,0.165], 0.061, [0,0,s*0.184], m.rubber);
    if (!body.lowDetail) tailLight(body,m,s,model);
    body.rod("#ff1b3c", [s*0.08,0.745,1.607],[s*0.69,0.766,1.61],0.021,m.bright);
    if (model === 0) {
      body.rod("#ff2942", [s*0.655,0.75,1.672],[s*1.123,0.812,1.672],0.034,m.bright);
      body.rod("#ff2942", [s*0.766,0.659,1.672],[s*1.123,0.812,1.672],0.025,m.bright);
    } else if (model === 1) {
      for (let k = 0; k < 3; k++) body.box("#ff4784", [s*(0.77+k*0.132),0.698+k*0.018,1.665],
        [0.064,0.148,0.027],[0,0,-s*0.524],m.bright);
    } else if (body.lowDetail) {
      const light = new RingGeometry(0.057, 0.101, 10);
      for (let k = 0; k < 2; k++) body.add(light, "#ff3346",
        [s*(0.782+k*0.227),0.686+k*0.044,1.642], undefined, undefined, m.bright);
    }
    body.box(carbon, [0.524*s,wing-0.198,1.168], [0.083,0.537,0.159],[0.426,0,0.067*s],m.metal);
    body.rod(trim,[s*0.549,0.861,1.368],[s*0.537,wing-0.044,1.279],0.018,m.bright);
    body.rod(carbon,[s*0.6,0.739,1.432],[s*0.862,0.938,0.892],0.076,m.rubber);
  }
  body.box("#141b2a",[0,0.864,1.067],[0.754,0.178,0.479],undefined,m.rubber);
  for (let i = 0; i < 5; i++) {
    body.box(alloy,[0,0.952,0.888+i*0.089],[0.68-i*0.048,0.053,0.055],[0.23,0,0],m.metal);
  }
}

export function chassis(body: Parts, m: Surfaces, paint: string, trim: string, model: number, wing: number) {
  body.round(carbon, [0, 0.24, 0], [1.437, 0.226, 2.976], 0.079, undefined, m.rubber);
  body.round(carbon, [0, 0.43, 0], [1.404, 0.322, 1.804], 0.158, undefined, m.rubber);
  for (const s of [-1, 1]) {
    body.rod(carbon, [s * 0.584, 0.474, -0.576], [s * 0.538, 0.88, 0.616], 0.109, m.rubber);
    body.round(paint, [s * 0.841, 0.439, 0.014], [0.53, 0.456, 0.938], 0.095);
    body.round(carbon, [s * 0.96, 0.232, 0.013], [0.376, 0.139, 1.037], 0.055);
    body.box(trim, [s * 1.145, 0.26, 0.027], [0.027, 0.036, 0.894]);
    shell(body, paint, [[-0.531, s * 0.722, 0.52, 0.296, 0.056], [-0.098, s * 0.734, 0.639, 0.503, 0.216],
      [0.417, s * 0.807, 0.753, 0.454, 0.28], [0.621, s * 0.812, 0.843, 0.377, 0.152]]);
    for (let i = 0; i < 4; i++) {
      body.box(carbon, [s * 0.78, 0.729 + i * 0.033, -0.197 + i * 0.115], [0.266, 0.039, 0.055], [0.12, 0, 0]);
    }
    body.rod(trim, [s * 0.504, 0.692, -0.373], [s * 0.599, 0.985, 0.57], 0.038);
  }
  nose(body, m, paint, trim, model);
  rear(body, m, paint, trim, model, wing);
  bodywork(body, m, paint, trim, model);
}
