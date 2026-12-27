import type { Parts } from "./geometry";
import { blade, graphite, stroke, type Kit, type Rib } from "./sss/construction";

// The last point of each silhouette also anchors the glow and slipstream.
export const sportTips = {
  falcon: [1.408, 1.013, 0.694],
  zero: [0.958, 1.355, 0.683],
  thunder: [1.362, 1.172, 0.624],
};

export function falcon({ spec, paint, trim, m }: Kit, fan: Parts, s: number) {
  const [x,y,z] = sportTips.falcon;
  const spar: Rib[] = [[0,0,0,0.138],[0.357,0.188,0.09,0.267],[0.773,0.273,0.229,0.316],
    [1.121,0.427,0.391,0.243],[1.313,0.682,0.542,0.161],[x,y,z,0.009]];
  blade(fan,paint,s,spar,0.212);
  blade(fan,trim,s,spar.map(([u,v,w,h]) => [u,v+h*0.36,w+0.017,h*0.246]),0.108);
  stroke(fan,m.bright,spec.light,s,0.021,[[0.149,0.091,0.145],[0.679,0.264,0.348],
    [1.064,0.39,0.478],[1.29,0.679,0.619],[x,y,z]]);
  for (const i of [0,1]) {
    const drop = i*0.222;
    blade(fan,i ? trim : spec.dark,s,[[0.069,-0.008,0.082,0.107],[0.415,0.03-drop*0.52,0.234,0.174],
      [0.842,0.088-drop,0.438,0.151],[1.16-i*0.084,0.195-drop,0.649,0.097],[1.347-i*0.129,0.409-drop,0.794,0.01]],0.129);
  }
  blade(fan,paint,s,[[0.361,0.187,0.091,0.12],[0.627,0.536,0.102,0.218],[0.638,0.863,0.202,0.015]],0.136);
  for (let i=0; i<3; i++) {
    fan.box(spec.light,[s*(0.46+0.104*i),0.213+i*0.02,0.224+i*0.036],
      [0.044,0.126,0.038],[0,0,-0.484*s],m.bright);
  }
}

export function zero({ spec, paint, trim, m }: Kit, fan: Parts, s: number) {
  const [x,y,z] = sportTips.zero;
  const top: Rib[] = [[0,0,0,0.183],[0.249,0.319,0.04,0.282],[0.585,0.56,0.218,0.144],
    [0.837,0.977,0.47,0.126],[x,y,z,0.015]];
  const bottom: Rib[] = [[0,-0.021,0.01,0.142],[0.537,0.071,0.253,0.167],[0.894,0.492,0.441,0.231],
    [0.907,0.906,0.602,0.119],[x,y,z,0.01]];
  for (const edge of [top,bottom]) {
    blade(fan,edge === top ? paint : trim,s,edge,0.177);
    stroke(fan,m.bright,spec.light,s,0.021,edge.map(([u,v,w,h])=>[u,v,w+Math.min(0.09,h/2)]));
  }
  blade(fan,spec.alloy,s,[[0.07,0.059,0.121,0.092],[0.449,0.292,0.216,0.149],
    [0.692,0.568,0.383,0.054],[0.869,0.86,0.491,0.011]],0.097,m.metal);
  blade(fan,paint,s,[[0.361,0.051,0.155,0.106],[0.935,0.186,0.452,0.171],
    [1.107,0.431,0.557,0.153],[1.269,0.865,0.681,0.016]],0.161);
  stroke(fan,m.bright,spec.core,s,0.017,[[0.579,0.103,0.316],[0.932,0.177,0.524],
    [1.113,0.459,0.626],[1.269,0.865,0.681]]);
}

export function thunder({ spec, paint, trim, m }: Kit, fan: Parts, s: number) {
  const [x,y,z] = sportTips.thunder;
  blade(fan,trim,s,[[0,0,0.041,0.168],[0.572,0.029,0.143,0.274],[1.189,0.121,0.33,0.192],
    [1.337,0.425,0.43,0.069]],0.244);
  blade(fan,graphite,s,[[0.411,0.013,0.117,0.124],[0.615,0.278,0.169,0.199],
    [0.646,0.796,0.272,0.179],[0.892,1.083,0.335,0.018]],0.181,m.carbon ?? m.rubber);
  const lower: Rib[] = [[-0.048,0.022,0.08,0.084],[0.34,0.275,0.244,0.235],
    [0.865,0.483,0.388,0.245],[1.198,0.729,0.464,0.012]];
  const upper: Rib[] = [[0.426,0.341,0.26,0.021],[0.726,0.701,0.355,0.227],
    [1.017,0.951,0.517,0.19],[x,y,z,0.009]];
  for (const edge of [lower,upper]) {
    blade(fan,paint,s,edge,0.162);
    stroke(fan,m.bright,spec.light,s,0.026,edge.map(([u,v,w,h])=>[u,v,w+Math.min(h/2,0.086)]));
  }
  stroke(fan,m.bright,spec.core,s,0.035,[[0.486,-0.051,0.241],[1.05,0.031,0.415],[1.317,0.362,0.477]]);
  for (let i=0;i<4;i++) {
    fan.box(i%2 ? spec.core : paint,[s*(0.492+0.123*i),0.028+i*0.015,0.27+i*0.035],
      [0.051,0.145,0.044],[0,0,-0.57*s],i%2 ? m.bright : m.enamel);
  }
}
