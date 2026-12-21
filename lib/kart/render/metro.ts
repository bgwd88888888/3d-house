import { MeshBasicMaterial, PlaneGeometry, TorusGeometry } from "three";
import { Parts, canvasMap, randomSource } from "./geometry";
import { align } from "./road";
import { lettering, quad, sides, type Scenery } from "./scenery";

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
  for (let i = 0; i < 596; i++) {
    const x = random() * 908 - 311;
    const z = random() * 978 - 547;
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
  const { parts, lit, neon, root, animations } = world;
  for (const [i, z] of [-307, -128, 41, 187].entries()) {
    const h = [79, 60, 75, 57][i];
    parts.root.identity();
    parts.box(glass, [151, h - 1.31, z], [930, 2.34, 4.6]);
    parts.box(i % 2 ? aqua : pink, [151, h - 1.29, z], [929, 0.61, 4.86], undefined, neon);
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
    animations.push(t => { node.position.x = ((t * 39 + i * 83) % 880 - 440) * (i % 2 ? -1 : 1) + 139; });
  }
}

export function neonHeights(world: Scenery) {
  const { parts, root, neon, track } = world;
  parts.add(new PlaneGeometry(1800, 1800), "#151134", [0, -13.5, 0], undefined, [-Math.PI / 2, 0, 0]);
  city(world);
  skyTrains(world);
  const hoop = new TorusGeometry(14.1, 0.45, 6, 56);
  const shell = new TorusGeometry(14.1, 1.11, 6, 56);
  for (const at of [0.025, 0.214, 0.388, 0.481, 0.701, 0.812, 0.955]) {
    for (let k = 0; k < 5; k++) {
      const p = track.at(track.length * at + 12 * k);
      parts.root.copy(align(p, 0, 1.13));
      parts.add(shell, "#342652");
      parts.add(hoop, k % 2 ? pink : aqua, [0, 0, 1.04], undefined, undefined, neon);
      parts.add(hoop, k % 2 ? iris : pink, [0, 0, 0.04], [0.902, 0.902, 1], undefined, neon);
    }
  }
  parts.finish(root);
}
