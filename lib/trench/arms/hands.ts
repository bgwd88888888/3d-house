import type { Material } from "three";
import { Parts } from "./parts";

// Left hand wrapped under the wooden fore-end, with a gauntlet tucked into the cuff.
export function supportHand(material: Material) {
  const hand = new Parts();
  hand.oval("leather", -11, -38, 3, 84, 62, 110, -.28, -.18);
  hand.oval("hide", -35, -19, 22, 45, 58, 80, -.22, .58);
  hand.oval("leather", -31, -2, -8, 27, 33, 85, 0, .43);
  hand.oval("hide", -29, 7, -35, 25, 25, 45, 0, .18);
  hand.oval("leather", -33, 7, -36, 20, 26, 30, 0, .12);
  hand.oval("leather", -39, -15, 24, 41, 54, 69, -.29, .53);
  for (let i = 0; i < 4; i++) {
    const z = 30 - i * 21;
    const lift = i === 0 ? -6 : 0;
    hand.oval("leather", 25, -29 + lift, z, 29, 42, 23, -.36);
    hand.oval("hide", 30, -10 + lift, z, 22, 38, 21, .19);
    hand.oval("leather", 25, 1 + lift, z, 20, 26, 19, .52);
  }
  const cuff = hand.mesh(material);
  const sleeve = new Parts();
  sleeve.turned("sleeve", 0, 0, 0, [
    [0, -580], [74, -580], [69, -349], [75, -273], [68, -268], [64, -220], [68, -182], [59, -136], [61, -131],
    [54, -118], [62, -101], [54, -87], [54, -74], [50, -59], [47, -16], [38, -14], [0, -14],
  ]);
  sleeve.turned("leather", 0, 0, 0, [[43, -40], [39, -10], [36, 2], [30, 28], [0, 30]]);
  sleeve.turned("cuff", 0, 0, 0, [[53, -67], [55, -65], [50, -20], [49, -13], [40, -12]]);
  sleeve.ring("sleeve", 0, 0, 18, 49, 1.3);
  sleeve.ring("stitch", 0, 0, 22, 49, .65);
  sleeve.block("sleeve", 1, 51, 42, 40, 8, 41, 3, -.1);
  sleeve.screw(0, 55, 43, 7);
  const arm = sleeve.mesh(material);
  arm.position.set(-34, -47, 35);
  arm.rotation.set(.43, -.82, .16);
  cuff.add(arm);
  return cuff;
}

export function triggerHand(g: Parts) {
  g.oval("leather", 19, -88, 93, 94, 100, 87, -.13, .12);
  g.oval("hide", 9, -80, 122, 84, 69, 43, .15);
  g.oval("leather", -18, -61, 94, 41, 44, 77, 0, .35);
  g.oval("hide", -29, -58, 60, 29, 35, 39);
  g.oval("leather", 55, -122, 128, 94, 94, 107, -.44, .45);
  g.oval("sleeve", 89, -178, 150, 157, 187, 148, .45);
  for (let i = 0; i < 4; i++) {
    const y = -54 - i * 19;
    g.oval("leather", 30, y, 68, 26, 24, 53, 0, .06);
    g.oval("hide", -12, y, 50, 46, 22, 23);
  }
}
