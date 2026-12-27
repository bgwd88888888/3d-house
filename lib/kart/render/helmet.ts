import { TorusGeometry, type Material } from "three";
import { RACERS } from "../racers";
import { shell as fairing } from "./coachwork";
import type { Parts, surfaces } from "./geometry";
import { brow, helmetPanels, jaw, windowAngle, type Panels } from "./helmetShell";
import { helmetTrim } from "./helmetTrim";
import { visor } from "./visor";

type Finish = ReturnType<typeof surfaces>;
type Helmet = {
  parts: Parts; panel: Panels; m: Finish; paint: string; trim: string; racer: number; light: string;
};
const carbon = "#101527";
const gasket = "#070a17";
const sides = [-1, 1];
const pi = Math.PI;

function shell({ panel, m, paint, trim, light }: Helmet) {
  const end = windowAngle;
  panel(paint, m.enamel, -pi, pi, brow, pi / 2, 0, 16);
  panel(paint, m.enamel, -pi, pi, -1.23, jaw, 0, 12);
  panel(paint, m.enamel, end, 2 * pi - end, a => jaw(a) - 0.03, a => brow(a) + 0.03, 0.002, 10);
  if (m.carbon) {
    panel(gasket,m.rubber,-pi,pi,-1.34,a=>jaw(a)+0.024,-0.013,8);
    panel(carbon,m.rubber,-end,end,a=>brow(a)-0.044,a=>brow(a)+0.046,-0.012,2);
  }
  panel(carbon, m.rubber, -pi, pi, -1.39, -0.958, 0.008, 6);
  panel(trim, m.metal, -pi, pi, -0.963, -0.9, 0.014, 2);
  panel(gasket, m.rubber, -end, end, a => jaw(a) - 0.078, a => jaw(a) + 0.056, 0.009);
  panel(gasket, m.rubber, -end, end, a => brow(a) - 0.041, a => brow(a) + 0.114, 0.014);
  panel(trim, m.metal, -end, end, a => brow(a) + 0.071, a => brow(a) + 0.124, 0.022, 2);
  panel(light, m.bright, -end, end, a => brow(a) + 0.03, a => brow(a) + 0.057, 0.023, 2);
  for (const s of sides) {
    panel(carbon, m.rubber, end * s - 0.08, end * s + 0.08, -0.32, 0.379, 0.014, 7);
  }
}

function livery({ parts, panel, m, trim, light, racer }: Helmet) {
  const wide = racer === 1 ? 0.41 : 0.242;
  for (const s of sides) {
    for (const a of [0, pi]) {
      const center = a + s * wide;
      panel(carbon, m.rubber, center - 0.154, center + 0.154, 0.53, 1.571, 0.005, 16);
      panel(trim, m.enamel, center - 0.098, center + 0.098, 0.557, 1.571, 0.009, 16);
      if (!parts.lowDetail) {
        const fine = center + 0.176 * s;
        panel(light, m.bright, fine - 0.019, fine + 0.019, 0.609, 1.23, 0.011, 9);
      }
    }
    const a = s * 0.795;
    panel(gasket, m.rubber, a - 0.118, a + 0.118, 0.575, 0.871, 0.009, 5);
    if (!parts.lowDetail) {
      for (const y of [0.61, 0.692, 0.774]) panel("#66738a", m.metal, a - 0.099, a + 0.099, y, y + 0.034, 0.018, 1);
      const low = (t: number) => 0.661+0.741*Math.abs(t);
      panel(light,m.bright,Math.min(0,s*0.149),Math.max(0,s*0.149),low,t=>low(t)+0.046,0.019,1);
    }
  }
  panel(trim, m.enamel, 1.14, 2*pi - 1.14, a => 0.074 - 0.13 * Math.cos(a), a => 0.185 - 0.13 * Math.cos(a), 0.009);
  panel(carbon, m.rubber, 1.32, 2*pi - 1.32, -0.265, 0.016, 0.007);
  panel(light, m.bright, 1.65, 2*pi - 1.65, -0.186, -0.158, 0.013, 1);
}

function fittings({ parts, panel, m, trim, paint, light, racer }: Helmet) {
  const covered = racer === 2;
  const pivot = 0.116;
  const height = racer === 0 ? 0.268 : covered ? 0.336 : 0.401;
  for (const s of sides) {
    const cap = (x: number, end: number, r: number, c: string, mat: Material = m.metal) =>
      parts.rod(c, [s*x, -0.012, -pivot], [s*end, -0.012, -pivot], r, mat, parts.lowDetail ? 10 : 32);
    cap(0.412, 0.48, 0.141, gasket, m.rubber);
    cap(0.48, 0.5, 0.111, trim);
    cap(0.5, 0.514, 0.08, carbon);
    cap(0.514, 0.52, 0.034, light, m.bright);
    if (!parts.lowDetail) {
      parts.add(new TorusGeometry(0.084, 0.008, 5, 28), light,
        [s * 0.507, -0.012, -pivot], undefined, [0, pi / 2, 0], m.bright);
      for (let i = 0; i < 3; i++) {
        const a = (0.46 + i * 0.113) * s;
        panel(gasket, m.rubber, a - 0.034, a + 0.034, -0.813, -0.588 + i * 0.05, 0.016, 3);
      }
    }
    fairing(parts, carbon, [[0.054,s*0.209,0.384,0.075,0.035],[0.173,s*0.217,0.364,0.12,0.083],
      [0.305,s*0.223,0.301,0.134,0.146],[0.438,s*0.244,height-0.027,0.124,0.088]], m.rubber);
    fairing(parts, paint, [[0.107,s*0.22,0.406,0.056,0.025],[0.227,s*0.23,0.387,0.144,0.04],
      [0.468,s*0.254,height+0.021,0.14,0.031]], m.enamel);
    parts.box(light, [s * 0.254, height-0.013, 0.447], [0.097, 0.015, 0.025], undefined, m.bright);
  }
  if (racer !== 0) {
    fairing(parts, trim, [[0.295,0,0.358,0.435,0.04],[0.387,0,height,0.586,0.048],
      [0.458,0,height+0.024,0.64,0.031]], m.enamel);
  }
  panel(carbon, m.rubber, -0.294, 0.294, -0.868, -0.622, 0.016, 6);
  for (const y of [-0.826, -0.755, -0.689]) panel(trim, m.metal, -0.24, 0.24, y, y + 0.024, 0.027, 1);
  if (!parts.lowDetail) return helmetTrim(parts,panel,m,racer,trim);
  parts.round(carbon, [0, 0.12, 0.496], [0.541, 0.092, 0.104], 0.038, [-0.21, 0, 0], m.rubber);
  parts.round(RACERS[racer].color, [0, 0.117, 0.55], [0.315, 0.024, 0.016], 0.008, undefined, m.bright);
  for (const s of sides) {
    parts.rod(trim,[s*0.135,0.069,0.518],[0,-0.054,0.542],0.021,m.metal,4);
    if (racer === 0) {
      fairing(parts,RACERS[racer].hair,[[0.323,s*0.287,-0.126,0.127,0.108],
        [0.56,s*0.466,-0.126,0.28,0.169],[0.791,s*0.613,-0.396,0.038,0.043]],m.rubber);
    }
    if (racer === 2) fairing(parts,carbon,[[0.087,s*0.407,0.074,0.111,0.143],[0.414,s*0.474,0.308,0.019,0.036]],m.metal);
  }
}

export function raceHelmet(parts: Parts, m: Finish, paint: string, trim: string, racer: number, light: string) {
  const panel = helmetPanels(parts);
  const kit = { parts, panel, m, paint, trim, racer, light };
  shell(kit);
  livery(kit);
  fittings(kit);
  const covered = racer === 2;
  const glass = parts.lowDetail ? m.glass : visor(covered ? light : RACERS[racer].iris, covered);
  panel("#253954", glass, -windowAngle, windowAngle, jaw, brow, -0.003, 16);
  if (covered && parts.lowDetail) {
    const line = (a: number) => 0.174 * Math.abs(Math.sin(a)) - 0.077;
    panel(light, m.bright, -1.12, 1.12, line, a => line(a) + 0.057, 0.004, 2);
  }
}
