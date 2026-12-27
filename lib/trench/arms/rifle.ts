import type { Material } from "three";
import { clamp } from "../battle/rules";
import { supportHand } from "./hands";
import type { ArmState } from "./index";
import { Parts } from "./parts";

function furniture(g: Parts) {
  g.stock([
    [195, 24, -102, -18], [134, 23, -85, -19], [112, 20, -75, -24],
    [95, 18, -60, -25], [60, 18, -44, -13], [23, 20, -38, -5],
    [-34, 23, -41, 3], [-151, 24, -44, 3], [-199, 23, -41, 4],
    [-248, 22, -32, 0], [-346, 21, -29, 1], [-497, 20, -26, 1],
    [-530, 19, -25, 0], [-663, 18, -24, -1], [-679, 16, -22, -2], [-680, .5, -13, -12],
  ]);
  g.block("stain", 0, 1, -399, 35, 23, 259, 10);
  for (const z of [-509, -648]) {
    g.block("iron", 0, -6, z, 42, 45, 21, 7);
    g.block("bolt", 0, -6, z + 9, 42.5, 45.5, 3, 1);
    g.screw(-21, -7, z, 4, "x");
  }
  g.drum("steel", 0, 0, -473, 13, 558, "z", 28, 9);
  g.drum("iron", 0, -15, -667, 4, 94);
  g.block("steel", 0, -41, -116, 29, 15, 117, 4);
  g.block("iron", 0, -57, -29, 15, 7, 68, 3);
  g.block("iron", 0, -49, 0, 13, 25, 7, 2, -.23);
  g.block("iron", 0, -48, -60, 15, 25, 8, 2, .18);
  g.block("bolt", 0, -40, -26, 8, 24, 7, 2, -.29);
  g.block("steel", 0, -3, -115, 37, 16, 195, 4);
  g.drum("steel", 0, 1, -185, 18, 58);
  g.drum("iron", 0, 1, -48, 17, 47);
  g.screw(0, 19, -167, 4);
  for (const side of [-1, 1]) {
    g.screw(side * 23, -16, -173, 6, "x");
    g.block("iron", side * 16, 4, -109, 5, 9, 112, 1);
    g.block("bolt", side * 15, 8, -107, 3, 2, 107);
  }
}

function sights(g: Parts) {
  g.drum("steel", 0, 0, -724, 12, 26);
  g.block("iron", 0, 14, -724, 12, 12, 17, 2);
  g.block("bolt", 0, 23, -724, 4, 10, 9, 1);
  g.ring("iron", 0, 24, -724, 10, 1.9);
  g.block("steel", 0, 13, -268, 29, 14, 107, 2);
  g.block("iron", 0, 20, -268, 20, 7, 96, 1);
  g.drum("steel", 0, 22, -260, 6, 33, "x");
  for (let i = 0; i < 10; i++) {
    g.block("nickel", 0, 23.8, -227 - i * 7, i % 2 ? 6 : 12, .6, 1.2);
  }
  for (const side of [-1, 1]) {
    g.block("steel", side * 8, 25, -223, 10, 7, 11, 1);
    g.screw(side * 16, 22, -260, 4, "x");
  }
}

function scope(g: Parts) {
  for (const z of [-55, -178]) {
    g.block("iron", 0, 24, z, 29, 23, 32, 3);
    g.block("steel", 0, 32, z, 38, 7, 29, 2);
    g.drum("steel", 0, 52, z, 22, 22);
    g.drum("iron", 0, 52, z, 23, 13);
    for (const side of [-1, 1]) g.screw(side * 15, 26, z, 5, "x");
  }
  g.turned("iron", 0, 52, 0, [
    [21, -29], [26, -29], [27, -26], [27, 2], [26, 4], [25, 22], [18, 40],
    [17, 42], [17, 215], [27, 254], [28, 260], [28, 307], [25, 309], [23, 309],
  ], 48);
  g.drum("glass", 0, 52, 25, 22, 5, "z", 48);
  g.ring("black", 0, 52, 28, 22, 2.6);
  g.ring("bolt", 0, 52, 26, 26, 1.2);
  for (const z of [11, 15, 19, 23, -262, -300]) g.ring("steel", 0, 52, z, 27, 1.2);
  g.drum("steel", 0, 52, -115, 21, 39);
  for (const axis of ["x", "y"] as const) {
    const x = axis === "x" ? 1 : 0, y = 1 - x;
    g.drum("iron", x * 24, 52 + y * 24, -115, 14, 17, axis);
    g.drum("steel", x * 31, 52 + y * 31, -115, 18, 13, axis);
    g.screw(x * 38, 52 + y * 38, -115, 10, axis);
    for (let i = 0; i < 24; i++) {
      const angle = (i * Math.PI) / 12, r = Math.sin(angle) * 18;
      g.drum(i % 4 ? "iron" : "nickel", x * 31 + y * r, 52 + y * 31 + x * r, -115 + 18 * Math.cos(angle), 1, 9, axis, 6);
    }
  }
}

function action(material: Material) {
  const g = new Parts();
  g.drum("nickel", 0, 2, -92, 12, 151);
  g.drum("bolt", 0, 2, -12, 14, 40);
  g.drum("iron", 0, 2, 12, 15, 13, "z", 12);
  g.drum("steel", 0, 2, 20, 11, 12);
  g.screw(0, 2, 26, 7, "z");
  g.block("iron", 10, 12, 15, 29, 6, 10, 2);
  g.drum("bolt", 21, 1, -8, 8, 34, "x");
  g.oval("bolt", 42, -10, -6, 16, 46, 16, .39);
  g.oval("steel", 50, -32, -6, 29, 29, 29);
  return g.mesh(material);
}

export function rifle(material: Material, scoped: boolean) {
  const g = new Parts();
  furniture(g);
  sights(g);
  if (scoped) scope(g);
  const root = g.mesh(material);
  const hand = supportHand(material), bolt = action(material);
  const rounds = new Parts();
  for (let i = 0; i < 5; i++) rounds.round(0, 13 * i);
  rounds.block("bolt", 0, 26, 37, 17, 67, 5, 1);
  const clip = rounds.mesh(material);
  clip.rotation.z = scoped ? 1.17 : 0;
  root.add(hand, bolt, clip);
  return {
    root, distance: 755, sight: scoped ? 52 : 28,
    animate({ reload }: ArmState, elapsed: number) {
      const cycle = Math.max(
        Math.sin(Math.PI * reload),
        Math.sin(Math.PI * clamp((elapsed - .06) / (scoped ? .8 : .45))),
      );
      bolt.rotation.z = Math.min(1, cycle * 2.4) * 1.14;
      bolt.position.z = 95 * clamp(cycle * 2.4 - .8);
      const lift = Math.sin(Math.PI * clamp(reload / .76));
      const reach = Math.sin(Math.PI * clamp((reload - .11) / .79));
      const push = clamp((reload - .41) / .23);
      const offset = 139 * Math.pow(1 - reach, 2);
      clip.visible = reload > .29 && reload < .65;
      clip.position.set(scoped ? -37 + 31 * push - offset : -offset, scoped ? 30 - push * 26 : 47 - push * 75, -107);
      hand.position.set(-4 - 80 * lift + (scoped ? -4 : 22) * reach, 111 * lift, -367 + 255 * reach);
      hand.rotation.set(-.28 * lift, -.51 * lift, -.16 * lift);
    },
  };
}
