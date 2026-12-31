import { LatheGeometry, RingGeometry, Vector2, type Material } from "three";
import type { Parts, XYZ, surfaces } from "./geometry";

type Finish = ReturnType<typeof surfaces>;
type Liner = { alloy: string; plume: string; light: string; core: string };
type Profile = [radius: number, depth: number][];

// All dimensions are measured in nozzle radii from the lip. Keep the rotor
// plane at an absolute depth so different-sized ports can share one animation.
export function machinedNozzle(parts: Parts, m: Finish, center: XYZ, r: number, depth: number, color: Liner) {
  const [x,y,z] = center;
  const count = r > 0.22 ? 12 : 9;
  const segments = count * (parts.compact ? 2 : 3);
  const turn = (profile: Profile, tint: string, material: Material = m.metal) => {
    const rings = profile.map(([radius,at]) => new Vector2(radius * r, at * r));
    parts.add(new LatheGeometry(rings, segments),tint,center,undefined,[Math.PI/2,0,0],material);
  };
  const disc = (inner: number, outer: number, offset: number, tint: string, material: Material) => {
    parts.add(new RingGeometry(inner*r, outer*r, segments),tint,[x,y,z+offset],undefined,undefined,material);
  };
  const throat = -0.1 / r;
  turn([[0.92,-depth/r],[1.02,-0.59],[0.978,-0.5],[0.929,-0.24],[0.984,-0.05]],"#51586f");
  turn([[1.023,-0.61],[1.031,-0.54],[1.007,-0.514]],color.alloy);
  turn([[0.993,-0.48],[0.978,-0.34]],color.plume,m.bright);
  turn([[0.914,-0.235],[0.998,-0.076],[1.007,-0.018],[0.978,0.01],[0.853,0.01],[0.814,-0.021]],color.alloy);
  turn([[0.863,0.012],[0.81,-0.004],[0.763,-0.092],[0.638,throat]],"#171b30");
  turn([[0.805,-0.014],[0.766,-0.091]],color.plume,m.bright);
  turn([[0.763,-0.092],[0.751,-0.123]],color.light,m.bright);
  disc(0.862,0.961,0.014*r,"#202337",m.metal);
  disc(0,0.67,-0.102,"#070a19",m.rubber);
  disc(0.536,0.67,-0.093,color.core,m.bright);
  turn([[0.251,throat],[0.234,-0.23],[0.182,-0.152],[0.137,-0.152]],"#acb5c9");
  disc(0,0.141,-0.149*r,color.light,m.bright);

  const step = Math.PI * 2 / count;
  const tab = new RingGeometry(0.864*r,0.962*r,2,1,0,step*0.72);
  for (let i = 0; i < count; i++) {
    const a = i * step;
    parts.add(tab, i % 3 ? "#d5d6e3" : color.light, [x,y,z+0.016*r], undefined,[0,0,a],i%3 ? m.metal : m.bright);
    parts.box(i%3 ? "#34384a" : color.alloy,[x+r*Math.cos(a),y+r*Math.sin(a),z-r*0.365],
      [r*0.096,r*0.175,r*0.498],[0,0,a+0.14],m.metal);
  }
}
