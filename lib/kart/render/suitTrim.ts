import { shell } from "./coachwork";
import type { Parts, XYZ, surfaces } from "./geometry";

export function suitTrim(body: Parts, m: ReturnType<typeof surfaces>, trim: string, accent: string) {
  const dark = "#131928";
  for (const s of [-1,1]) {
    const angle: XYZ = [0.274,0,-s*0.238];
    body.round(dark,[s*0.155,0.968,-0.254],[0.117,0.434,0.052],0.022,angle,m.rubber);
    for (const dx of [-0.044,0.044]) {
      body.rod(trim,[s*(0.199+dx),1.157,-0.223],[s*(0.104+dx),0.77,-0.337],0.005,m.metal,6);
    }
    body.round("#dbe3fa",[s*0.159,0.986,-0.282],[0.127,0.065,0.026],0.011,angle,m.metal);
    body.box(dark,[s*0.159,0.986,-0.298],[0.092,0.035,0.01],angle,m.rubber);
    body.box(accent,[s*0.164,1.003,-0.303],[0.069,0.009,0.009],angle,m.bright);
    body.rod(trim,[s*0.081,1.078,-0.241],[0,1.014,-0.264],0.011,m.metal,6);
    body.rod(accent,[s*0.061,1.052,-0.263],[0,0.999,-0.277],0.005,m.bright,5);

    const x = s*0.368;
    shell(body,dark,[[-0.195,x,1.102,0.161,0.044],[-0.126,x,1.16,0.219,0.109],
      [0.072,x,1.174,0.215,0.118],[0.142,x,1.118,0.164,0.061]],m.carbon ?? m.rubber);
    shell(body,trim,[[-0.188,x,1.116,0.132,0.018],[-0.109,x,1.207,0.199,0.041],
      [0.067,x,1.229,0.195,0.038],[0.105,x,1.204,0.118,0.019]],m.enamel);
    for (let i=0; i<3; i++) {
      body.box(i === 2 ? accent : "#454b61",[s*(0.323+i*0.042),1.169,-0.157],
        [0.024,0.051,0.021],[0.84,0,s*0.27],i===2 ? m.bright : m.rubber);
    }
    body.round("#242a3e",[s*0.336,0.946,0.276],[0.187,0.523,0.193],0.079,[0.157,0,-s*0.071],m.rubber);
    body.rod(trim,[s*0.421,0.754,0.309],[s*0.418,1.136,0.384],0.013,m.enamel,8);
  }
  body.round("#282c3b",[0,0.992,0.535],[0.607,0.367,0.069],0.034,[0.159,0,0],m.carbon ?? m.rubber);
  for (let i=-2;i<=2;i++) body.box(i ? "#555a73": trim,[i*0.09,1.008,0.574],[0.026,0.224,0.013],[0.159,0,0],m.metal);
}
