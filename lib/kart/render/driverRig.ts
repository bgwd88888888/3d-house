import { Group, TorusGeometry, Vector3 } from "three";
import { Parts, type XYZ, type surfaces } from "./geometry";
import { loft } from "./sculpt";

type Finish = ReturnType<typeof surfaces>;
const hub = new Vector3(0,0.987,-0.411);
const axis = new Vector3(0,-Math.sin(0.47),Math.cos(0.47));
const up = new Vector3(0,1,0);
const black = "#111624";
const wrist = (s: number): XYZ => [s*0.237,0.036,0.019];

function glove(parts: Parts, m: Finish, trim: string, s: number) {
  const x = s*0.237;
  parts.round(black,[x,0.031,0.024],[0.148,0.165,0.131],0.053,[0.39,0,-s*0.109],m.rubber);
  parts.round(trim,[s*0.263,0.084,0.047],[0.097,0.082,0.105],0.025,[0.3,0,-s*0.35],m.enamel);
  for (let i=0;i<4;i++) {
    const y = 0.096-0.032*i;
    const z = -0.009-0.016*i;
    parts.round(i ? "#242b3d" : trim,[x,y,z],[0.117-i*0.004,0.035,0.054],0.016,[0.47,0,-s*0.067],m.rubber);
    parts.rod("#858b98",[x-s*0.018,y+0.006,z-0.027],[x+s*0.018,y+0.006,z-0.027],0.003,m.rubber,5);
  }
  parts.round(black,[s*0.183,0.062,0.051],[0.052,0.112,0.066],0.025,[0.36,0,-s*0.42],m.rubber);
}

function steeringWheel(m: Finish, trim: string, accent: string) {
  const rim = new Parts(m.rubber);
  rim.add(new TorusGeometry(0.233,0.024,8,40),black,undefined,[1,0.85,1],[0.47,0,0]);
  rim.round("#262e40",[0,-0.008,0],[0.41,0.085,0.048],0.018,[0.47,0,0],m.metal);
  rim.round("#090c1c",[0,0.021,0.012],[0.246,0.113,0.071],0.026,[0.47,0,0],m.rubber);
  rim.box("#163548",[0,0.005,0.045],[0.167,0.061,0.011],[0.47,0,0],m.glass);
  for (let i=-4;i<=4;i++) {
    rim.box(i > 2 ? "#ff3f40" : accent,[i*0.019,0.043,0.067],[0.013,0.01,0.008],[0.47,0,0],m.bright);
  }
  for (const s of [-1,1]) {
    glove(rim,m,trim,s);
    rim.rod("#535a6c",[s*0.136,-0.004,-0.018],[s*0.08,-0.151,-0.078],0.017,m.metal,8);
    rim.rod(trim,[s*0.153,-0.012,0.01],[s*0.153,-0.021,0.033],0.018,m.bright,10);
  }
  rim.rod("#ffdc59",[-0.024,0.176,0.09],[0.024,0.176,0.09],0.025,m.bright);
  const group = rim.group();
  group.position.copy(hub);
  return group;
}

// Model each sleeve along a unit Y axis. Only its length changes when
// the hands move. Neither the cuff nor the glove inherits that scaling.
function forearm(m: Finish, trim: string, paint: string) {
  const sleeve = new Parts(m.rubber);
  const rings = [[0,0.076],[0.141,0.104],[0.442,0.096],[0.637,0.083],[0.829,0.074],[1,0.063]];
  sleeve.add(loft(rings.map(([y,r]) => Array.from({length:14},(_,i): XYZ => {
    const a = i*Math.PI/7;
    return [r*Math.cos(a),y,r*Math.sin(a)];
  }))),black);
  sleeve.rod(paint,[0,0.171,0],[0,0.42,0],0.102);
  sleeve.rod(trim,[0,0.595,0],[0,0.671,0],0.087);
  for (const y of [0.466,0.523,0.735]) sleeve.rod("#373c4e",[0,y,0],[0,y+0.03,0],0.123-y*0.056);
  return sleeve.group();
}

export function driverRig(m: Finish, paint: string, trim: string, accent: string) {
  const group = new Group();
  const wheel = steeringWheel(m,trim,accent);
  const sleeve = forearm(m,trim,paint);
  group.add(wheel);
  const arms = [-1,1].map(s => {
    const arm = s < 0 ? sleeve : sleeve.clone();
    arm.position.set(0.397*s,0.83,-0.22);
    group.add(arm);
    return { arm, hand: new Vector3(...wrist(s)) };
  });
  const offset = new Vector3();
  function steer(turn: number) {
    wheel.quaternion.setFromAxisAngle(axis,-turn*0.376);
    for (const {arm,hand} of arms) {
      offset.copy(hand).applyQuaternion(wheel.quaternion).add(hub).sub(arm.position);
      arm.scale.y = offset.length();
      arm.quaternion.setFromUnitVectors(up,offset.normalize());
    }
  }
  steer(0);
  return { group, steer };
}
