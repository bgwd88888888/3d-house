import { insert } from "../finish";
import { shell, type Section } from "../coachwork";
import { black, graphite, mirror, sides, stroke, type Kit } from "./construction";

function tailLamp({ body,m,spec,paint }: Kit, s: number) {
  const heavy = spec.id === "regent";
  const rise = heavy ? 0.064 : 0;
  const rows: Section[] = [[1.414,0.583,0.957,1.082,0.123],[1.586,0.589,0.921,1.17,0.179],
    [1.659,0.591,0.896,1.18,0.118],[1.702,0.54,0.875,1.008,0.11]];
  shell(body,graphite,mirror(rows.map(([z,x,y,w,h])=>[z,x,y+rise,w,h]),s),m.glass);
  shell(body,paint,mirror([[1.134,0.642,0.974+rise,0.83,0.044],
    [1.421,0.532,1.006+rise,1.047,0.097],[1.624,0.559,0.976+rise,1.132,0.049],
    [1.719,0.094,0.956+rise,0.18,0.036]],s));
  stroke(body,m.bright,spec.light,s,0.018,[[0.046,0.958+rise,1.728],[0.449,0.916+rise,1.725],
    [0.96,0.922+rise,1.707],[1.132,0.93+rise,1.659],[1.214,0.81+rise,1.539]]);
  for (let i = 0; i < 9; i++) {
    const x = 0.192 + i * 0.091;
    body.box(i%3 === 0 ? "#ff6949" : "#ff183e",[s*x,0.88+rise,1.71],
      [0.068,0.017,0.023],[0,0,-s*0.246],m.bright);
  }
}

export function deck(kit: Kit) {
  const { body,m,spec } = kit;
  if (!m.grille || !m.carbon) return;
  insert(body,m.grille,[[-0.926,0.245,1.596],[0.926,0.245,1.596],[1.042,0.803,1.596],
    [0.891,0.935,1.596],[-0.891,0.935,1.596],[-1.042,0.803,1.596]],0.209);
  for (const s of sides) {
    tailLamp(kit,s);
    stroke(body,m.metal,spec.alloy,s,0.016,[[0.455,0.229,1.65],[0.736,0.303,1.647],[0.986,0.485,1.611]]);
    stroke(body,m.rubber,black,s,0.026,[[0.361,0.254,1.609],[0.471,0.621,1.606],[0.378,0.924,1.6]]);
    shell(body,graphite,mirror([[0.604,0.373,0.833,0.246,0.096],[0.973,0.445,1.021,0.324,0.233],
      [1.264,0.481,1.035,0.279,0.162],[1.495,0.536,0.975,0.147,0.09]],s),m.carbon);
    for (let k = 0; k < 4; k++) {
      body.box(k === 0 ? spec.alloy : "#637188",[s*0.429,1.114+k*0.009,0.923+k*0.069],
        [0.218,0.025,0.04],[0.28,-s*0.28,0],m.metal);
    }
  }
  for (let i = -3; i <= 3; i++) {
    const x = 0.272 * i, z = 1.936 - Math.abs(i)*0.044;
    shell(body,graphite,[[1.401,x*0.91,0.231,0.046,0.108],[1.663,x,0.205,0.055,0.211],
      [z-0.043,x*1.087,0.139,0.031,0.131],[z,x*1.09,0.106,0.015,0.056]],m.carbon);
    body.rod(spec.alloy,[x*1.089,0.079,z],[x*1.084,0.195,z-0.046],0.009,m.metal,5);
  }
}
