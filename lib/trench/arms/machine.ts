import type { Material } from "three";
import { supportHand, triggerHand } from "./hands";
import type { ArmState } from "./index";
import { Parts } from "./parts";

function jacket(g: Parts) {
  g.drum("iron", 0, 0, -626, 28, 500, "z", 40);
  for (let i = 0; i < 11; i++) {
    const z = -430 - i * 38;
    for (const side of [-1, 1]) {
      g.drum("black", side * 27, 0, z, 9.5, 3, "x", 14);
      g.drum("black", 0, side * 27, z - 16, 9.5, 3, "y", 14);
    }
  }
  for (const z of [-396, -833, -855]) {
    g.drum("steel", 0, 0, z, 32, 13);
    g.ring("bolt", 0, 0, z + 6, 31, 1.2);
  }
  g.drum("steel", 0, 0, -880, 27, 40, "z", 24, 22);
  g.drum("iron", 0, 0, -905, 24, 27);
  g.drum("bolt", 0, 0, -921, 23, 8);
  g.block("steel", 0, 29, -844, 32, 14, 34, 2);
  g.block("iron", 0, 49, -844, 5, 31, 9, 1);
  for (const side of [-1, 1]) g.block("iron", side * 12, 52, -844, 3, 35, 25, 1);
}

function receiver(g: Parts) {
  g.block("iron", 0, -6, -189, 73, 92, 380, 4);
  g.block("steel", 0, -16, -394, 80, 79, 39, 4);
  g.block("black", 0, 26, -126, 76, 5, 219, 1);
  g.block("steel", 0, 39, -76, 79, 13, 134, 2);
  g.block("steel", 0, -6, -4, 86, 105, 24, 3);
  g.block("black", 0, 9, 8, 72, 59, 5, 2);
  g.drum("steel", 0, 4, 15, 24, 20);
  g.ring("bolt", 0, 4, 24, 20, 2);
  g.drum("iron", 0, 4, 26, 17, 5, "z", 8);
  g.screw(0, 4, 29, 7, "z");
  g.block("iron", 0, -63, 53, 36, 135, 45, 5, .33);
  g.block("walnut", 0, -64, 61, 41, 92, 47, 7, .33);
  for (const side of [-1, 1]) {
    g.block("steel", side * 36, -11, -190, 6, 77, 359, 2);
    g.block("iron", side * 39, -40, -184, 4, 13, 350, 1);
    g.block("iron", side * 40, 14, -96, 5, 10, 121, 1);
    for (let i = 0; i < 7; i++) g.screw(40 * side, -28, -33 - i * 53, 4, "x");
    for (let i = 0; i < 3; i++) g.screw(40 * side, 13, -31 - i * 56, 3, "x");
    g.screw(30 * side, 33, 8, 5, "z");
    g.block("bolt", side * 13, 44, -85, 5, 8, 86, 1.5);
  }
  // Folding rear ladder sight.
  g.block("black", 0, 46, -91, 21, 4, 99, 1);
  g.drum("steel", 0, 50, -50, 7, 53, "x");
  for (let i = 0; i < 10; i++) {
    g.block("nickel", 0, 48.2, -61 - i * 7, i % 2 ? 7 : 13, .6, .9);
  }
  for (const side of [-1, 1]) {
    g.block("steel", 11 * side, 55, -116, 10, 14, 14, 2);
    g.screw(27 * side, 46, -53, 4);
  }
  g.drum("bolt", 25, 56, -116, 8, 17, "x", 12);
  g.block("black", -39, 13, -273, 11, 28, 96, 2);
  g.block("steel", -57, -1, -273, 46, 9, 103, 1);
  g.block("walnut", 0, -42, -444, 55, 52, 148, 13);
  for (const z of [-390, -495]) g.block("iron", 0, -39, z, 60, 58, 12, 4);
}

function feedCover(material: Material) {
  const g = new Parts();
  g.block("black", 0, -10, 112, 80, 9, 222, 2);
  g.block("steel", 0, 1, 110, 83, 20, 221, 3);
  g.block("iron", 0, 9, 74, 69, 8, 118, 3);
  g.block("black", 0, 11, 74, 52, 6, 108, 2);
  g.block("steel", 0, 13, 74, 48, 5, 104, 2);
  g.drum("black", 0, 15.6, 74, 15, .5, "y");
  g.drum("bolt", 0, 15.9, 74, 13.9, .35, "y");
  g.drum("iron", 0, 16.1, 74, 12.9, .3, "y");
  for (const offset of [-4, 4]) g.drum("bolt", offset, 16.3, 77, 4.1, .3, "y", 6);
  g.drum("bolt", 0, 16.3, 70, 4.1, .3, "y", 6);
  g.drum("bolt", 0, 1, 0, 12, 92, "x");
  for (const side of [-1, 1]) {
    for (const z of [17, 145, 208]) g.screw(side * 31, 12, z, 4);
    g.drum("iron", side * 21, 1, 0, 13, 11, "x");
    g.block("iron", side * 34, -1, 224, 16, 26, 23, 3);
  }
  g.block("iron", 0, 12, 172, 40, 4, 37, 1);
  g.drum("steel", 0, 17, 172, 12, 8, "y");
  g.screw(0, 21, 172, 6);
  const cover = g.mesh(material);
  cover.position.set(0, 39, -373);
  return cover;
}

const visibleRounds = 18;

function cartridgeBelt(material: Material) {
  const g = new Parts();
  for (let i = 0; i < visibleRounds; i++) {
    const x = -30 - i * 15;
    const y = 12 - Math.max(0, i - 4) ** 1.75 * 1.35;
    g.round(x, y);
    g.block("leather", x - 4, y, 6, 19, 6, 29);
    for (const z of [-5, 17]) g.drum("iron", x, y, z, 7.6, 9, "z", 12);
  }
  return g.mesh(material);
}

export function machineGun(material: Material) {
  const g = new Parts();
  receiver(g);
  jacket(g);
  triggerHand(g);
  const root = g.mesh(material);
  const belt = cartridgeBelt(material), cover = feedCover(material), hand = supportHand(material);
  const vertices = belt.geometry.getAttribute("position").count / visibleRounds;
  const lever = new Parts();
  lever.drum("bolt", 50, -5, 0, 8, 35, "x");
  lever.drum("iron", 74, -5, 0, 13, 32, "x");
  const handle = lever.mesh(material);
  root.add(belt, cover, hand, handle);
  return {
    root, distance: 925, sight: 64,
    animate({ reload, kick, ammo }: ArmState) {
      const open = Math.sin(Math.PI * Math.min(1, reload / .81));
      cover.rotation.x = -open * 1.23;
      belt.position.set(kick * 11 - open * 28, open * 16, -273);
      belt.visible = (ammo > 0 || reload > .42) && (reload < .2 || reload > .42);
      belt.geometry.setDrawRange(0, vertices * (reload > .42 ? visibleRounds : Math.min(visibleRounds, ammo)));
      handle.position.z = -185 + kick * 71 + 105 * Math.sin(Math.PI * Math.max(0, (reload - .74) / .26));
      hand.position.set(-5 - 92 * open, -27 + 101 * open, -441 + 168 * open);
      hand.rotation.set(-.45 * open, -.52 * open, .14 * open);
    },
  };
}
