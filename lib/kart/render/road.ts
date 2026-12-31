import {
  BufferGeometry, DoubleSide, Float32BufferAttribute, Group, Matrix4, Mesh, MeshBasicMaterial,
  OctahedronGeometry, TorusGeometry, type Material,
} from "three";
import { RAMP_GRADE, RAMP_LENGTH, roadPosition, type Track, type TrackPoint } from "../track";
import { canvasMap, Parts } from "./geometry";
import { arrowArt, roadArt, tunnelLight } from "./roadArt";
import { trimRoadBatch } from "./roadVisibility";
import { elevated, openGallery } from "./themes";

export function align(p: TrackPoint, side = 0, height = 0) {
  return new Matrix4().makeRotationY(-p.heading)
    .multiply(new Matrix4().makeRotationX(Math.asin(p.grade)))
    .multiply(new Matrix4().makeRotationZ(Math.atan(p.bank)))
    .setPosition(roadPosition(p, side, height));
}

type Edge = [side: number, height: number, fixed?: boolean];

type Deck = Pick<Track, "length" | "samples" | "at"> & Partial<Pick<Track, "gaps" | "cuts">>;

function strip(track: Deck, root: Group, mat: Material, a: Edge, b: Edge, tile = 1, from = 0, to = 1, wall = 0) {
  // Duplicate the two cross-sections at the physical split. The wide
  // approach ends at both roads without a diagonal wall across the exit.
  const cuts = track.cuts ?? [];
  for (const cut of cuts) {
    for (const gate of [cut.start, cut.end]) {
      const split = gate / track.length;
      if (from < split && split < to) {
        strip(track, root, mat, a, b, tile, from, split, wall);
        strip(track, root, mat, a, b, tile, split, to, wall);
        return;
      }
    }
  }
  const flares = cuts.filter(cut => to <= cut.start / track.length || from >= cut.end / track.length);
  const positions: number[] = [];
  const uv: number[] = [];
  const profile: number[] = [];
  const index: number[] = [];
  const divisions = Math.ceil(track.samples.length * (to - from) - 1e-8);
  const repeats = Math.max(1, Math.round((to - from) * track.length / tile));
  const step = (to - from) * track.length / divisions;
  let nextGap = 0;
  for (let i = 0; i <= divisions; i++) {
    const t = i / divisions;
    const d = (from + (to - from) * t) * track.length;
    const p = track.at(d);
    let flare = 0, branchWidth = 0;
    for (const cut of flares) {
      const extra = cut.opening(d);
      if (extra) {
        flare = cut.side * extra;
        branchWidth = cut.width;
      }
    }
    for (const [side, height, fixed] of [a, b]) {
      const sign = Math.sign(side);
      const lateral = fixed ? side : sign * p.width + (sign * flare > 0 ? flare : 0) + side;
      const pos = roadPosition(p, lateral, height);
      if (Math.abs(side) > 9) pos.y -= p.bank * side;
      positions.push(pos.x, pos.y, pos.z);
      if (mat.name === "pavement") profile.push(lateral, p.width, flare, branchWidth);
      if (mat.name === "shoulder") uv.push(pos.x / 14, (pos.z + pos.y) / 14);
    }
    if (wall) uv.push(t * repeats * wall, 0, t * repeats * wall, 1);
    else if (mat.name !== "shoulder") uv.push(0, t * repeats, 1, t * repeats);
    const k = i * 2;
    if (!i) continue;
    if (track.gaps?.length) {
      const mid = d - step / 2;
      while (nextGap < track.gaps.length && mid >= track.gaps[nextGap].at + track.gaps[nextGap].gap) nextGap++;
      if (nextGap < track.gaps.length && mid >= track.gaps[nextGap].at) continue;
    }
    index.push(k - 2, k - 1, k, k, k - 1, k + 1);
  }
  const geometry = new BufferGeometry();
  geometry.setAttribute("position", new Float32BufferAttribute(positions, 3));
  geometry.setAttribute("uv", new Float32BufferAttribute(uv, 2));
  if (profile.length) geometry.setAttribute("laneProfile", new Float32BufferAttribute(profile, 4));
  geometry.setIndex(index);
  geometry.computeVertexNormals();
  const mesh = new Mesh(geometry, mat);
  mesh.receiveShadow = true;
  mesh.castShadow = mat instanceof MeshBasicMaterial ? false : wall !== 0 || from > 0;
  trimRoadBatch(mesh, 64, divisions > 512 && !mat.transparent);
  root.add(mesh);
}

function startGrid(track: Track, root: Group) {
  const check = canvasMap(1024, 96, c => {
    for (let i = 0; i < 32; i++) {
      for (let j = 0; j < 3; j++) {
        c.fillStyle = (i + j) % 2 ? "#151a2a" : "#fff";
        c.fillRect(i * 32, j * 32, 32, 32);
      }
    }
  });
  const m = new MeshBasicMaterial({ map: check, side: DoubleSide, vertexColors: true });
  const grid = new Parts(new MeshBasicMaterial({ vertexColors: true }));
  const p = track.at(0);
  grid.root.copy(align(p, 0, 0.025));
  grid.box("white", [0, 0, 0], [p.width * 1.78, 0.009, 1.52], undefined, m);
  for (let i = 0; i < 8; i++) {
    grid.root.copy(align(track.at(-5 - Math.floor(i / 2) * 5.8 - i % 2 * 1.6), (i % 2 ? 1 : -1) * 2.35, 0.043));
    grid.box("#f4f7ff", [0, 0, -2.065], [3.17, 0.012, 0.14]);
    for (const s of [-1, 1]) grid.box("#f4f7ff", [s * 1.52, 0, -1.3], [0.125, 0.012, 1.51]);
  }
  grid.finish(root, false);
}

function features(track: Track, root: Group) {
  const arrow = arrowArt(false);
  const ramp = arrowArt(true);
  const glow = new MeshBasicMaterial({ vertexColors: true, side: DoubleSide });
  const pads = new Parts(glow);
  const ring = new TorusGeometry(0.79, 0.074, 8, 24);
  const jewel = new OctahedronGeometry(0.55);
  const cells: { node: Group; at: number; index: number }[] = [];
  track.features.forEach(({ kind, distance, offset, radius }, index) => {
    const p = track.at(distance);
    if (kind === "cell") {
      const cell = new Parts(glow);
      cell.add(ring, "#ffd324");
      cell.add(ring, "#fff5ae", undefined, [0.86, 0.86, 0.86]);
      cell.add(jewel, "#35efff", undefined, [0.76, 1, 0.76]);
      cell.add(jewel, "#ffffff", undefined, [0.38, 1.03, 0.9]);
      const node = cell.group();
      node.position.copy(roadPosition(p, offset, 1.36));
      root.add(node);
      cells.push({ node, at: distance, index });
    } else {
      const jump = kind === "jump";
      for (let i = 0; i < RAMP_LENGTH; i++) {
        const segment = track.at(distance - i - 0.5);
        const h = jump ? (RAMP_LENGTH - 0.5 - i) * RAMP_GRADE : 0;
        pads.root.copy(align(segment, offset, 0.055 + h));
        const geometry = new BufferGeometry();
        geometry.setAttribute("position", new Float32BufferAttribute([-radius,0,0.52, radius,0,0.52, -radius,0,-0.52, radius,0,-0.52], 3));
        const v = 1 - (i + 1) / RAMP_LENGTH;
        geometry.setAttribute("uv", new Float32BufferAttribute([0,v,1,v,0,v+0.125,1,v+0.125], 2));
        geometry.setIndex([0, 1, 2, 2, 1, 3]);
        geometry.computeVertexNormals();
        pads.add(geometry, "white", undefined, undefined, [jump ? RAMP_GRADE : 0, 0, 0], jump ? ramp : arrow);
        if (jump) pads.box("#f36823", [0, -h / 2 - 0.03, 0], [radius * 2, h + 0.052, 1.02]);
      }
    }
  });
  pads.finish(root, false);
  return cells;
}

function deck(track: Deck, root: Group, m: ReturnType<typeof roadArt>, circuit?: Track["circuit"]) {
  strip(track, root, m.asphalt, [-0.05, 0], [0.05, 0], 28);
  strip(track, root, m.structure, [-0.45, -0.46], [0.45, -0.46]);
  for (const s of [-1, 1]) {
    strip(track, root, m.barrier, [s * 0.01, -0.16], [s * 0.04, 1.03], 40, 0, 1, -s);
    strip(track, root, m.stripe, [s * 0.04, 1.03], [s * 0.04, 1.147]);
    strip(track, root, m.structure, [s * 0.04, 1.147], [s * 0.45, 1.147]);
    strip(track, root, m.structure, [s * 0.45, -0.46], [s * 0.45, 1.147]);
    if (!circuit) continue;
    if (!elevated(circuit.id)) {
      for (const [a, b] of [[0, circuit.bridge[0]], [circuit.bridge[1], 1]]) {
        if (circuit.id === "bayan" || circuit.id === "ruins" || circuit.id === "caldera") {
          strip(track, root, m.grounds, [s * 0.38, -0.21], [s * 5.8, -2.1], 9, a, b);
          strip(track, root, m.grounds, [s * 5.8, -2.1], [s * 8.3, -13], 16, a, b);
          continue;
        }
        strip(track, root, m.grounds, [s * 0.38, -0.21], [s * 11, -3.7], 12, a, b);
        strip(track, root, m.grounds, [s * 11, -3.7], [s * 15, -55], 32, a, b);
      }
    } else {
      strip(track, root, m.rim, [s * 0.46, 0.48], [s * 0.46, 0.78]);
    }
  }
}

export function buildRoad(track: Track) {
  const root = new Group();
  const { circuit } = track;
  const pool = tunnelLight(circuit.id);
  const m = roadArt(track, pool.uniforms.time);
  deck(track, root, m, circuit);
  for (const cut of track.cuts) {
    const at = (distance: number) => track.at(cut.start + distance / cut.ratio, true);
    const stripe = new MeshBasicMaterial({ color: "#3dffbf", side: DoubleSide });
    deck({ length: cut.length, samples: cut.samples, at }, root, { ...m, stripe });
  }
  const steps = track.samples.length;
  for (const [a, b] of circuit.tunnels) {
    // Match the asphalt vertices exactly so reflections stay attached over banks and crests.
    strip(track, root, pool, [-0.05, 0], [0.05, 0], circuit.id === "bay" ? 14 : 7.5,
      Math.round(a * steps) / steps, Math.round(b * steps) / steps);
    if (openGallery(circuit.id)) continue;
    for (const s of [-1, 1]) {
      strip(track, root, m.tunnel, [s * 1.02, 0], [s * 1.02, 6.6], 8, a, b);
      strip(track, root, m.tunnel, [s * 1.02, 6.6], [s * 5.9, 9.8, true], 8, a, b);
      strip(track, root, m.stripe, [s * 0.97, 2.16], [s * 0.97, 2.37], 1, a, b);
      strip(track, root, m.rim, [s * 6.25, 9.44, true], [s * 6.74, 9.12, true], 1, a, b);
    }
    strip(track, root, m.tunnel, [-5.9, 9.8, true], [5.9, 9.8, true], 8, a, b);
  }
  startGrid(track, root);
  const cells = features(track, root);
  return { root, cells, pool };
}
