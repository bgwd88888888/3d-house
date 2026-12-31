import { PlaneGeometry, TorusGeometry, Vector3 } from "three";
import { cityGlass } from "./cityGlass";
import { citySigns } from "./citySigns";
import { Parts } from "./geometry";
import { weather } from "./passWeather";
import { nightlife } from "./nightlife";
import { align } from "./road";
import { sides, type Scenery } from "./scenery";
import { crossingClear } from "./worlds/instances";
import { spiralTower, towerSite } from "./spiralTower";

const aqua = "#38f9ff";
const pink = "#ff37bb";
const iris = "#875bff";
const mint = "#29ffb9";
const glass = "#161638";
const lights = [aqua, pink, "#ffe34f", iris, mint];

function city(world: Scenery, signs: ReturnType<typeof citySigns>) {
  const { parts, root, clear, random, neon } = world;
  const glassWall = cityGlass();
  const coords: [number, number, number][] = [];
  for (let i = 0; i < 1040; i++) {
    const x = random() * 1150 - 520;
    const z = random() * 1140 - 579;
    if (Math.hypot(x - towerSite.x, z - towerSite.z) < 50) continue;
    const w = random() * 16 + 10;
    if (!clear(x, z, w * 0.74) || coords.some(([a, b, r]) => Math.hypot(a - x, b - z) < 0.66 * (r + w))) continue;
    coords.push([x, z, w]);
    const height = random() ** 1.8 * 138 + 31;
    const light = lights[i % 5];
    parts.root.makeRotationY((i % 3) * 0.45).setPosition(x, -15, z);
    parts.add(glassWall.facade(w, height, i), i % 2 ? "#e3c3ff" : "#b0d1ff", [0, height * 0.5, 0], [w, height, w], undefined, glassWall.material);
    parts.box(glass, [0, height, 0], [w + 1, 2.165, w + 1]);
    parts.box(light, [0, height - 1.36, 0], [w + 1.15, 0.634, w + 1.15], undefined, neon);
    for (const s of sides) {
      for (const k of sides) parts.box(glass, [s * w / 2, height / 2, k * w / 2], [1.43, height, 1.43]);
      parts.box(light, [s * w / 2, height * 0.74, w / 2 + 0.35], [0.43, height * 0.54, 0.44], undefined, neon);
      if (i % 4 === 0) {
        parts.add(signs.strips[i % signs.strips.length], "#ffffff", [0, height * 0.69, s * (w / 2 + 0.21)], [w * 1.04, 3.41, 1],
          [0, s === 1 ? 0 : Math.PI, 0], signs.material);
      }
    }
    if (i % 3 === 1) {
      parts.box(glass, [0, height + 4, 0], [w * 0.69, 7.81, w * 0.71]);
      parts.box(pink, [0, height + 7.8, 0], [w * 0.7, 0.47, w * 0.72], undefined, neon);
      parts.rod(glass, [0, height, 0], [0, height + 24, 0], 0.45);
      parts.box(light, [0, height + 24, 0], [1.21, 2.56, 1.21], undefined, neon);
    }
    if (coords.length % 85 === 0) parts.finish(root, false);
  }
  parts.finish(root, false);
}

function skyTrains(world: Scenery) {
  const { parts, lit, neon, root, animations, track } = world;
  for (const [i, z] of [-341, -208, -45, 87, 209, 310].entries()) {
    const top = track.samples.reduce((y, p) => Math.abs(p.z - z) < 22 ? Math.max(p.y, y) : y, 0);
    const h = top + 34;
    parts.root.identity();
    parts.box(glass, [50, h - 1.31, z], [1110, 2.34, 4.6]);
    parts.box(i % 2 ? aqua : pink, [50, h - 1.29, z], [1109, 0.61, 4.86], undefined, neon);
    const train = new Parts(lit);
    for (let k = 0; k < 7; k++) {
      train.box("#cccbed", [k * 12, 1.33, 0], [11.6, 2.8, 3.67]);
      train.box("#23204f", [k * 12, 1.69, 0], [11.65, 1.34, 3.74]);
      train.box(aqua, [k * 12, 0.48, 0], [11.7, 0.29, 3.78], undefined, neon);
      for (let j = -2; j < 3; j++) train.box("#fff3c6", [k * 12 + j * 2, 1.62, 0], [1.52, 0.85, 3.79], undefined, neon);
    }
    const node = train.group();
    node.position.set(0, h, z);
    root.add(node);
    animations.push(t => { node.position.x = ((t * 39 + i * 83) % 1090 - 545) * (i % 2 ? -1 : 1) + 14; });
  }
}

function lightArches({ parts, track, root, neon }: Scenery) {
  const arch = new TorusGeometry(14.1, .94, 6, 32, Math.PI);
  const strip = new TorusGeometry(14.1, .29, 5, 32, Math.PI);
  const crescent = new TorusGeometry(14.1, .94, 6, 12, 1.04);
  const trim = new TorusGeometry(14.1, .29, 5, 12, 1.04);
  const blocks = [.011,.073,.106,.17,.239,.309,.358,.426,.49,.61,.674,.74,.81,.921,.972];
  for (const [i, at] of blocks.entries()) {
    const pattern = i % 3;
    const count = pattern === 0 ? 3 : pattern === 1 ? 4 : 5;
    for (let k = 0; k < count; k++) {
      const d = track.length * at + (pattern ? 11 : 19) * k;
      if (!crossingClear(track,d)) continue;
      const p = track.at(d);
      parts.root.copy(align(p, 0, 1.13));
      const span = Math.max(.95, (p.width + 1.75) / 12);
      parts.root.scale(new Vector3(span, 1, 1));
      const color = lights[(k + i) % 2 ? i % 5 : (i+1) % 5];
      if (!pattern) {
        parts.add(arch, "#342652");
        parts.add(strip, color, [0,0,.93], undefined, undefined, neon);
        parts.add(strip, "#eadcff", [0,0,.32], [.94,.94,.42], undefined, neon);
      }
      for (const s of sides) {
        const x = s * 14.1;
        if (pattern === 1) {
          const flip = s < 0 ? Math.PI : 0;
          parts.add(crescent, "#36284b", undefined, undefined, [0,flip,0]);
          parts.add(trim, color, [0,0,.94], undefined, [0,flip,0], neon);
          parts.box("#f0faff", [s*7.12,12.08,0], [.37,2.04,1.89], [0,0,-1.04*s], neon);
        } else if (pattern === 2) {
          const h = 7.7 + 4.5 * Math.sin(k * .78);
          parts.box(glass,[x,h/2,0],[1.41,h,1.32]);
          parts.box(color,[x,h/2,.69],[.4,h-.43,.15],undefined,neon);
          parts.box("#382b61",[x-s*1.48,h,0],[4.81,1.08,1.36],[0,0,-s*.56]);
          parts.box(color,[x-s*1.48,h,.72],[4.57,.44,.12],[0,0,-s*.56],neon);
        }
        parts.box(glass, [x,-.23,0], [3.12,1.05,3.03]);
        parts.box(color, [x,-.62,0], [3.16,.21,3.08], undefined, neon);
        parts.box("#302d59", [x,-3.74,0], [2.51,6.14,2.38]);
        const edge = (p.width + .26) / span;
        parts.box(glass, [s*(edge+14.1)/2,-2.23,0], [14.1-edge,1.28,2.14]);
      }
    }
    parts.finish(root);
  }
}

export function neonHeights(world: Scenery) {
  const { parts, root } = world;
  const signs = citySigns();
  parts.add(new PlaneGeometry(1800, 1800), "#151134", [0, -13.5, 0], undefined, [-Math.PI / 2, 0, 0]);
  city(world, signs);
  spiralTower(world);
  skyTrains(world);
  parts.finish(root, false);
  lightArches(world);
  nightlife(world, signs);
  weather(world);
}
