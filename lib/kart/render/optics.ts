import { RingGeometry, SphereGeometry } from "three";
import type { Parts, XYZ, surfaces } from "./geometry";

type Finish = ReturnType<typeof surfaces>;
const lens = new SphereGeometry(1,16,8);

export function projector(parts: Parts, m: Finish, center: XYZ, r: number, tint: string) {
  const [x,y,z] = center;
  parts.rod("#111423",[x,y,z+0.074],center,r*1.22,m.rubber,18);
  parts.add(new RingGeometry(r*0.81,r*1.05,20),"#bdcee7",[x,y,z-0.003],undefined,[0,Math.PI,0],m.metal);
  parts.add(lens,"#173353",[x,y,z-0.002],[r*0.87,r*0.87,r*0.31],undefined,m.glass);
  parts.add(new RingGeometry(r*0.57,r*0.77,20),tint,[x,y,z-r*0.237],undefined,[0,Math.PI,0],m.bright);
  parts.add(lens,"#eeffff",[x,y,z-r*0.211],[r*0.395,r*0.395,r*0.18],undefined,m.bright);
}
