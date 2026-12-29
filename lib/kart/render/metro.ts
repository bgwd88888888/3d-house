import { MeshBasicMaterial, PlaneGeometry, TorusGeometry, Vector3 } from "three";
import { Parts, canvasMap, randomSource } from "./geometry";
import { weather } from "./passWeather";
import { nightlife } from "./nightlife";
import { align } from "./road";
import { lettering, quad, sides, type Scenery } from "./scenery";
import { spiralTower, towerSite } from "./spiralTower";

const aqua = "#38f9ff";
const pink = "#ff37bb";
const iris = "#875bff";
const mint = "#29ffb9";
const glass = "#161638";
const lights = [aqua, pink, "#ffe34f", iris, mint];

function windows() {
  const random = randomSource(61);
  const map = canvasMap(256, 768, ctx => {
    const bg = ctx.createLinearGradient(0, 0, 0, 768);
    bg.addColorStop(0, "#4e4874"); bg.addColorStop(0.6, "#292846"); bg.addColorStop(1, "#11142c");
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, 256, 768);
    for (let i = 0; i < 48; i++) {
      for (let j = 0; j < 12; j++) {
        ctx.fillStyle = random() > 0.53 ? ["#6f789d", "#95d8eb", "#fffaeb", "#877fba"][Math.floor(random() * 4)] : "#211937";
        ctx.fillRect(22 * j, 16 * i, 16, 10);
      }
    }
  });
  return new MeshBasicMaterial({ map, vertexColors: true });
}

function city(world: Scenery) {
  const { parts, root, clear, random, neon } = world;
  const facade = windows();
  const signs = ["VOLT", "HYPER", "ARCADE", "NIGHT", "RUSH"].map(word => lettering(word, "metro"));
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
    parts.box(i % 2 ? "#b294e7" : "#88b3ff", [0, height * 0.5, 0], [w, height, w], undefined, facade);
    parts.box(glass, [0, height, 0], [w + 1, 2.165, w + 1]);
    parts.box(light, [0, height - 1.36, 0], [w + 1.15, 0.634, w + 1.15], undefined, neon);
    for (const s of sides) {
      for (const k of sides) parts.box(glass, [s * w / 2, height / 2, k * w / 2], [1.43, height, 1.43]);
      parts.box(light, [s * w / 2, height * 0.74, w / 2 + 0.35], [0.43, height * 0.54, 0.44], undefined, neon);
      if (i % 4 === 0) {
        parts.add(quad, "#ffffff", [0, height * 0.69, s * (w / 2 + 0.21)], [w * 1.04, 3.41, 1],
          [0, s === 1 ? 0 : Math.PI, 0], signs[i % 5]);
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

export function neonHeights(world: Scenery) {
  const { parts, root, neon, track } = world;
  parts.add(new PlaneGeometry(1800, 1800), "#151134", [0, -13.5, 0], undefined, [-Math.PI / 2, 0, 0]);
  city(world);
  spiralTower(world);
  skyTrains(world);
  parts.finish(root, false);
  const hoop = new TorusGeometry(14.1, 0.376, 5, 36, Math.PI);
  const shell = new TorusGeometry(14.1, 1.11, 5, 36, Math.PI);
  for (const at of [0.011, 0.073, 0.106, 0.17, 0.239, 0.309, 0.358, 0.426, 0.49, 0.61, 0.674, 0.74, 0.81, 0.921, 0.972]) {
    for (let k = 0; k < 5; k++) {
      const d = track.length * at + 12 * k;
      const p = track.at(d);
      parts.root.copy(align(p, 0, 1.13));
      const span = Math.max(track.nearFlight(d) ? 1.32 : 1, (p.width + 1.2) / 12);
      parts.root.scale(new Vector3(span, 1, 1));
      parts.add(shell, "#342652");
      parts.add(hoop, k % 2 ? pink : aqua, [0, 0, 1.04], undefined, undefined, neon);
      parts.add(hoop, k % 2 ? iris : pink, [0, 0, 0.04], [0.902, 0.902, 1], undefined, neon);
      for (const s of sides) {
        parts.box(glass, [s * 13.82, -0.17, 0], [3.27, 0.85, 3.22]);
        parts.box(k % 2 ? pink : aqua, [s * 13.82, -0.62, 0], [3.08, 0.21, 3.02], undefined, neon);
        parts.box("#302d59", [s * 14.05, -3.74, 0], [2.51, 6.14, 2.38]);
        parts.box(glass, [s * (p.width + 14.1) / 2, -1.97, 0], [15.1 - p.width, 1.41, 2.14]);
      }
    }
    parts.finish(root);
  }
  nightlife(world);
  weather(world);
}
