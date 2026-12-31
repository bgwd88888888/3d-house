import { BufferGeometry, Color, ConeGeometry, DodecahedronGeometry, Float32BufferAttribute, Vector3, type Material } from "three";
import { roadPosition, type TrackPoint } from "../../track";
import { align } from "../road";
import type { Scenery } from "../scenery";
import { instances, placement } from "../worlds/instances";
import { woodland } from "./foliage";

// Reuse the same silhouette at the seam between the rock, its cut ledges
// and the wind-packed snow. The west face is steeper than the east face.
function edge(a: number, y: number, radius: number) {
  const r = radius * (.93 + .045 * Math.sin(3 * a) + .062 * Math.cos(5 * a));
  const height = y + r * (.091 * Math.sin(a * 2) + .056 * Math.cos(3 * a));
  return [r * Math.sin(a) + .09 * y, height, r * Math.cos(a)] as const;
}

const steps = 12;
const turn = Math.PI * 2 / steps;

function strata(profile: [number, number][], snow = false) {
  const position: number[] = [], uv: number[] = [], indices: number[] = [];
  profile.forEach(([y, r], row) => {
    for (let j = 0; j <= steps; j++) {
      const u = j / steps;
      position.push(...edge(u * Math.PI * 2, y, r));
      uv.push(2 * u, row / (profile.length - 1));
      if (!row || !j) continue;
      const k = row * (steps + 1) + j;
      indices.push(k - steps - 2, k - steps - 1, k - 1);
      if (r) indices.push(k - 1, k - steps - 1, k);
    }
  });
  const geo = new BufferGeometry();
  geo.setAttribute("position", new Float32BufferAttribute(position, 3));
  geo.setAttribute("uv", new Float32BufferAttribute(uv, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return woodland(geo, snow ? 3 : 0);
}

const wall = strata([[-1,1],[-.03,1],[.11,.82],[.15,.88],[.66,.8],[.78,.73]]);
const ice = woodland(new ConeGeometry(1, 1, 5, 1, true), 3);
const drift = woodland(new DodecahedronGeometry(), 3);

function rockShade(color: string) {
  const base = new Color(color), tint: number[] = [];
  // Dark seams under the ledges and a lighter, wind-scoured lip.
  for (const light of [.38,.84,.42,1.29,.91,.55]) {
    for (let j = 0; j <= steps; j++) {
      const streak = .96 + .17 * Math.cos(turn * j * 5);
      tint.push(...base.clone().multiplyScalar(streak * light).toArray());
    }
  }
  return new Float32BufferAttribute(tint, 3);
}

// Interpolate along the actual faceted cornice so each icicle is attached.
function cornice(a: number) {
  const i = Math.floor(a / turn);
  const left = edge(i * turn, .86, .88);
  const right = edge((i + 1) * turn, .86, .88);
  return left.map((v, k) => v + (right[k] - v) * (a / turn - i));
}

function snowbanks(world: Scenery, surface: Material) {
  const bank = instances(world, p => {
    p.add(drift, "#b3d8ee", [0, -.57, 0], [1.42, 1.96, 4.53]);
    p.add(drift, "#f3fbff", [0, .97, -.4], [1.31, .68, 3.97]);
    p.add(drift, "#e3f5ff", [.13, 1.15, 2.25], [1.22, .68, 1.87]);
  }, 146, undefined, false, surface);
  const { track } = world;
  for (let d = 72; d < track.length - 72; d += 7.1) {
    const p = track.at(d);
    if (track.inTunnel(d) || track.onBridge(d) || track.nearFlight(d) || Math.abs(p.bend) < .006) continue;
    const side = -Math.sign(p.bend);
    const x = side * (p.width + 2.28);
    const point = roadPosition(p, x);
    if (track.nearFork(d, side) || track.nearBranch(point.x, point.z, 5)) continue;
    bank(align(p, x, .23 * Math.sin(d * 2.68)));
  }
}

export function passCliffs(world: Scenery, surface: Material) {
  const snow = world.id === "frost", night = world.id === "lantern";
  const cap = strata([[.78,.73],[.86,snow ? .88 : .82],[.98,.59],[1.07,.29],[1.09,0]], snow);
  const colors = snow ? ["#52708b", "#6c7e9a"] : night ? ["#353551", "#474465"] : ["#855446", "#735957"];
  const cliffs = colors.map((color, i) => instances(world, p => {
    p.add(wall, rockShade(color));
    p.add(cap, snow ? "#f9ffff" : night ? "#68547e" : i ? "#8d7540" : "#a56a38");
    if (snow) for (let j = 0; j < 11; j++) {
      const a = (j - 5) * .137 + .17 * i;
      const [x, y, z] = cornice(a);
      const length = .13 + .17 * (.5 + .5 * Math.sin(j * 4.89 + i));
      p.add(ice, j % 3 ? "#98eaff" : "#f6ffff", [x, y - .46 * length, z],
        [.036, length, .044], [0, 0, Math.PI]);
    }
  }, 306, undefined, true, surface));
  if (snow) snowbanks(world, surface);
  return (point: Vector3, road: TrackPoint, side: number, height: number) => {
    const angle = -road.heading - side * Math.PI / 2 + .13 * Math.sin(point.x);
    const pose = placement(point, angle).scale(new Vector3(6.3, height, 5.71));
    cliffs[Number(Math.cos(point.z) > 0)](pose);
  };
}
