import { CylinderGeometry, DodecahedronGeometry, Group, Matrix4, TorusGeometry, Vector3 } from "three";
import { aquarium } from "./aquarium";
import { panel } from "./coachwork";
import { Parts } from "./geometry";
import { beachPalms } from "./worlds/canopy";
import { instances } from "./worlds/instances";
import { ribbon } from "./worlds/ribbon";
import { flock } from "./worlds/wildlife";
import { ocean } from "./water";
import { shoulderSite, stone } from "./rockyShoulder";
import { sides, type Scenery } from "./scenery";
import { shoreline } from "./shoreline";

const cloud = "#fff9e8";
const red = "#f63d2b";
const blue = "#1668d9";
const rock = new DodecahedronGeometry();
const candy = [red, "#ffcd29", blue, "#02c7c2", "#ff7f44", "#f4649a"];

function ferris({ parts, lit, neon, root, animations }: Scenery) {
  const wheel = new Parts(lit);
  const radius = 25;
  parts.root.makeRotationY(-0.67).setPosition(67, 30, -68);
  for (const s of sides) {
    wheel.add(new TorusGeometry(radius, 0.52, 6, 56), red, [0, 0, s * 1.53]);
    wheel.add(new TorusGeometry(radius - 2.35, 0.3, 6, 56), cloud, [0, 0, s * 1.53]);
    wheel.add(new TorusGeometry(9, 0.52, 6, 36), "#fdf369", [0, 0, s * 0.8], undefined, undefined, neon);
    parts.rod(cloud, [0, 0, s * 3.2], [s * 16, -36, s * 4], 1.25);
    parts.rod(red, [0, 0, s * 3.2], [-s * 16, -36, s * 4], 1.25);
  }
  wheel.rod(red, [0, 0, -3.8], [0, 0, 3.8], 3.7, undefined, 32);
  wheel.rod("#ffcd1a", [0, 0, 3.8], [0, 0, 4.15], 2.17, neon, 24);
  const cabins: Group[] = [];
  for (let i = 0; i < 20; i++) {
    const a = i * Math.PI / 10;
    const x = Math.sin(a) * radius, y = Math.cos(a) * radius;
    for (const s of sides) {
      wheel.rod(cloud, [0, 0, 0], [x, y, s * 1.5], 0.18);
      wheel.rod(red, [x, y, s * 1.5], [Math.sin(a + 0.314) * (radius - 2.35), Math.cos(a + 0.314) * (radius - 2.35), s * 1.5], 0.21);
    }
    const cabin = new Parts(lit);
    const color = candy[i % candy.length];
    cabin.box(color, [0, -2.97, 0], [3.42, 1.47, 3.19]);
    cabin.box("#17385f", [0, -1.56, 0], [3.17, 1.43, 3.16]);
    cabin.box(color, [0, -0.78, 0], [3.38, 0.47, 3.39]);
    const node = cabin.group();
    node.position.set(x, y, 0);
    cabins.push(node);
  }
  const axle = new Group();
  axle.applyMatrix4(parts.root);
  const rotor = wheel.group();
  rotor.add(...cabins);
  axle.add(rotor);
  root.add(axle);
  animations.push(t => {
    rotor.rotation.z = t * 0.067;
    cabins.forEach(node => { node.rotation.z = -rotor.rotation.z; });
  });
}

function sail({ parts }: Scenery, color: string) {
  parts.box(cloud, [0, 0, 0], [3, 1.46, 8.8]);
  parts.box("#205291", [0, 0.45, 0], [3.06, 0.23, 8.84]);
  parts.rod(cloud, [0, 0, 0], [0, 13, 0], 0.14);
  panel(parts, color, [[0, 12.95, 0.21], [0.75, 2.12, 4.9], [0, 2.03, 0.21]]);
  panel(parts, cloud, [[0, 10.79, -0.31], [0.66, 2.07, -4.45], [0, 2.02, -0.31]]);
}

function balloons({ parts, random }: Scenery) {
  for (let i = 0; i < 12; i++) {
    const a = i * 0.54;
    parts.root.makeRotationY(a).setPosition(207 + 354 * Math.cos(a), 62 + random() * 51, 362 * Math.sin(a));
    const color = candy[i % candy.length];
    for (let j = 0; j < 4; j++) {
      const shapes = [[2.1, 7.21, 5.25, -6.8], [7.21, 8.26, 4.5, -1.925], [8.26, 6, 5.1, 2.875], [6, 0.9, 2.65, 6.75]];
      const [r0, r1, h, y] = shapes[j];
      parts.add(new CylinderGeometry(r1, r0, h, 16), j === 1 ? cloud : color, [0, y, 0]);
    }
    parts.box("#8d5327", [0, -12.39, 0], [3.33, 2.65, 3.33]);
    for (const s of sides) parts.rod("#684729", [s * 1.45, -12, 0], [s * 1.89, -9, 0], 0.14);
  }
}

function resort(world: Scenery) {
  const { parts, clear, random } = world;
  for (let i = 0; i < 142; i++) {
    const a = i * 2.4;
    const radius = 276 + random() * 265;
    const x = Math.cos(a) * radius + 208, z = Math.sin(a) * radius - 21;
    if (!clear(x, z, 16)) continue;
    parts.root.makeRotationY(a).setPosition(x, -2, z);
    if (x < 85 && z < 165 || z > 180 && x > 220) {
      const h = 15 + random() ** 2 * 66;
      const glass = i % 2 === 0 ? "#44bbd5" : "#4c93cf";
      parts.add(rock, "#ecd5a1", [0, 0, 0], [23, 4.3, 23]);
      parts.add(rock, "#82cc6a", [0, 1.4, 0], [20, 4.6, 20]);
      parts.box("#b9d5d9", [0, 3.84, 0], [16.25, 3.41, 16.25]);
      parts.box(glass, [0, h / 2, 0], [13, h, 13]);
      parts.box(cloud, [0, h, 0], [14, 1.56, 14]);
      parts.box("#d6f7fd", [2.67, h + 1.7, 0], [5, 3.48, 7]);
      for (const s of sides) parts.box(cloud, [s * 6.42, h / 2, 0], [1.3, h, 13.4]);
      for (let j = 1; j < h / 4; j++) parts.box("#d6f7ff", [0, j * 4, 0], [13.56, 0.76, 13.56]);
    } else {
      parts.add(rock, "#95d473", [0, 0, 0], [15, 4 + random() * 8, 15]);
      parts.add(rock, "#f6d598", [0, -3.1, 0], [19, 5.26, 19]);
    }
  }
  for (let i = 0; i < 56; i++) {
    const x = random() * 900 - 224, z = random() * 820 - 435;
    if (!clear(x, z, 7)) continue;
    parts.root.makeRotationY(random() * 5).setPosition(x, -1.3, z);
    sail(world, candy[i % candy.length]);
  }
  for (const [x, z] of [[364, 29], [69, 34], [247, -301], [508, 45], [-85, 143]]) {
    if (!clear(x, z, 18)) continue;
    parts.root.makeTranslation(x, -2, z);
    parts.add(rock, "#fcd796", [0, 0, 0], [20, 5.2, 20]);
    for (let i = 0; i < 5; i++) {
      parts.add(new CylinderGeometry(5.4 - (i + 1) * 0.42, 5.4 - i * 0.42, 5, 16), i % 2 ? red : cloud, [0, 5 + 5 * i, 0]);
    }
    parts.add(new CylinderGeometry(4.96, 4.96, 1, 16), blue, [0, 27, 0]);
    parts.add(new CylinderGeometry(3.26, 3.26, 4.42, 16), "#fff49e", [0, 29, 0], undefined, undefined, world.neon);
    parts.add(new CylinderGeometry(0.4, 5.19, 3.46, 16), red, [0, 32.7, 0]);
  }
}

function coconutGrove(world: Scenery) {
  const { parts, track, root, random } = world;
  const tree = beachPalms(world);
  const shrub = instances(world, p => {
    const blade = ribbon([[0,0,0,.08,0], [0,1.3,.3,.48,.13], [.23,2.15,1.5,.38,.4], [.42,1.57,2.46,.02,.67]], 2, false);
    for (let j = 0; j < 12; j++) {
      const size = 1 - j * .028;
      const angle = j * 2.4;
      p.root.makeRotationY(angle);
      p.add(blade, ["#8bc835", "#3b9c45", "#b2d93b", "#268057"][j % 4],
        undefined, [size, 1.5 - size * .42, size], [.42 - j * .082, 0, .11]);
    }
  }, 148, (o,t,i) => { o.rotation.x = .054 * Math.sin(t * 1.72 + i); }, true);
  const coral = [stone(191, "#74594c", "#dab68a"), stone(92, "#6e594d", "#ffe0ad")];
  for (let i = 36; i < track.length - 35; i += 8 + random() * 8) {
    if (track.inTunnel(i) || track.onBridge(i)) continue;
    const point = track.at(i);
    for (const s of sides) {
      if (track.nearFork(i, s)) continue;
      const site = shoulderSite(track, point, s, 7.8 + random() * 1.8, 9);
      if (!site) continue;
      const grove = Math.sin(i * .044 + s * 1.34) + random() > .32;
      if (grove && random() > 0.23) {
        const size = .69 + random() * .38;
        const pose = site.clone().multiply(new Matrix4().makeRotationY(random() * 6.28)
          .setPosition(s * (track.nearFlight(i) ? 3 : 1.3), 0, 0));
        tree(pose.scale(new Vector3(size,size,size)),1);
      }
      parts.root.copy(site);
      const count = grove ? 3 : random() < .45 ? 2 : 0;
      for (let k = 0; k < count; k++) {
        const size = .64 + random() * 1.02;
        const z = (k - 1) * 3.1 + random();
        if (grove && k !== 1) {
          const pose = site.clone().multiply(new Matrix4().makeTranslation(-s * 1.3, .42, z));
          shrub(pose.scale(new Vector3(size, size, size)), .25);
        } else {
          const { shape, colors } = coral[k % 2];
          parts.add(shape, colors, [0, 0, z], [size * 1.35, size, size * 2], [.06, random(), .09]);
        }
      }
    }
    if (i % 235 < 12) parts.finish(root);
  }
  parts.finish(root);
}

export function azureBay(world: Scenery) {
  ocean(world);
  shoreline(world);
  aquarium(world);
  resort(world);
  balloons(world);
  world.parts.finish(world.root);
  ferris(world);
  coconutGrove(world);
  flock(world,cloud,"#454b6d",386,0.931);
}
