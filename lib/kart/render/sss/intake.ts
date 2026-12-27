import { loft, refine } from "../sculpt";
import type { XYZ } from "../geometry";
import { shell, type Section } from "../coachwork";
import { insert } from "../finish";
import { projector } from "../optics";
import { graphite, mirror, pinstripe, stroke, type PrototypeKit } from "./construction";

const lamps = {
  phoenix: [[0.736,0.402,-2.077],[0.853,0.468,-2.007],[0.969,0.534,-1.924]],
  glacier: [[0.763,0.46,-2.029],[0.886,0.507,-1.997],[1.007,0.559,-1.945]],
  eclipse: [[0.683,0.368,-2.148],[0.823,0.411,-2.091],[0.943,0.46,-2.05]],
  regent: [[0.798,0.531,-2.127],[0.929,0.568,-2.083],[1.061,0.612,-2.026]],
};

function cluster({ body,m,spec }: PrototypeKit, s: number) {
  const points = lamps[spec.id];
  const [a,b,c] = points;
  const lens = refine([[a[0]-0.114,a[1]-0.03,a[2]-0.017,0.01],[...a,0.089],[...b,0.093],
    [...c,0.081],[c[0]+0.092,c[1]+0.044,c[2]+0.056,0.057],[c[0]+0.183,c[1]+0.143,c[2]+0.195,0.008]],3);
  const profile = [[1,0.065],[0.91,0.019],[0.71,0.006],[-0.69,0.006],[-0.96,0.018],[-1,0.047],[-0.65,0.163],[0.52,0.186]];
  const rings = lens.map(([x,y,z,h]) => profile.map(([dy,dz]): XYZ => [x*s,y+h*dy,z+dz]));
  body.add(loft(s > 0 ? rings : rings.reverse()),"#14192f",undefined,undefined,undefined,m.glass);
  if (spec.id !== "eclipse") {
    const rim = lens.filter((_,i)=>i%3===0).map(([x,y,z,h]): XYZ => [x,y+h*0.906,z+0.014]);
    stroke(body,m.bright,spec.light,s,0.011,rim);
  }
  for (let i = 0; i < points.length; i++) {
    const [x,y,z] = points[i];
    projector(body,m,[s*x,y,z],0.044-i*0.003,spec.light);
  }
}

export function intake(kit: PrototypeKit, s: number) {
  const { body,m,spec,trim } = kit;
  if (!m.grille || !m.carbon) return;
  cluster(kit,s);
  if (spec.id === "regent") {
    insert(body,m.grille,[[0,0.187,-2.032],[s*0.467,0.187,-2.032],[s*0.616,0.409,-2.032],
      [s*0.198,0.443,-2.032],[0,0.411,-2.032]],0.137);
  } else {
    insert(body,m.grille,[[0.443*s,0.221,-1.991],[0.81*s,0.236,-1.935],[1.045*s,0.411,-1.818],
      [0.838*s,0.429,-1.942],[0.521*s,0.369,-1.986]],0.115);
    stroke(body,m.metal,spec.alloy,s,0.014,[[0.427,0.217,-1.992],[0.723,0.225,-1.976],[0.994,0.302,-1.941]]);
    for (let i = 0; i < 3; i++) {
      const x = 0.558+i*0.086;
      body.rod("#51596f",[s*x,0.231,-1.997+i*0.012],[s*(x+0.055),0.363,-1.986+i*0.014],0.011,m.metal,6);
    }
  }
  if (spec.id !== "phoenix") return;

  // Twin recessed cooling ducts follow the flare of the front wings.
  const scoop = mirror([[-1.99,0.716,0.484,0.012,0.018],[-1.823,0.76,0.626,0.13,0.041],
    [-1.568,0.81,0.757,0.254,0.054],[-1.322,0.89,0.935,0.218,0.042],
    [-1.132,0.949,1.012,0.047,0.016]],s);
  shell(body,graphite,scoop,m.carbon);
  pinstripe(body,scoop,s,trim,-0.39,0.017,m.metal);
  pinstripe(body,scoop,s,spec.light,0.407,0.012,m.bright);
  for (let i=0;i<4;i++) {
    const z = -1.616 + i*0.073;
    const x = 0.801+i*0.022, y = 0.761+i*0.052;
    body.box(i===3 ? trim : "#615366",[s*x,y,z],[0.187,0.019,0.047],[-0.485,-s*0.226,0],m.metal);
  }
  const keel: Section[] = [[-2.252,0,0.304,0.093,0.052],[-2.161,0,0.404,0.168,0.074],
    [-1.835,0,0.555,0.24,0.058],[-1.466,0,0.716,0.335,0.056],
    [-1.115,0,0.843,0.609,0.048],[-0.868,0,0.857,0.747,0.027]];
  if (s > 0) shell(body,graphite,keel,m.carbon);
  pinstripe(body,keel,s,spec.alloy,0.361,0.018,m.metal);
}
