import { Matrix4, Vector3, type Material } from "three";
import { roadPosition } from "../../track";
import { panel } from "../coachwork";
import type { Parts } from "../geometry";
import { align } from "../road";
import { quad, sides, type Scenery } from "../scenery";
import { crossingClear, instances } from "../worlds/instances";
import type { paperLamps } from "./lanterns";
import { roof, storefrontPaint, wall } from "./storefront";

const cedar = "#461f2c", crimson = "#c8342a", gold = "#f9a854", tile = "#20213f";
const pi = Math.PI;

function lodge(p: Parts, skin: Material, stories: number) {
  p.box("#38324a", [0,-10,0], [12,22,13]);
  for (let k = 0; k < stories; k++) {
    const y = k * 4.52;
    for (const s of sides) {
      const shade = k === 0 ? "#ffdec2" : k === 1 ? "#d8bcb7" : "#ffc88e";
      p.add(wall, shade, [s * 6, y + 2.03, 0], [12.8,4.06,1], [0,s * pi / 2,0], skin);
      p.add(wall, s === 1 ? shade : "#ce9491", [0,y + 2.03,s * 6.4], [12,4.06,1], [0,s > 0 ? 0 : pi,0], skin);
      p.add(roof, "#fff1dc", [0,y + 4,0], undefined, [0,s > 0 ? 0 : pi,0], skin);
      p.box(cedar, [s * 6.77,y + 3.8,0], [1.6,.32,14.28]);
      p.box(crimson, [s * 7.69,y + 3.9,0], [.27,.22,11.85]);
      for (const end of sides) {
        p.box(crimson, [s * 7.69,y + 4.18,6.76 * end], [.27,.22,2.31], [-end * .31,0,0]);
        p.box(cedar, [s * 5.96,y + 2,end * 6.37], [.36,4.36,.36]);
      }
      panel(p, cedar, [[-6.39,y + 3.95,s * 6.68],[0,y + 5.51,s * 6.68],[6.39,y + 3.95,s * 6.68]]);
      p.rod(gold, [0,y + 5.44,s * 6.86], [s * 7.64,y + 4.69,s * 7.74], .073, undefined, 5);
    }
    if (k) {
      p.box(cedar, [-6.67,y + .08,0], [1.38,.18,12.9]);
      p.box(crimson, [-7.23,y + .93,0], [.18,.16,12.97]);
      for (let j = -5; j <= 5; j++) p.box(cedar, [-7.23,y + .52,j * 1.24], [.11,.93,.11]);
    }
  }
  const top = stories * 4.52 + 1.08;
  p.rod(tile, [0,top,-7.1], [0,top,7.1], .25, undefined, 7);
  for (const s of sides) {
    p.rod(gold, [0,top,s * 6.8], [0,top + .67,s * 7.48], .14, undefined, 6);
    p.box(crimson, [-6.88,2.95,s * 4.93], [.12,1.17,1.61]);
    p.box(gold, [-6.96,2.94,s * 4.93], [.043,.59,.59], [.785,0,0]);
  }
}

function canopy(p: Parts) {
  for (const side of sides) {
    p.box(cedar, [side * 10,4.71,0], [.32,12.35,.35]);
    p.box(gold, [side * 10,10.59,0], [.37,.16,.41]);
  }
  for (let i = -5; i < 5; i++) {
    p.rod(cedar, [i * 2, 9 + .062 * i * i, 0], [i * 2 + 2, 9 + .062 * (i + 1) ** 2, 0], .052, undefined, 5);
  }
}

export function lanternStreet(world: Scenery, { hang, glow }: ReturnType<typeof paperLamps>) {
  const { track } = world;
  const skin = storefrontPaint();
  const houses = [2, 3].map(count => instances(world, p => lodge(p, skin, count), 275));
  const chain = instances(world, canopy, 194);
  const post = instances(world, p => {
    p.box(cedar, [0,2,0], [.34,6.4,.34]);
    p.box(crimson, [-.64,4.97,0], [2.18,.24,.31]);
    p.rod(cedar, [0,3.73,0], [-.94,4.91,0], .094, undefined, 5);
    for (const y of [1.42,4.45,5.24]) p.box(gold, [0,y,0], [.4,.096,.4]);
    p.add(quad, "#ffac60", [-3.46,.083,0], [5.78,7.62,1], [-pi / 2,0,0], glow);
  }, 182);
  const last = new Vector3(Infinity, 0, 0);
  for (let d = 62; d < track.length - 60; d += 21) {
    if (track.inTunnel(d) || track.onBridge(d) || Math.sin(d / 116) < -.15 || track.cuts.some(c => c.opening(d))) continue;
    const p = track.at(d);
    const overhead = d % 126 < 21 && crossingClear(track, d);
    if (overhead) {
      const frame = align(p).scale(new Vector3((p.width + 1.89) / 10, 1, 1));
      chain(frame);
      for (let i = -4; i <= 4; i++) hang(frame, 2 * i, 9 + .062 * i * i, 0, i % 2 ? .68 : .9);
    }
    for (const s of sides) {
      if (track.nearFork(d, s)) continue;
      const side = new Matrix4().makeRotationY(s > 0 ? 0 : pi);
      if (!overhead) {
        // On a banked corner the top of the pole leans toward the road.
        const setback = 2.53 + Math.max(0, p.bank * s) * 4.97;
        const frame = align(p, s * (p.width + setback)).multiply(side);
        post(frame);
        hang(frame, -1.36, 4.88, 0);
      }
      if (s !== Math.sign(Math.sin(d / 244))) continue;
      const x = s * (p.width + 16.83), anchor = roadPosition(p, x);
      if (anchor.distanceToSquared(last) < 17 ** 2) continue;
      const house = align({ ...p, grade: 0, bank: 0 }, x).multiply(side);
      if (!houses[Number(Math.cos(d) > 0)].outside(house)) continue;
      last.copy(anchor);
      for (const end of sides) hang(house, -7.12, 3.74, end * 3.46, .93);
    }
  }
}
