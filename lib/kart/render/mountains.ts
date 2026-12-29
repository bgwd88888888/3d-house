import { ConeGeometry, CylinderGeometry, DodecahedronGeometry, DoubleSide, IcosahedronGeometry, MeshLambertMaterial, type BufferGeometry } from "three";
import { roadPosition } from "../track";
import { Parts } from "./geometry";
import { landmarks } from "./passLandmarks";
import { weather } from "./passWeather";
import { sides, type Scenery } from "./scenery";
import { surfaceMap } from "./surfaceMap";
import { flock } from "./worlds/wildlife";
import { floatingLights } from "./worlds/lanterns";
import { valley } from "./terrain";

// Four horizontal bands keep the trees and cliffs in the same draw batch.
export function woodland(shape: BufferGeometry, band: number) {
  const uv = shape.attributes.uv;
  for (let i = 0; i < uv.count; i++) uv.setY(i, (band + 0.04 + uv.getY(i) * 0.92) / 4);
  return shape;
}

function boughs(snow: boolean) {
  const shape = new ConeGeometry(1, 1, 16);
  const { position, normal, uv } = shape.attributes;
  for (let i = 0; i < position.count; i++) {
    const x = position.getX(i), z = position.getZ(i);
    if (position.getY(i) > 0) continue;
    const angle = Math.atan2(x, z);
    const tip = Math.cos(angle * 8);
    const r = 0.88 + tip * 0.13 + Math.sin(angle * 3) * 0.07;
    position.setXYZ(i, x * r, -0.44 - 0.091 * tip + Math.sin(angle * 5) * 0.06, z * r);
    if (normal.getY(i) < 0) uv.setXY(i, 0.5 + x * 0.016, 0.04 + z * 0.026);
  }
  shape.computeVertexNormals();
  return woodland(shape, snow ? 3 : 2);
}

const stone = woodland(new DodecahedronGeometry(), 0);
const crown = woodland(new IcosahedronGeometry(), 0);
const canopy = woodland(new DodecahedronGeometry(), 1);
const leaves = woodland(new IcosahedronGeometry(), 1);
const fir = boughs(false);
const spruce = boughs(true);
const bark = woodland(new CylinderGeometry(0.6, 1, 1, 6), 0);
const maple = ["#e44419", "#cc1d0c", "#ff9616", "#f3c32c", "#c83112", "#966326", "#825623"];
const granite = ["#666478", "#514c56", "#716452", "#88694e", "#664437"];

export function tree({ parts, random, id }: Pick<Scenery, "parts" | "random" | "id">, x: number, y: number, z: number, h: number) {
  const r = h * (0.16 + random() * 0.12);
  parts.add(bark, "#493035", [x, y + h * 0.17 - 3, z], [0.067 * r, 11 + h * 0.82, 0.074 * r]);
  if (id === "maple" && random() < 0.87) {
    const color = maple[Math.floor(random() * maple.length)];
    parts.add(canopy, color, [x, y + h * 0.77, z], [r * 1.36, r * 1.18, r * 1.45], [random(), random(), 0]);
    for (const s of sides) {
      parts.add(leaves, random() > 0.56 ? color : "#f5791f", [x + s * r, y + h * 0.66, z + (random() - 0.5) * r],
        [r * 0.86, r * 0.82, r * 0.93], [random(), 0, random()]);
    }
    return;
  }
  const snowy = id === "frost";
  const foliage = snowy ? "#ffffff" : random() > 0.5 ? "#85cec6" : "#c5b594";
  const layers = snowy ? 5 : 4;
  for (let k = 0; k < layers; k++) {
    const t = k / (layers - 1);
    const w = r * (1.09 - t * 0.616);
    const base = y + h * (0.39 + t * 0.54);
    parts.add(snowy ? spruce : fir, foliage, [x, base, z], [w, h * (0.45 - t * 0.136), w], [0, k * 1.11 + x, 0]);
  }
}

function forest(world: Scenery) {
  const { parts, random, id, track, root, clear } = world;
  const snow = id === "frost", village = id === "lantern";
  for (let d = 54; d < track.length - 54; d += 9.4) {
    if (track.onBridge(d)) continue;
    const p = track.at(d);
    const tube = track.inTunnel(d);
    if (d % 151 < 9.4) parts.finish(root);
    for (const s of sides) {
      const side = track.clearance(d, p.width, s);
      if (track.cut!.opening(d) || Math.abs(d - track.cut!.start) < 77 || Math.abs(d - track.cut!.end) < 94) continue;
      if (village && !tube && Math.sin(d / 116) > -0.23 && s === Math.sign(Math.sin(d / 244))) continue;
      const high = s * Math.sin(d / 153 + (village ? 1 : 0)) > 0.21;
      if (!high && !tube && random() < 0.58) continue;
      const x = side + (track.nearFlight(d) ? 9.3 : snow ? 7.9 : 6.4) + random() * 2;
      const near = roadPosition(p, s * x);
      const h = (tube ? 17 : high ? 13 : 3) * (0.71 + random() * 0.47);
      const color = snow ? "#687991" : village ? "#343355" : granite[Math.floor(random() * granite.length)];
      parts.add(stone, color, [near.x, near.y - 3, near.z], [5.9, h, 6.2], [0, random(), 0]);
      if (snow) parts.add(crown, "#deefff", [near.x, near.y - 3 + h * 0.57, near.z], [5.92, h * 0.58, 6.51]);
      if (high || tube || random() > 0.26) {
        tree(world, near.x, near.y + h * 0.49 - 3, near.z, (snow ? 17 : 12) + random() * 9);
      }
      const far = roadPosition(p, s * (side + 18 + random() * 19));
      if (!clear(far.x, far.z, 6)) continue;
      const mass = (high || tube ? 32 : 10) * (0.73 + random() * 0.63);
      parts.add(stone, color, [far.x, far.y - 10, far.z], [12, mass, 12], [0, random(), 0]);
      if (snow) parts.add(crown, "#d9f1ff", [far.x, far.y + mass * 0.64 - 10, far.z], [11.5, mass * 0.49, 12]);
      else tree(world, far.x, far.y + mass * 0.63 - 10, far.z, 16 + random() * 13);
    }
  }
  parts.finish(root);
}

export function mountainPass(world: Scenery) {
  valley(world);
  const parts = new Parts(new MeshLambertMaterial({ map: surfaceMap("woodland"), vertexColors: true, side: DoubleSide }));
  forest({ ...world, parts });
  landmarks(world);
  weather(world);
  if (world.id === "maple") flock(world,"#fff9e4","#353664",468,1.076,true);
  if (world.id === "lantern") floatingLights(world);
}
