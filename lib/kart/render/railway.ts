import { DodecahedronGeometry, Group, type Material } from "three";
import { Parts, randomSource, type XYZ } from "./geometry";
import { sides, type Scenery } from "./scenery";
import { loft } from "./sculpt";
import { crossingClear } from "./worlds/instances";

const iron = "#342f3c";
const red = "#ad381f";
const gold = "#ffb31f";
const rock = new DodecahedronGeometry();

function wagon({ lit, neon }: Scenery, cargo: Parts, index: number) {
  cargo.box(iron, [0, 0.994, 0], [9.32, 0.64, 3.68]);
  for (const x of [-3.53, -2.17, 2.17, 3.53]) {
    cargo.rod(iron, [x, 0.65, -1.64], [x, 0.65, 1.64], 0.646, lit, 10);
    cargo.rod("#9e7867", [x, 0.65, -1.71], [x, 0.65, 1.71], 0.34, lit, 8);
  }
  if (index === 0) {
    cargo.box(red, [0, 2.53, 0], [8.94, 2.68, 3.4]);
    cargo.box("#ffd767", [2.18, 4.39, 0], [3.93, 2.27, 3.51]);
    cargo.box("#15223b", [2.29, 4.54, 0], [3.92, 1.296, 3.56]);
    cargo.box(iron, [2.18, 5.68, 0], [4.35, 0.42, 3.84]);
    cargo.box(iron, [-1.95, 4.02, 0], [0.89, 1.98, 1.07]);
    cargo.box("#fffac6", [4.47, 2.51, 0], [0.145, 0.38, 2.89], undefined, neon);
    for (const x of [-3.7, -3.1, -2.5, -1.9]) {
      cargo.box(iron, [x, 2.98, 0], [0.294, 1.04, 3.445], [0,0,0.26]);
    }
  } else if (index % 3 === 1) {
    cargo.rod("#f8e4c7", [-4.27, 2.93, 0], [4.27, 2.93, 0], 1.617, lit, 18);
    for (const s of sides) {
      cargo.rod(red, [s*2.33, 2.93, 0], [s*2.92, 2.93, 0], 1.628, lit, 18);
    }
    cargo.box("#423434", [0,4.68,0], [1.33,0.39,0.92]);
  } else {
    cargo.box(index%2 ? red : "#235267", [0,2.97,0], [8.893,3.41,3.426]);
    for (let i = -4; i <= 4; i++) cargo.box(iron, [i,3.01,0], [0.16,3.23,3.52]);
    cargo.box(gold, [0,4.6,0], [8.907,0.218,3.604]);
  }
  cargo.box("#ffe37c", [0,1.47,0], [9.022,0.132,3.594], undefined, neon);
}

export function railway(world: Scenery) {
  const { track, root, animations, lit, neon } = world;
  const p = track.at(95);
  const bridge = new Parts(lit);
  bridge.root.makeTranslation(p.x, p.y + 13.3, p.z);
  bridge.box(iron, [0,-0.26,0], [116,0.719,5.24]);
  for (const s of sides) {
    for (let k = 0; k < 7; k++) {
      const height = 7.68 + k * 0.6;
      bridge.add(rock, k%2 ? "#e37b3c" : "#ac4732", [s*(56+k),k*8.6-26,0], [21,height,16], [0,0.17*k,0]);
    }
    for (const x of [15*s,32*s]) {
      for (const j of sides) bridge.box(red,[x,-16,j*2.13], [1.14,31,1.15],[0,0,j*0.08]);
      for (let i = 0; i < 3; i++) {
        bridge.box(iron,[x,-4-i*6.31,0], [4.61,0.51,4.91]);
        for (const j of sides) bridge.box(red,[x,-7-i*6.31,j*1.79], [0.6,7.352,0.594],[0,0,j*0.58]);
      }
    }
    bridge.box(red,[0,-2.55,s*2.43],[106,0.42,0.52]);
    for (let i = -10; i <= 10; i++) {
      bridge.box(red,[i*4.34,-1.41,s*2.45],[0.43,4.96,0.466],[0,0,i%2 ? 1.118 : -1.118]);
    }
    bridge.box(gold,[0,-0.417,s*2.656],[93,0.205,0.06],undefined,neon);
    bridge.rod(iron,[-45,0,s*1.37],[45,0,s*1.37],0.16,lit,6);
  }
  bridge.finish(root);
  const train = new Group();
  train.position.set(p.x, p.y + 13.3, p.z);
  for (let i = 0; i < 3; i++) {
    const cars = new Parts(lit, true);
    for (let j = 0; j < 4; j++) {
      cars.root.makeTranslation((1.5 - j) * 9.58, 0, 0);
      wagon(world, cars, i * 4 + j);
    }
    train.add(cars.group());
  }
  root.add(train);
  animations.push(time => {
    train.children.forEach((node, i) => { node.position.x = (time * 14 - i * 38.32 + 126) % 114.96 - 57.48; });
  });
}

// Sweep three eroded shelves across the same opening. The lower one
// reaches down into both buttresses while the sunlit cap stays almost flat.
function span(width: number, height: number, phase: number, layer: number) {
  const shape = loft(Array.from({ length: 23 }, (_, i) => {
    const u = i / 11 - 1;
    const foot = Math.abs(u) ** 3;
    const y = height + 2.85 * layer - foot * (11.4 - 4.5 * layer) + Math.sin(u * 5 + phase) * .69;
    const z = Math.cos(u * 3 + phase) * 1.42;
    const thickness = (2.5 - layer * .5) * (1 + foot * 1.56 + .17 * Math.cos(i * 1.5 + phase));
    return Array.from({ length: 10 }, (_, j): XYZ => {
      const a = j * Math.PI / 5;
      const r = 1 + .12 * Math.sin(3 * a + phase + i * .7);
      return [u * width, y + Math.sin(a) * thickness * r, z + Math.cos(a) * (5.5 + foot * 2.2) * r];
    });
  }));
  const { uv, position } = shape.attributes;
  for (let i = 0; i < uv.count; i++) uv.setXY(i, .5 + position.getX(i) / (2 * width), (position.getY(i) + 8) / 37);
  return shape;
}

export function arches({ track, parts, root }: Scenery, stone: Material) {
  const random = randomSource(284);
  for (const at of [0.055, 0.183, 0.311, 0.393, 0.455, 0.577, 0.695, 0.843, 0.966]) {
    if (!crossingClear(track, track.length * at)) continue;
    const p = track.at(track.length * at);
    parts.root.makeRotationY(-p.heading).setPosition(p.x, p.y, p.z);
    const foot = p.width + 10.3;
    const height = 16.7 + random() * 5.8, phase = random() * Math.PI * 2;
    for (const s of sides) {
      const h = height + 3 + random() * 6;
      for (let i = 0; i < 8; i++) {
        const size = 7.8 - .49 * i + .43 * Math.sin(phase + i);
        const y = (h + 17) * (i + .5) / 8 - 17;
        parts.add(rock, i % 2 ? "#c95b2f" : "#db763d",
          [s * (foot + .89 * Math.cos(i * .67 + phase)), y, Math.sin(i + phase)],
          [size, (h + 17) * .114, size * 1.48], [.06, .31 * i, .065 * s], stone);
      }
    }
    for (const [layer, tint] of ["#b44d31", "#df7239", "#ffb567"].entries()) {
      parts.add(span(foot, height, phase, layer), tint, undefined, undefined, undefined, stone);
    }
  }
  parts.finish(root);
}
