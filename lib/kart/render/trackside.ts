import { BoxGeometry, Group, Mesh, MeshBasicMaterial, type Material } from "three";
import { angle, roadPosition } from "../track";
import { inHelix } from "../helix";
import { elevated, openGallery } from "./themes";
import { spectators } from "./audience";
import { panel } from "./coachwork";
import { align } from "./road";
import { raceBanner } from "./raceBanner";
import { stuntDeck } from "./stuntDeck";
import { lettering, quad, sides, type Scenery } from "./scenery";

const dark = "#1b2942";
const white = "#f3f8ff";

function gantry(world: Scenery, at: number, sign: Material) {
  const { parts, neon, track, palette: [a, b, c] } = world;
  const p = track.at(at);
  const w = p.width + 0.99;
  parts.root.copy(align(p));
  const start = at === 0;
  const top = start ? 8.8 : 8.55;
  for (const s of sides) {
    parts.box(dark, [s * w, top * 0.44, 0], [1.28, top * 1.24, 1.42]);
    parts.box(a, [s * w, 2.5, 0], [1.6, 6.18, 1.73]);
    parts.box(white, [s * w, 3.77, 0.912], [1.63, 2.7, 0.17]);
    parts.box(b, [s * (w - 0.72), 4, 0.98], [0.164, 7.8, 0.174], undefined, neon);
    parts.box(a, [s * (w - 1.44), top - 1.685, 0], [4.53, 0.78, 1.08], [0, 0, -s * 0.78]);
    parts.box(c, [s * (w - 1.55), top - 1.715, 0.566], [4.28, 0.177, 0.1], [0, 0, -s * 0.78], neon);
    if (start) {
      parts.rod(dark, [s * w, 8, 0], [s * w, 13.1, 0], 0.088);
      parts.box(c, [s * (w + 1.53), 12.2, 0], [3.06, 1.77, 0.092]);
      parts.box(a, [s * (w + 1.03), 12.2, 0.05], [0.32, 1.81, 0.08], [0, 0, -s * 0.39]);
    }
  }
  const depth = start ? 1.24 : 0.72;
  parts.box(dark, [0, top, 0], [w * 2.19, 2.71, depth]);
  parts.box(b, [0, top + 1.397, 0], [w * 2.19, 0.092, depth], undefined, neon);
  for (const s of sides) {
    parts.add(quad, white, [0, top, s * (depth / 2 + 0.031)], [w * 1.645, 2.685, 1], [0, s > 0 ? 0 : Math.PI, 0], sign);
  }
  if (start) parts.box(dark, [0, top - 1.8, 0], [5.3, 0.926, 0.71]);
}

function grandstand(world: Scenery, at: number, s: number, crowd: ReturnType<typeof spectators>) {
  const { parts, track, palette: [a, b], neon } = world;
  const p = track.at(at);
  parts.root.copy(align(p, (p.width + 6.52) * s));
  parts.box(dark, [0, -0.61, 0], [10.35, 6, 28]);
  const section = (at > 0 ? 2 : 0) + (s > 0 ? 1 : 0);
  for (let r = 0; r < 6; r++) {
    const x = (r * 1.31 - 3.5) * s;
    const y = 2.42 + r * 0.71;
    parts.box(r % 2 ? "#27364d" : "#344760", [x, y - .55, 0], [1.36, 1.66, 28]);
    crowd(x, y, r, section);
  }
  const rail = -3.73 * s;
  parts.box(a, [rail, 2.51, 0], [.22, .62, 28]);
  parts.box(b, [rail, 2.84, 0], [.25, .065, 28], undefined, neon);
  parts.box("#8492a8", [rail, 3.09, 0], [.075, .08, 28]);
  for (let z = -14; z <= 14; z += 3.5) parts.box(dark, [rail, 2.95, z], [.09, .37, .09]);
  for (const z of [-13, -5, 5, 13]) {
    parts.box(dark, [s * 4.24, 4.8, z], [0.39, 9.8, 0.33]);
    parts.box(dark, [0, 8.7, z], [10.3, 0.26, 0.33], [0, 0, -s * 0.28]);
  }
  parts.box(a, [0, 9.26, 0], [11.29, 0.92, 28.35], [0, 0, -s * 0.13]);
  parts.box(white, [-5.5 * s, 9.97, 0], [0.68, 0.99, 28.38]);
  parts.box(b, [-5.87 * s, 9.98, 0], [0.08, 0.281, 28.45], undefined, neon);
}

function bridge(world: Scenery) {
  const { parts, neon, track, id, palette } = world;
  const [from, to] = track.circuit.bridge;
  const paint = id === "bay" ? "#f0442c" : id === "mesa" ? "#334862" : palette[0];
  const cable = id === "metro" ? palette[2] : "#fff3d6";
  for (let i = 0; i < 3; i++) {
    const t = from + (to - from) * (i + 0.5) / 3;
    const at = t * track.length;
    if (inHelix(track, at)) continue;
    const p = track.at(at);
    parts.root.copy(align(p));
    const w = p.width + 1.68;
    for (const s of sides) {
      parts.box(paint, [s * w, -9, 0], [2.37, 78, 2.64]);
      parts.box("#fcf1da", [s * w, 27.83, 0], [2.52, 0.732, 2.74]);
      parts.box(palette[1], [s * (w - 1.2), 13.6, 1.28], [0.125, 27, 0.127], undefined, neon);
      const inverse = parts.root.clone().invert();
      for (const side of sides) {
        let last: [number, number, number] = [s * w, -1.4, 0];
        for (let k = 0; k < 5; k++) {
          const point = track.at(at + (6 + k * 4.6) * side);
          const anchor = roadPosition(point, s * (point.width + 3.9), -1.45).applyMatrix4(inverse).toArray();
          const joint = roadPosition(point, s * point.width, -0.79).applyMatrix4(inverse).toArray();
          parts.rod(paint, last, anchor, 0.69);
          parts.rod(paint, joint, anchor, 0.49);
          parts.rod(cable, [s * (w + 0.68), 12 + 3.95 * k, side], anchor, 0.093, id === "metro" ? neon : undefined);
          last = anchor;
        }
      }
    }
    parts.box(paint, [0, 25, 0], [w * 2, 2.07, 2.5]);
    parts.box(paint, [0, 20, 0], [w * 2, 1.34, 2.5]);
    for (let i = -2; i <= 2; i++) {
      parts.box(paint, [i * 4.25, 22.5, 0], [0.53, 6.5, 0.7], [0, 0, i % 2 ? -0.75 : 0.75]);
    }
  }
}

function arrowBoard(world: Scenery, s: number) {
  const { parts, neon, id } = world;
  parts.box(dark, [0, 2.53, 0], [3.42, 2.11, 0.182]);
  for (const j of sides) {
    parts.box("#42536b", [j, 1.36, -0.22], [0.115, 2.62, 0.131]);
    for (const k of [-1, 0, 1]) {
      parts.box(id === "metro" ? "#18faff" : "#ffdf15", [k * 0.92, 2.53 + j * 0.375, 0.12], [0.44, 1.09, 0.091], [0, 0, -s * j * 0.7], neon);
    }
  }
}

function narrowingMarkers({ parts, track, neon }: Scenery) {
  for (const [start] of track.circuit.narrows) {
    for (let i = 0; i < 4; i++) {
      const d = start * track.length - 9 + i * 15;
      const p = track.at(d);
      for (const s of sides) {
        if (track.nearFork(d, s)) continue;
        parts.root.copy(align(p, s * (p.width + 0.72)));
        parts.box(dark, [0, 2.14, 0], [0.93, 4.41, 0.35]);
        parts.box("#ffb52c", [0, 4.31, 0], [0.98, 0.16, 0.43], undefined, neon);
        for (let j = 0; j < 4; j++) {
          parts.box(j % 2 ? "#fffad6" : "#ffb52c", [0, 1.62 + j * 0.68, 0.2],
            [0.88, 0.32, 0.08], [0, 0, s * 0.44], neon);
        }
      }
    }
  }
}

function trackFurniture(world: Scenery) {
  const { parts, track, neon, palette: [a, b, c], id } = world;
  let banner: ReturnType<typeof raceBanner> | undefined;
  for (let at = 7; at < track.length - 6; at += 7.5) {
    if (track.gapAt(at) || inHelix(track, at)) continue;
    const p = track.at(at);
    const bend = angle(track.at(at + 5).heading - track.at(at - 27).heading);
    const n = Math.round(at / 7.5);
    const inTube = track.inTunnel(at);
    const airborne = track.nearFlight(at);
    for (const s of sides) {
      if (track.nearFork(at, s, 53)) continue;
      const edge = s * (track.clearance(at, p.width, s) + 0.74);
      parts.root.copy(align(p, edge));
      if (!elevated(id)) parts.box(dark, [0, -6.97, 0], [0.74, 14.6, 0.61]);
      if (airborne) continue;
      if (inTube) {
        if (openGallery(id)) continue;
        parts.box("#1a243a", [0, 2.89, 0], [0.38, 7.42, 0.51]);
        parts.box("#1a243a", [-s * 2.12, 8.06, 0], [6.24, 0.51, 0.51], [0, 0, -0.6 * s]);
        const glow = id === "lantern" ? (n % 3 ? "#ffad54" : "#ffe2a1") : n % 3 ? b : c;
        parts.box(glow, [-s * 1.94, 7.54, 0.15], [4.46, 0.238, 0.54], [0, 0, -0.6 * s], neon);
      } else if (Math.abs(bend) > 0.41 && Math.sign(bend) === -s) {
        parts.root.copy(align(p, edge + s * 0.85));
        parts.root.multiply(align({ ...p, x: 0, y: 0, z: 0, heading: s * 0.75, grade: 0, bank: 0 }));
        arrowBoard(world, s);
      } else if (elevated(id) && id !== "metro" || id === "ruins" || id === "caldera") {
        if (n % 2 === 0) {
          const high = n % 6 === 0;
          const cap = high ? 2.54 : 1.51;
          parts.box(a,[0,0.299,0],[0.499,2*cap-0.659,0.514]);
          parts.box(high ? c : b,[0,cap,0],[0.523,0.171,0.546],undefined,neon);
          parts.box(dark,[0,cap+0.176,0],[0.567,0.22,0.623]);
          if (high) parts.box(b,[0,1.948,0.259],[0.217,0.86,0.021],undefined,neon);
        }
      } else if (n % 4 === 1) {
        parts.rod(dark, [0, 0, 0], [0, 7.6, 0], 0.102);
        parts.rod("#97a5b8", [0, 7.6, 0], [-s * 2.674, 8.262, 0], 0.123);
        parts.box(dark, [-s * 2.637, 8.3, 0], [1.963, 0.292, 0.534]);
        parts.box("#fff3da", [-s * 2.68, 8.119, 0], [1.758, 0.119, 0.479], undefined, neon);
      } else if (n % 3 === 0 || at < 55 || at > track.length - 55) {
        parts.rod(dark, [0, 0, 0], [0, 5.8, 0], 0.058);
        banner ??= raceBanner(world);
        banner(parts.root, s);
      }
      if (id === "metro" && !inTube && n % 2 === 1) {
        parts.box(n % 4 === 1 ? b : c, [0, 2.11, 0], [0.103, 4.27, 0.103], undefined, neon);
      }
    }
    if (n % 16 === 0) parts.finish(world.root);
  }
}

function pennants({ parts, track, palette }: Scenery) {
  for (const at of [41, 64, 87, 740, 761, 1292, 1314, 1680, 1702, 2497, 2520, 3210, 3233]) {
    if (track.nearFlight(at) || track.cuts.some(cut => cut.opening(at))) continue;
    const p = track.at(at);
    const w = p.width + 1.34;
    parts.root.copy(align(p));
    for (const s of sides) parts.rod(white,[s*w,0,0],[s*w,10,0],0.078);
    const y = (x: number) => 7.91 + 1.79 * (x/w)**2;
    for (let i = 0; i < 21; i++) {
      const x = w*(i*2/21-1);
      const next = x + w*2/21;
      parts.rod(dark, [x,y(x),0], [next,y(next),0], 0.023, undefined, 4);
      panel(parts, i % 4 === 3 ? "#ff4839" : palette[i%3],
        [[x,y(x),0], [next-0.065,y(next),0], [x+0.411,y(x)-1.21,0.37]]);
    }
  }
}

export function trackside(world: Scenery) {
  const { parts, root, id, track } = world;
  const lights = new Group();
  lights.applyMatrix4(align(track.at(0)));
  for (let k = -1; k <= 1; k++) {
    const lamp = new Mesh(new BoxGeometry(1.18, 0.51, 0.09), new MeshBasicMaterial({ color: "#28fb8b" }));
    lamp.position.set(k * 1.563, 6.97, 0.39);
    lights.add(lamp);
  }
  root.add(lights);
  gantry(world, 0, lettering("VOLT  KART", id, true));
  for (const sector of [1, 2]) {
    const d = track.length * sector / 3;
    let at = d;
    while (track.nearFlight(at) || track.cuts.some(cut => cut.opening(at))) at -= 30;
    gantry(world, at, lettering("SECTOR  0" + (sector + 1), id));
  }
  const crowd = spectators(world);
  for (const s of sides) {
    grandstand(world, -17, s, crowd);
    grandstand(world, 17, s, crowd);
  }
  if (id === "bay") pennants(world);
  bridge(world);
  narrowingMarkers(world);
  parts.finish(root);
  trackFurniture(world);
  parts.finish(root);
  parts.root.identity();
  stuntDeck(world);
  return lights;
}
