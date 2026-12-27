import { RingGeometry } from "three";
import { shell } from "./coachwork";
import { insert } from "./finish";
import type { Parts, surfaces } from "./geometry";

type Finish = ReturnType<typeof surfaces>;
const dark = "#121725";

export function rearValance(body: Parts, m: Finish, trim: string) {
  if (!m.grille || !m.carbon) return;
  insert(body,m.grille,[[-0.68,0.348,1.613],[0.68,0.348,1.613],[0.74,0.49,1.613],
    [0.64,0.686,1.613],[-0.64,0.686,1.613],[-0.74,0.49,1.613]],0.147);
  for (let i=-3;i<=3;i++) {
    const x = i*0.273;
    shell(body,dark,[[1.29,x*0.92,0.225,0.037,0.134],[1.518,x,0.204,0.055,0.176],
      [1.714,x*1.06,0.143,0.029,0.11],[1.752,x*1.069,0.121,0.019,0.051]],m.carbon);
    body.rod(trim,[x*1.07,0.106,1.756],[x*1.061,0.194,1.717],0.01,m.metal,5);
  }
  for (const s of [-1,1]) {
    body.rod("#8998b8",[s*0.194,0.284,1.647],[s*0.805,0.288,1.635],0.016,m.metal,8);
    body.rod(trim,[s*0.818,0.31,1.615],[s*1.091,0.558,1.531],0.018,m.metal,8);
    shell(body,dark,[[1.076,s*0.404,0.965,0.187,0.053],[1.319,s*0.387,0.914,0.231,0.089],
      [1.482,s*0.332,0.838,0.156,0.053]],m.carbon);
    for (let i = 0; i < 3; i++) {
      body.box(i ? "#525d77" : trim,[s*(0.401-0.015*i),0.992-0.025*i,1.117+i*0.115],
        [0.141,0.028,0.036],[0.126,s*0.234,0],m.metal);
    }
  }
}

export function tailLight(body: Parts, m: Finish, s: number, model: number) {
  const turn = s * 0.184;
  body.round("#130e20",[s*0.89,0.701,1.634],[0.538,0.197,0.037],0.017,[0,0,turn],m.glass);
  if (model === 2) {
    for (const k of [0,1]) {
      const x = s*(0.782+k*0.227), y = 0.686+k*0.044;
      body.rod("#500822",[x,y,1.642],[x,y,1.673],0.085,m.glass,32);
      body.add(new RingGeometry(0.089,0.102,32),"#cbd2e4",[x,y,1.666],undefined,undefined,m.metal);
      body.add(new RingGeometry(0.064,0.088,32),"#ff2130",[x,y,1.675],undefined,undefined,m.bright);
      body.add(new RingGeometry(0.037,0.044,32),"#ff564a",[x,y,1.676],undefined,undefined,m.bright);
    }
  } else {
    for (let i=0; i<6; i++) {
      const x = 0.696+0.077*i;
      body.box(i===5 ? "#ff844d" : "#ff3150",[s*x,0.66+0.0139*i,1.655],
        [0.032,0.063,0.017],[0,0,s*0.54],m.bright);
    }
  }
}
