import { CylinderGeometry, IcosahedronGeometry, Matrix4 } from "three";
import { roadPosition } from "../track";
import { crossingClear, instances } from "./worlds/instances";
import { align } from "./road";
import { sides, type Scenery } from "./scenery";

const pole = new CylinderGeometry(0.79, 1, 1, 12);
const globe = new IcosahedronGeometry(1, 1);
const cedar = "#301e2e", red = "#cf3221", slate = "#182438";

function lantern({ parts, neon }: Scenery, x: number, y: number, z: number) {
  parts.add(globe, "#ff4231", [x, y, z], [0.42, 0.68, 0.42], undefined, neon);
  parts.add(pole, "#ffbb5b", [x, y, z], [0.46, 0.48, 0.46], undefined, neon);
  for (const s of sides) parts.box(cedar, [x, y + s * 0.62, z], [0.54, 0.17, 0.54]);
}

function shrineGate(world: Scenery, d: number) {
  const { parts, track, neon } = world;
  const p = track.at(d);
  parts.root.copy(align(p));
  const span = p.width + 1;
  for (const s of sides) {
    const x = span * s;
    parts.add(pole, red, [x, 5.12, 0], [0.69, 12.4, 0.69], [0, 0, 0.053 * s]);
    parts.add(pole, slate, [x, 0.54, 0], [0.91, 2.24, 0.91]);
    parts.box(cedar, [x, 10.4, 0], [2.6, 0.73, 1.74]);
    parts.box(red, [x * 1.15, 11.53, 0], [6.3, 1.15, 1.5], [0, 0, s * 0.12]);
    parts.box(slate, [x * 1.15, 12.21, 0], [6.58, 0.4, 2.2], [0, 0, s * 0.12]);
    parts.rod("#efc673", [0, 6.85, 0.5], [x * 0.97, 8.2, 0.5], 0.117);
    for (let k = 1; k < 5; k++) parts.box("#fff5de", [k * x / 5, 6.47 + 0.27 * k, 0.51], [0.32, 0.87, 0.09], [0, 0, s * 0.25]);
    lantern(world, 0.75 * x, 7.23, 0);
  }
  parts.box(red, [0, 8.51, 0], [2.41 * span, 0.74, 0.72]);
  parts.box(red, [0, 11.17, 0], [2 * span, 1.15, 1.6]);
  parts.box(slate, [0, 11.85, 0], [1.98 * span, 0.38, 2.25]);
  parts.box("#ffa821", [0, 9.59, 0], [1.98, 2.83, 1.02]);
  parts.box(cedar, [0, 9.59, 0.56], [1.77, 2.61, 0.26]);
  parts.box("#ffdb75", [0, 9.59, 0.74], [0.74, 0.74, 0.1], [0, 0, 0.785], neon);
}

function skiLift(world: Scenery) {
  const { parts, track } = world;
  const car = instances(world,(p,n)=>{
    p.rod(slate,[0,20.5,0],[0,17.6,0],0.17);
    p.box("#e93826",[0,15.7,0],[4.47,4.28,3.71]);
    p.box("#1f3f62",[0,16.11,0],[4.62,2.22,3.86]);
    p.box("#ffee82",[0,14.59,0],[4.58,0.32,3.79],undefined,n);
    p.box("#f8fdff",[0,17.87,0],[4.78,0.49,4.03]);
    for (const k of [-1,0,1]) p.box("#e93826",[k*2.12,16.1,0],[0.17,2.23,3.94]);
    for (const s of sides) p.box("#81c6e9",[s*1.045,16.864,0],[1.736,0.344,3.925],[0,0,0.154],n);
  },369,(o,t,i)=>{
    const shift = 23.4*Math.sin(t*0.205+Math.floor(i/2)*1.573);
    o.position.x = (i%2 ? 1 : -1)*shift;
  });
  return (_: Scenery, d: number) => {
    const p = track.at(d);
    parts.root.copy(align(p));
    for (const s of sides) {
      const x = s * 29;
      parts.add(pole, "#304460", [x, -6, 0], [1.4, 53, 1.4]);
      parts.box("#597487", [x, 20.2, 0], [1.55, 0.78, 11]);
      for (const rail of sides) {
        const z = rail * 4.25;
        if (s>0) parts.rod(slate, [x, 20.5, z], [-x, 20.5, z], 0.084);
        parts.rod(slate, [x, 20.5, z], [x * 2.45, 22 + s * 9, z], 0.084);
      }
      car(parts.root.clone().multiply(new Matrix4().makeTranslation(0,0,s*4.25)),24);
    }
  };
}

function lodge(world: Scenery, d: number, side: number) {
  const { track, parts, random, neon, clear } = world;
  const p = track.at(d);
  const x = side * (p.width + 13.8);
  const anchor = roadPosition(p, x);
  if (!clear(anchor.x, anchor.z, 6)) return;
  parts.root.copy(align({ ...p, bank: 0, grade: 0 }, x));
  const stories = random() > 0.52 ? 2 : 3;
  parts.box("#333044", [0, -11, 0], [12, 24, 13]);
  for (let k = 0; k < stories; k++) {
    const y = k * 4.6;
    parts.box(cedar, [0, y + 2.25, 0], [12, 4.55, 12.8]);
    for (const sign of sides) {
      for (let j = -2; j <= 2; j++) {
        const light = random() < 0.16 ? "#725045" : random() < 0.55 ? "#ffad52" : "#ffe5ad";
        parts.box(light, [sign * 6.02, y + 2.36, j * 2.3], [0.12, 2.26, 1.94], undefined, neon);
        parts.box(light, [j * 2.27, y + 2.36, sign * 6.44], [1.74, 2.26, 0.09], undefined, neon);
      }
      parts.box(cedar, [sign * 6.15, y + 2.1, 0], [0.2, 0.151, 12.8]);
      parts.box(cedar, [0, y + 2.1, sign * 6.58], [12, 0.151, 0.2]);
      parts.box(slate, [sign * 3.88, y + 4.68, 0], [8.27, 0.57, 15.3], [0, 0, -sign * 0.23]);
      parts.box("#cf4441", [sign * 7.79, y + 3.66, 0], [0.25, 0.21, 15.2], undefined, neon);
    }
  }
  for (const s of sides) lantern(world, -side * 7.1, 3.05, s * 5.76);
}

export function landmarks(world: Scenery) {
  const { track, id, parts, root } = world;
  const gate = id === "frost" ? skiLift(world) : shrineGate;
  for (const f of [0.011, 0.102, 0.218, 0.414, 0.58, 0.695, 0.776, 0.962]) {
    const d = f * track.length;
    if (track.inTunnel(d) || !crossingClear(track,d)) continue;
    gate(world, d);
    if (id === "maple" && f === 0.102) for (const gap of [19, 38, 57]) if (crossingClear(track,d+gap)) gate(world, d + gap);
  }
  if (id === "lantern") {
    for (let d = 62; d < track.length - 60; d += 21) {
      if (track.inTunnel(d) || track.onBridge(d) || Math.sin(d / 116) < -0.15 || track.cut!.opening(d)) continue;
      const p = track.at(d);
      for (const s of sides) {
        parts.root.copy(align(p, s * (p.width + 2.38)));
        parts.box(cedar, [0, 2, 0], [0.34, 6.4, 0.34]);
        parts.box(red, [-s * 0.64, 4.97, 0], [2.18, 0.24, 0.31]);
        lantern(world, -s * 1.21, 4.14, 0);
        if (s === Math.sign(Math.sin(d / 244))) lodge(world, d, s);
      }
      if (d % 216 < 21) parts.finish(root);
    }
  }
  parts.finish(root);
  parts.root.identity();
}
