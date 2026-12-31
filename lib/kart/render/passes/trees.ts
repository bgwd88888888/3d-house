import { ConeGeometry, CylinderGeometry, IcosahedronGeometry, OctahedronGeometry, Quaternion, Vector3, type Material } from "three";
import type { Parts, XYZ } from "../geometry";
import { align } from "../road";
import { quad, type Scenery } from "../scenery";
import { instances, placement } from "../worlds/instances";
import { leafSpray, woodland } from "./foliage";

const stem = woodland(new CylinderGeometry(.56, 1, 1, 6, 1, true), 0);
const twig = woodland(new CylinderGeometry(.48, 1, 1, 4, 1, true), 0);
const crown = woodland(new IcosahedronGeometry(), 1);
const distantCrown = woodland(new OctahedronGeometry(), 1);
const up = new Vector3(0, 1, 0);

function limb(p: Parts, a: XYZ, b: XYZ, r: number) {
  const axis = new Vector3(...b).sub(new Vector3(...a));
  const mid = new Vector3(...b).lerp(new Vector3(...a), .5);
  p.add(r > .25 ? stem : twig, r > .25 ? "#59312e" : "#6a3f2d", mid.toArray(), [r, axis.length(), r],
    new Quaternion().setFromUnitVectors(up, axis.normalize()));
}

function maple(p: Parts, amber: boolean, leaves?: Material) {
  const shade = amber ? ["#b14912", "#ef7710", "#ffb712", "#ffda43"] : ["#881421", "#d22713", "#ff4919", "#ff842e"];
  const fork: XYZ = [.38, 3.25, -.22];
  if (leaves) {
    limb(p, [-.35,-9,.23], fork, .64);
    limb(p, fork, [-.42,6.34,.26], .4);
    limb(p, [-.42,6.34,.26], [.28,10.75,.7], .24);
  } else limb(p, [-.35,-9,.23], [0,8.4,0], .64);
  for (let j = 0; j < 6; j++) {
    const a = j * 2.4, u = Math.sin(a), v = Math.cos(a);
    const r = 3.08 - .12 * j, y = 5.95 + .85 * j;
    const branch: XYZ = [u * 1.83, y - 1.64, v * 1.83];
    const tip: XYZ = [u * r, y, v * r];
    const joint: XYZ = j < 3 ? fork : [-.42, 6.34, .26];
    if (!leaves) {
      if (j < 3) limb(p, [0,3.25,0], tip, .22);
      p.add(distantCrown, shade[1 + j % 3], [tip[0],y + .49,tip[2]], [2.91,2.05,2.49], [.11,a,.16]);
      continue;
    }
    limb(p, joint, branch, .22);
    limb(p, branch, tip, .143);
    limb(p, branch, [u * 2.4 + v, y + .27, v * 2.4 - u], .097);
    p.add(crown, shade[j % 2], tip, [2.17, 1.12, 1.98], [.21, a, -.13]);
    p.add(crown, shade[1 + j % 3], [u * r + v * .72, y + 1, v * r - u * .72], [1.88, 1.28, 1.74], [-.15, a, .23]);
    p.add(quad, shade[j % 2 + 1], [u * r, y - .73, v * r], [5.25, 4.63, 1], [-1.42, .3, a], leaves);
    for (const s of [-1, 1]) {
      const angle = a + .32 * s;
      p.add(quad, shade[j % 2 + 2], [Math.sin(angle) * (r + 1.48), y + .46 + .28 * s, Math.cos(angle) * (r + 1.48)],
        [3.73, 2.76, 1], new Quaternion().setFromUnitVectors(new Vector3(0, 0, 1),
          new Vector3(Math.sin(angle), .35 * s, Math.cos(angle)).normalize()), leaves);
    }
  }
  p.add(leaves ? crown : distantCrown, shade[2], [.2, 10.62, -.16], [2.69, 1.94, 2.44]);
  if (leaves) p.add(quad, shade[3], [.16, 11.82, .79], [4.3, 2.73, 1], [-1.09, .55, .22], leaves);
}

// Sag the tips between boughs and overhang the dark needles with a narrower
// irregular layer of powder. The undersides stay visible from the road.
function skirt(snow: boolean, detailed: boolean) {
  const geo = new ConeGeometry(1, 1, detailed ? 14 : 8, detailed && snow ? 2 : 1, snow || !detailed);
  const { position } = geo.attributes;
  for (let i = 0; i < position.count; i++) {
    const x = position.getX(i), y = position.getY(i), z = position.getZ(i);
    if (y > .1 || (!x && !z)) continue;
    const a = Math.atan2(z, x);
    const needle = .13 * Math.sin(7 * a) + .063 * Math.cos(4 * a);
    const spread = (y < -.3 ? 1 : .83) + needle;
    position.setXYZ(i, x * spread, y - .61 * needle, z * spread);
  }
  geo.computeVertexNormals();
  return woodland(geo, snow ? 3 : 2);
}

function spruce(p: Parts, snow: boolean, detailed: boolean) {
  const needles = skirt(false, detailed), powder = snow && skirt(true, detailed);
  limb(p, [0,-9,0], [0,14,0], .51);
  for (let i = 0; i < 6; i++) {
    const w = 3.42 - i * .43, h = 4.38 - i * .34, y = 4.58 + i * 1.94;
    const turn: XYZ = [0, i * 1.07, .033 * Math.sin(i * 4.8)];
    p.add(needles, snow ? "#55979e" : "#7fa2ac", [0,y,0], [w,h,w], turn);
    if (powder) p.add(powder, i < 2 ? "#cee9ff" : "#ffffff", [0,y + .62,0], [w * .95, h, w * .95], turn);
  }
}

export function passTrees(world: Scenery, surface: Material) {
  const leaves = world.id === "maple" && leafSpray();
  const transition = 109;
  const forms = (leaves ? [false, true] : [false]).map(amber => {
    const build = (detailed: boolean) => (p: Parts) => leaves ? maple(p, amber, detailed ? leaves : undefined) :
      spruce(p, world.id === "frost", detailed);
    const near = instances(world, build(true), transition, undefined, true, surface, 0);
    const far = instances(world, build(false), 349, undefined, false, surface, transition);
    return (pose: ReturnType<typeof placement>) => { near(pose); far(pose); };
  });
  if (leaves) {
    const litter = instances(world, p => {
      for (let j = 0; j < 4; j++) {
        p.add(quad, j % 2 ? "#ff992d" : "#df411c", [.24 * Math.sin(j * 5), .012 * j, .73 * j - 1.04],
          [.62 + j * .13, 1.39, 1], [-Math.PI / 2, 0, .23 * j], leaves);
      }
    }, 67);
    for (let d = 75; d < world.track.length - 55; d += 7.5) {
      const track = world.track, q = track.at(d);
      if (track.inTunnel(d) || track.onBridge(d) || track.nearFlight(d)) continue;
      if (Math.abs(q.bend) < .006 && Math.sin(d * .05) < .44) continue;
      const side = Math.sign(q.bend) || 1;
      if (!track.nearFork(d, side)) litter(align(q, side * (q.width - .69), .088));
    }
  }
  return (at: Vector3, size: number, turn: number) => {
    const place = forms.length > 1 && Math.sin(at.x * .29 + at.z * .37) > .23 ? forms[1] : forms[0];
    place(placement(at, turn, size));
  };
}
