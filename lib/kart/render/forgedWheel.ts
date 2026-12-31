import { Group, LatheGeometry, RingGeometry, Vector2 } from "three";
import type { Parts, XYZ, surfaces } from "./geometry";
import { loft } from "./sculpt";
import { tire } from "./tire";

export interface WheelDesign {
  spokes: number;
  sweep: number;
  alloy: string;
  accent: string;
  light: string;
  offset: number;
}

type Finish = ReturnType<typeof surfaces>;
const barrel = new LatheGeometry([[0.28,-0.2],[0.274,0.212],[0.27,0.227],[0.26,0.231],
  [0.254,0.226],[0.249,0.2],[0.247,-0.19]].map(p => new Vector2(...p)), 52);
const face: XYZ = [0, Math.PI / 2, 0];
const axis: XYZ = [0, 0, -Math.PI / 2];
const bevel = [[-0.72,1],[0.69,1],[1,0.56],[1,-0.62],[0.68,-1],[-0.8,-1],[-1,-0.37],[-1,0.54]];
const flat = [[-1,1],[1,1],[1,-1],[-1,-1]];

function radial(x: number, radius: number, a: number): XYZ {
  return [x, radius * Math.cos(a), radius * Math.sin(a)];
}

type Spoke = [radius: number, x: number, angle: number, width: number];

// The fork twists as it leaves the recessed hub, then flattens into the lip.
function spoke(parts: Parts, color: string, rows: Spoke[], depth: number) {
  const profile = parts.compact ? flat : bevel;
  const rings = rows.map(([r,x,a,w]) => profile.map(([u,v]): XYZ => [
    x + depth * v, r * Math.cos(a) - w * u * Math.sin(a), r * Math.sin(a) + w * u * Math.cos(a),
  ]));
  parts.add(loft(rings), color);
}

function spokes(parts: Parts, m: Finish, { spokes, sweep, alloy, accent, light }: WheelDesign) {
  const width = Math.min(0.04, 0.165 / spokes);
  for (let i = 0; i < spokes; i++) {
    const a = i * Math.PI * 2 / spokes, bend = a + sweep * 0.28;
    const root: Spoke = [0.065,0.194,a,width];
    const knee: Spoke = [0.128,0.212,bend,width * 0.88];
    const tip: Spoke = [0.254,0.219,a + sweep,width * 0.57];
    spoke(parts,alloy,[root,knee,[0.19,0.223,a+sweep*0.61,width*0.64],tip],0.014);
    const fork = bend - 1.87 / spokes;
    spoke(parts,alloy,[knee,[0.18,0.212,bend-0.55/spokes,0.012],[0.251,0.212,fork,0.009]],0.012);
    spoke(parts,accent,[[0.091,0.218,a+sweep*0.108,width*0.51],
      [0.141,0.23,bend+0.029,width*0.48],[0.231,0.235,a+sweep*0.88,0.002]],0.004);
    parts.add(new RingGeometry(0.262,0.272,7,1,a,2.2/spokes),light,[0.233,0,0],undefined,face,m.bright);
  }
}

function rotor(parts: Parts, m: Finish, { alloy, accent }: WheelDesign) {
  if (parts.compact) {
    parts.rod("#292d39",[-0.204,0,0],[0.104,0,0],0.27,m.metal,16);
    parts.add(new RingGeometry(0.248,0.286,32),alloy,[0.225,0,0],undefined,face);
    parts.rod(accent,[0.104,0,0],[0.237,0,0],0.081,m.metal,12);
    return;
  }
  parts.add(barrel,alloy,undefined,undefined,axis);
  parts.add(new RingGeometry(0.274,0.286,56),accent,[0.225,0,0],undefined,face);
  parts.rod("#161826",[-0.204,0,0],[0.063,0,0],0.252,m.rubber,40);
  parts.rod("#8a93a6",[0.081,0,0],[0.104,0,0],0.211,m.metal,40);
  parts.rod("#383950",[0.104,0,0],[0.117,0,0],0.132,m.metal,32);
  const drill = new RingGeometry(0,0.008,6);
  for (let i = 0; i < 36; i++) {
    const a = i * Math.PI / 18;
    parts.add(drill,"#171921",radial(0.105,i%2 ? 0.19 : 0.164,a),undefined,face,m.rubber);
  }
  parts.rod("#222738",[0.115,0,0],[0.222,0,0],0.089,m.metal,24);
  parts.rod(alloy,[0.22,0,0],[0.237,0,0],0.057,m.metal,12);
  parts.rod(accent,[0.235,0,0],[0.245,0,0],0.041,m.enamel,6);
  parts.rod("#202338",[0.244,0,0],[0.247,0,0],0.025,m.metal,6);
  for (let i = 0; i < 5; i++) {
    const a = i * Math.PI * 0.4;
    parts.rod("#e9edff",radial(0.221,0.072,a),radial(0.232,0.072,a),0.011,m.metal,6);
  }
}

export function forgedAxle(body: Parts, m: Finish, design: WheelDesign) {
  const rolling = body.subassembly(m.metal);
  tire(rolling, design.light);
  rotor(rolling, m, design);
  spokes(rolling, m, design);
  const wheel = rolling.group();
  const brake = body.subassembly(m.enamel);
  brake.round("#ff431e",[0.128,0.028,0.177],[0.079,0.203,0.084],0.032,[0.16,0,0]);
  brake.box("#ffe3b4",[0.168,0.028,0.177],[0.003,0.09,0.013],[0.16,0,0]);
  const caliper = brake.group();
  const axle = new Group();
  for (const s of [-1, 1]) {
    const knuckle = new Group();
    const hub = new Group();
    const rim = s > 0 ? wheel : wheel.clone();
    const pad = s > 0 ? caliper : caliper.clone();
    if (s < 0) {
      rim.rotation.y = Math.PI;
      pad.scale.x = -1;
    }
    hub.add(rim);
    knuckle.position.x = design.offset * s;
    knuckle.add(hub, pad);
    axle.add(knuckle);
  }
  return axle;
}

export function rollAxle(axle: Group, spin: number, steer = 0) {
  for (const knuckle of axle.children) {
    knuckle.rotation.y = steer;
    knuckle.children[0].rotation.x = spin;
  }
}
