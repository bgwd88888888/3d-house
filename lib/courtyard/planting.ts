/** 合院花木：海棠、老槐、竹丛、爬山虎、花池与盆栽；初夏叶色，深而略带灰。 */
import * as THREE from "three";
import { CELL, FoliageBatch, LeafMesh, SPRIGS, type FoliageCell, type LeafStrip } from "@/lib/cottage/foliage";
import { noise2, seeded } from "@/lib/cottage/random";
import { buildTrees, type TreePlacement, type TreeShape, type Woodland } from "@/lib/cottage/trees";
import { Builder } from "@/lib/courtyard/builder";
import { KOI_POND, ROCKERY, WALLS, YARD_TREES } from "@/lib/courtyard/layout";
import { GARDEN, yardHeight } from "@/lib/courtyard/paving";
import { shoreRadius } from "@/lib/courtyard/pond";
import { potSoil, type PotSoil } from "@/lib/courtyard/props";

type Rgb = readonly [number, number, number];
type Rect = { x0: number; x1: number; z0: number; z1: number };

const LEAF: LeafStrip = { cell: CELL.twigC, from: [344, 209], to: [429, 185], half: 19 };
const GLOSSY: LeafStrip = { cell: CELL.ivy, from: [101, 273], to: [114, 341], half: 14 };
const ROSE: LeafStrip = { cell: CELL.rosePink, from: [74, 105], to: [74, 35], half: 35 };
const DAISY: LeafStrip = { cell: CELL.daisy, from: [300, 131], to: [300, 73], half: 36 };

const AXIS_X = new THREE.Vector3(1, 0, 0);
const UP = new THREE.Vector3(0, 1, 0);

const inGarden = (x: number, z: number) => x > GARDEN[0] && x < GARDEN[2] && z > GARDEN[1] && z < GARDEN[3];

/** 一枝竹叶：细枝自竿节斜出，叶片互生、略下垂。以米为单位，沿 +y 生长。 */
function bambooSpray(): THREE.BufferGeometry {
  const rand = seeded(31);
  const mesh = new LeafMesh();
  mesh.blade([new THREE.Vector3(), new THREE.Vector3(0, 0.5, 0)], [0.0024, 0.001], AXIS_X, GLOSSY, 0.3);
  for (let k = 0; k < 11; k += 1) {
    const t = 0.24 + (k / 10) * 0.76;
    const angle = k * 2.4 + rand() * 0.8;
    const base = new THREE.Vector3(0, t * 0.5, 0);
    const out = new THREE.Vector3(Math.cos(angle), 0.35 + rand() * 0.6, Math.sin(angle)).normalize();
    const length = 0.12 + rand() * 0.07;
    const middle = base.clone().addScaledVector(out, length * 0.36);
    const tip = base.clone().addScaledVector(out, length).add(new THREE.Vector3(Math.cos(angle) * 0.1, -0.12, Math.sin(angle) * 0.1).multiplyScalar(length));
    mesh.blade([base, middle, tip], [0, 0.0095, 0], new THREE.Vector3(-Math.sin(angle), (rand() - 0.5) * 0.9, Math.cos(angle)).normalize(), LEAF, 0.7);
  }
  return mesh.build();
}

/** 麦冬、兰草一类的丛生细叶，叶长约 1，按实例缩放；叶脊越向梢头弯得越快。 */
function grassClump(): THREE.BufferGeometry {
  const rand = seeded(47);
  const mesh = new LeafMesh();
  for (let k = 0; k < 17; k += 1) {
    const angle = k * 2.4 + rand() * 0.7;
    const out = new THREE.Vector3(Math.cos(angle), 0, Math.sin(angle));
    const lean = 0.08 + (k / 17) * 0.42, bend = 0.7 + rand() * 1.1, step = (0.72 + rand() * 0.4) / 4;
    const spine = [out.clone().multiplyScalar(0.02 + rand() * 0.05).setY(-0.04)];
    for (let i = 0; i < 4; i += 1) {
      const pitch = lean + bend * ((i + 0.5) / 4) ** 1.6;
      spine.push(spine[i].clone().addScaledVector(out, Math.sin(pitch) * step).addScaledVector(UP, Math.cos(pitch) * step));
    }
    mesh.blade(spine, [0.007, 0.01, 0.0095, 0.007, 0], new THREE.Vector3(-Math.sin(angle), 0, Math.cos(angle)), GLOSSY, 0.6);
  }
  return mesh.build();
}

/** 玉簪：叶柄斜出，阔叶向外翻垂。 */
function hostaClump(): THREE.BufferGeometry {
  const rand = seeded(53);
  const mesh = new LeafMesh();
  for (let k = 0; k < 13; k += 1) {
    const angle = k * 2.4 + rand() * 0.5;
    const outer = k / 12;
    const out = new THREE.Vector3(Math.cos(angle), 0, Math.sin(angle));
    const side = new THREE.Vector3(-Math.sin(angle), (rand() - 0.5) * 0.4, Math.cos(angle)).normalize();
    const reach = 0.05 + outer * 0.13;
    const height = 0.24 - outer * 0.1 + rand() * 0.04;
    const at = (r: number, y: number) => out.clone().multiplyScalar(r).setY(y);
    mesh.blade([at(0.01, -0.02), at(reach, height)], [0.004, 0.005], side, LEAF, 0.4);
    const size = 0.15 + rand() * 0.05;
    mesh.blade([at(reach, height), at(reach + size * 0.36, height + 0.02), at(reach + size * 0.72, height - 0.012), at(reach + size, height - 0.07)], [0.056, 0.056, 0.056, 0.056], side, GLOSSY);
  }
  return mesh.build();
}

function blossom(strip: LeafStrip, layers: number): THREE.BufferGeometry {
  const mesh = new LeafMesh();
  for (let i = 0; i < layers; i += 1) {
    mesh.bloom(new THREE.Vector3(0, i * 0.16, 0), UP, 1 - i * 0.3, i * 0.6, 0.22 + i * 0.12, strip);
  }
  return mesh.build();
}

function fallenLeaf(): THREE.BufferGeometry {
  const mesh = new LeafMesh();
  mesh.blade([new THREE.Vector3(0, 0.08, -0.5), new THREE.Vector3(0, 0, 0), new THREE.Vector3(0.05, 0.12, 0.5)], [0.22, 0.22, 0.22], AXIS_X, LEAF);
  return mesh.build();
}

const wholeCell = (cell: FoliageCell): LeafStrip => ({ cell, from: [256, 510], to: [256, 2], half: 254 });

/** 贴墙的叶片以中心为轴。 */
function ivyCard(): THREE.BufferGeometry {
  const mesh = new LeafMesh();
  mesh.blade([new THREE.Vector3(0, -0.5, -0.05), new THREE.Vector3(0, 0, 0.03), new THREE.Vector3(0, 0.5, -0.05)], [0.5, 0.5, 0.5], AXIS_X, wholeCell(CELL.ivy));
  return mesh.build();
}

/** 树冠叶丛：小枝绕轴散开，每枝一张平面。远看只留三枝，轮廓仍是碎叶，不会读成一片大叶子。 */
function sprigSpray(seed: number, twigs: number): THREE.BufferGeometry {
  const rand = seeded(880 + seed);
  const mesh = new LeafMesh();
  for (let k = 0; k < twigs; k += 1) {
    const t = k / (twigs - 1);
    const angle = k * 2.4 + rand() * 0.6;
    const open = 1.3 * (1 - t) + 0.15;
    const along = new THREE.Vector3(Math.cos(angle) * open, 0.5 + t * 0.6, Math.sin(angle) * open).normalize();
    const face = new THREE.Vector3(Math.cos(angle) * 0.35 + (rand() - 0.5) * 0.9, 1, Math.sin(angle) * 0.35 + (rand() - 0.5) * 0.9);
    const side = new THREE.Vector3().crossVectors(along, face).normalize();
    const root = new THREE.Vector3(0, 0.06 + t * 0.5, 0);
    const size = (twigs > 5 ? 0.5 : 0.66) + rand() * 0.16;
    mesh.blade([root, root.clone().addScaledVector(along, size)], [size / 2, size / 2], side, wholeCell([CELL.twigA, CELL.twigB, CELL.twigC][(k + seed) % 3]));
  }
  return mesh.build();
}

const tone = ([r, g, b]: Rgb, k: number) => new THREE.Color(r * k, g * k, b * k);

/** 形态按放大的尺寸生长、种下时再缩小：分枝间距是固定值，这样小树的枝叶才够细密。 */
const SHAPES: readonly TreeShape[] = [
  // 海棠：低分枝，数根主枝斜展成瓶形。
  { seed: 5, height: 9, bole: 1.7, radius: 3.6, lean: 0.12, girth: 0.0155, vase: 0.62, stems: 5, points: 900, leafing: 0.85, finest: 0.012, sprigSize: [0.44, 0.76], tint: [0.58, 0.63, 0.74] },
  { seed: 22, height: 9, bole: 2, radius: 3.5, lean: -0.2, girth: 0.0165, vase: 0.55, stems: 4, points: 900, leafing: 0.85, finest: 0.012, sprigSize: [0.44, 0.76], tint: [0.61, 0.64, 0.7] },
  // 老槐：粗干斜倚；行道槐较直。
  { seed: 61, height: 14, bole: 4.6, radius: 5.4, lean: 1.5, girth: 0.034, points: 1250, leafing: 0.7, finest: 0.03, sprigSize: [0.5, 0.84], tint: [0.58, 0.62, 0.74] },
  { seed: 84, height: 14, bole: 4.9, radius: 5.4, lean: 0.4, girth: 0.027, points: 1250, leafing: 0.7, finest: 0.03, sprigSize: [0.5, 0.84], tint: [0.62, 0.64, 0.74] },
  // 盆栽石榴：枝干要有老桩的比例。
  { seed: 97, height: 5.2, bole: 1.2, radius: 2, lean: 0.5, girth: 0.024, vase: 0.35, stems: 3, sprigSize: [0.8, 1.2], tint: [0.64, 0.7, 0.66] },
];
const POMEGRANATE = 4;

/** 胡同行道槐种在路肩上，让出大门两侧与沟渠；墙外几棵向院里倾斜，树影落在厢房瓦顶上。 */
const OUTER_TREES: readonly TreePlacement[] = [
  { shape: 3, x: -31.5, z: 48.52, yaw: 1.1, scale: 0.77 },
  { shape: 2, x: -21.8, z: 48.4, yaw: 2.4, scale: 0.69 },
  { shape: 3, x: -12.6, z: 48.56, yaw: 4.4, scale: 0.65 },
  { shape: 3, x: 15.4, z: 48.52, yaw: 0.4, scale: 0.73 },
  { shape: 2, x: 24.6, z: 48.44, yaw: 5.6, scale: 0.75 },
  { shape: 3, x: 34.2, z: 48.56, yaw: 3.2, scale: 0.70 },
  { shape: 2, x: 22.9, z: 30.4, yaw: Math.PI + 0.3, scale: 0.65 },
  { shape: 3, x: 22.6, z: 6.2, yaw: Math.PI - 0.4, scale: 0.60 },
  { shape: 2, x: 22.8, z: -22.6, yaw: Math.PI + 0.1, scale: 0.68 },
  { shape: 2, x: -22.8, z: 7.2, yaw: 0.35, scale: 0.63 },
  { shape: 3, x: -22.7, z: -19.4, yaw: -0.4, scale: 0.69 },
];

function placements(pots: readonly PotSoil[]): TreePlacement[] {
  const yard = YARD_TREES.map(({ x, z, height, kind }, i): TreePlacement => ({
    shape: kind === "scholar" ? 2 : i % 2, x, z,
    // 后园老槐斜向院心，其余随意转向。
    yaw: kind === "scholar" ? (x < 0 ? 0.5 : Math.PI + 0.6) : i * 1.9 + 0.4,
    scale: height / SHAPES[kind === "scholar" ? 2 : 0].height,
  }));
  const potted = pots.filter((pot) => pot.radius > 0.25).map(({ x, z }, i): TreePlacement => ({ shape: POMEGRANATE, x, z, yaw: 1 + i * 2.2, scale: 0.21 }));
  return [...yard, ...OUTER_TREES, ...potted].map((spot, i) => ({ ...spot, sprig: (i % 3) as 0 | 1 | 2 }));
}

const SCARLET: Rgb = [1.5, 0.22, 0.09];

/** 每丛只让几枝投影：真叶子半透光，整丛都投会糊成一块黑影，地上看不到光斑。 */
function dapple(mesh: THREE.InstancedMesh, twigs: number) {
  mesh.onBeforeShadow = () => { mesh.geometry.setDrawRange(0, twigs * 6); };
  mesh.onAfterShadow = () => { mesh.geometry.setDrawRange(0, Infinity); };
}

function trees(bark: THREE.Material, foliage: THREE.Material, flowers: FoliageBatch): Woodland {
  const pots = potSoil();
  const spots = placements(pots);
  const rand = seeded(212);
  const woodland = buildTrees(SHAPES, spots, {
    bark, foliage,
    leaves: { near: (sprig) => sprigSpray(sprig, 11), far: (sprig) => sprigSpray(sprig, 3) },
    groundAt: (x, z) => pots.find((pot) => pot.x === x && pot.z === z)?.y ?? yardHeight(x, z),
    // 初夏只有石榴在开花，花朵缀在枝梢。
    onSprig: ({ tree, position, up, outward, size, shade }) => {
      if (spots[tree].shape !== POMEGRANATE || shade < 0.6 || rand() > 0.16) return;
      const facing = outward.clone().add(new THREE.Vector3(rand() - 0.5, rand() - 0.3, rand() - 0.5)).normalize();
      flowers.add(CELL.rosePink, "card", {
        position: position.clone().addScaledVector(up, size * 0.8), up: facing, spin: rand() * 6.28, size: 0.019 + rand() * 0.007,
        outward: [facing.x, facing.y, facing.z], flex: 0, color: tone(SCARLET, 0.85 + rand() * 0.2),
      });
    },
  });
  for (const { near, far } of woodland.crowns) {
    for (const mesh of near) dapple(mesh, 3);
    for (const mesh of far) dapple(mesh, 2);
  }
  return woodland;
}

/** 竹竿与藤茎：同一份顶点色网格，一次绘制。 */
class StemMesh {
  private readonly position: number[] = [];
  private readonly normal: number[] = [];
  private readonly color: number[] = [];
  private readonly index: number[] = [];

  /** 竹竿的一圈截面；link 时与上一圈相连。 */
  ring(center: THREE.Vector3, radius: number, tint: Rgb, link: boolean) {
    const base = this.position.length / 3;
    for (let s = 0; s < CULM_SIDES; s += 1) {
      const a = (s / CULM_SIDES) * Math.PI * 2;
      this.position.push(center.x + Math.sin(a) * radius, center.y, center.z + Math.cos(a) * radius);
      this.normal.push(Math.sin(a), 0, Math.cos(a));
      this.color.push(...tint);
      if (!link) continue;
      const n = (s + 1) % CULM_SIDES;
      this.index.push(base - CULM_SIDES + s, base - CULM_SIDES + n, base + n, base - CULM_SIDES + s, base + n, base + s);
    }
  }

  /** 贴墙的藤茎，向梢头渐细。 */
  vine(points: readonly THREE.Vector3[], normal: THREE.Vector3, width: number, tint: Rgb) {
    const side = new THREE.Vector3();
    points.forEach((p, i) => {
      const from = points[Math.max(0, i - 1)], to = points[Math.min(points.length - 1, i + 1)];
      side.copy(to).sub(from).cross(normal).normalize().multiplyScalar(width * (1 - (0.75 * i) / points.length));
      const base = this.position.length / 3;
      for (const k of [-1, 1]) {
        this.position.push(p.x + side.x * k, p.y + side.y * k, p.z + side.z * k);
        this.normal.push(normal.x + (side.x * k * 0.7) / width, normal.y + (side.y * k * 0.7) / width, normal.z + (side.z * k * 0.7) / width);
        this.color.push(...tint);
      }
      if (i) this.index.push(base - 2, base - 1, base, base, base - 1, base + 1);
    });
  }

  build(): THREE.BufferGeometry {
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute("position", new THREE.Float32BufferAttribute(this.position, 3));
    geometry.setAttribute("normal", new THREE.Float32BufferAttribute(this.normal, 3));
    geometry.setAttribute("color", new THREE.Float32BufferAttribute(this.color, 3));
    geometry.setIndex(this.index);
    return geometry;
  }
}
const CULM_SIDES = 5;

/** 竹丛范围：垂花门内两处墙角、假山背后、后园东北角。 */
export const GROVES: readonly (Rect & { count: number; height: number })[] = [
  { x0: 16.7, x1: 19.25, z0: 24.7, z1: 26.95, count: 40, height: 4.7 },
  { x0: -19.25, x1: -16.7, z0: 24.7, z1: 26.95, count: 40, height: 4.7 },
  { x0: -11.8, x1: -9.3, z0: -33.75, z1: -32, count: 34, height: 5 },
  { x0: 17.1, x1: 19.25, z0: -33.6, z1: -31.3, count: 34, height: 5.2 },
];

/** 竹丛分丛合批，看不见的那几丛可以整批剔除。 */
function bamboo(stems: StemMesh): FoliageBatch[] {
  const rand = seeded(66);
  return GROVES.map((grove) => {
    const leaves = new FoliageBatch();
    const cx = (grove.x0 + grove.x1) / 2, cz = (grove.z0 + grove.z1) / 2;
    const spots: THREE.Vector2[] = [];
    for (let tries = 0; spots.length < grove.count && tries < 900; tries += 1) {
      const spot = new THREE.Vector2(grove.x0 + rand() * (grove.x1 - grove.x0), grove.z0 + rand() * (grove.z1 - grove.z0));
      if (spots.every((other) => other.distanceTo(spot) > 0.16)) spots.push(spot);
    }
    for (const spot of spots) {
      const height = grove.height * (0.6 + rand() * 0.45);
      const radius = 0.011 + rand() * 0.008;
      const age = rand();
      const stem: Rgb = [0.05 + age * 0.09, 0.095 + age * 0.05, 0.03 + age * 0.015];
      const joint: Rgb = [stem[0] * 0.8 + 0.03, stem[1] * 0.62 + 0.02, stem[2] * 0.8];
      // 竿梢弯向丛外，梢头微微下垂。
      const lean = new THREE.Vector2(spot.x - cx, spot.y - cz).multiplyScalar(0.34).add(new THREE.Vector2(rand() - 0.5, rand() - 0.5).multiplyScalar(0.8));
      const nodes = Math.round(height / 0.29), foot = yardHeight(spot.x, spot.y);
      for (let i = 0; i <= nodes; i += 1) {
        const t = i / nodes;
        const r = radius * (1 - 0.72 * t);
        const p = new THREE.Vector3(spot.x + lean.x * t ** 2.3, foot + height * (t - 0.05 * t ** 4), spot.y + lean.y * t ** 2.3);
        stems.ring(p, r * 1.25, joint, i > 0);
        // 高处的节看不清，省去节上的收口。
        if (t < 0.5) stems.ring(p.clone().setY(p.y + 0.014), r, stem, true);
        if (t < 0.24) continue;
        for (let k = 0; k < (t < 0.4 ? 1 : t < 0.8 ? 3 : 2); k += 1) {
          const angle = i * 1.3 + k * 2.2 + rand() * 1.4;
          const out = new THREE.Vector3(Math.cos(angle), 0, Math.sin(angle));
          const reach = 0.65 + rand() * (1.3 - t * 0.7);
          const soft = out.clone().multiplyScalar(0.8).add(new THREE.Vector3(lean.x * 0.3, 0.6, lean.y * 0.3)).normalize();
          leaves.add(CELL.sprigA, "card", {
            position: p, up: out.setY(0.25 + rand() * 1.1).normalize(), spin: rand() * 6.28, size: reach,
            outward: [soft.x, soft.y, soft.z], shade: 0.42 + 0.58 * Math.min(1, t * 0.6 + reach * 0.35), flex: 0.12, color: tone([0.6, 0.62, 0.62], 0.7 + rand() * 0.5),
          });
        }
      }
    }
    return leaves;
  });
}

/** 墙面坐标：origin 为墙脚起点，along 为走向，normal 朝院内。 */
type Panel = { origin: Rgb; along: Rgb; normal: Rgb; length: number; top: number; roots: readonly number[]; stems: number; steps: number };
const PANELS: readonly Panel[] = [
  { origin: [-19.55, 0, -22.4], along: [0, 0, -1], normal: [1, 0, 0], length: 13.2, top: 2.85, roots: [3.4, 7.6, 8.6, 12.4], stems: 150, steps: 46 },
  { origin: [19.55, 0, 27.8], along: [0, 0, 1], normal: [-1, 0, 0], length: 8, top: 2.85, roots: [0.5, 1.8], stems: 60, steps: 40 },
  { origin: [19.5, 0, 27.71], along: [-1, 0, 0], normal: [0, 0, 1], length: 8, top: 2.45, roots: [0.4, 1.5, 2.6], stems: 84, steps: 42 },
  { origin: [-19.55, 0, 13], along: [0, 0, -1], normal: [1, 0, 0], length: 5.4, top: 2.85, roots: [1, 3], stems: 46, steps: 38 },
  { origin: [19.55, 0, -0.3], along: [0, 0, 1], normal: [-1, 0, 0], length: 7, top: 2.85, roots: [2.4, 4.6], stems: 50, steps: 38 },
];

/** 爬山虎：藤蔓自墙根随机攀升，越往梢头越稀，露出底下的藤茎。 */
function creepers(batch: FoliageBatch, stems: StemMesh) {
  const rand = seeded(616);
  for (const panel of PANELS) {
    const along = new THREE.Vector3(...panel.along);
    const normal = new THREE.Vector3(...panel.normal);
    const at = (u: number, v: number, off: number) => new THREE.Vector3(...panel.origin).addScaledVector(along, u).addScaledVector(normal, off).setY(v);
    for (let stem = 0; stem < panel.stems; stem += 1) {
      let u = panel.roots[stem % panel.roots.length] + (rand() - 0.5) * 0.9;
      let v = -0.04;
      let heading = (rand() - 0.5) * 2.2;
      const life = panel.steps * (0.25 + rand() * 0.75);
      const path = [at(u, v, 0.012)];
      for (let i = 0; i < life; i += 1) {
        heading = THREE.MathUtils.clamp(heading + (rand() - 0.5) * 0.6, -1.5, 1.5);
        u += Math.sin(heading) * 0.12;
        v += Math.cos(heading) * 0.12;
        if (v > panel.top || u < 0.1 || u > panel.length) break;
        path.push(at(u, v, 0.012));
        const density = 1 - i / (life * 1.15);
        // 贴地一段多是老藤，叶子少。
        if (rand() > density * (0.45 + 0.55 * Math.min(1, v / 0.7))) continue;
        const patch = 0.62 + 0.6 * noise2(u * 1.7, v * 1.7 + stem * 0.02);
        batch.addFacing(CELL.ivy, {
          position: at(u + (rand() - 0.5) * 0.24, Math.min(panel.top, v + (rand() - 0.5) * 0.2), 0.03 + rand() * 0.15 * density),
          facing: normal.clone().add(new THREE.Vector3((rand() - 0.5) * 0.7, rand() * 0.8, (rand() - 0.5) * 0.7)).normalize(),
          roll: rand() * 6.28, size: 0.38 + rand() * 0.26, outward: [normal.x, 0.5, normal.z],
          shade: 0.55 + rand() * 0.45, flex: 0.03, color: tone(density < 0.3 ? [0.44, 0.38, 0.4] : [0.31, 0.32, 0.42], patch * (0.75 + rand() * 0.5)),
        });
      }
      if (stem % 3 === 0 && path.length > 3) stems.vine(path, normal, 0.004 + rand() * 0.007, [0.045, 0.032, 0.022]);
    }
  }
}

/** 花池：正房踏跺两侧各一；长在砖地里的竹丛与墙外的树也各围一方土。 */
export const BEDS: readonly Rect[] = [
  { x0: 2.75, x1: 8.6, z0: -12.74, z1: -11.92 }, { x0: -8.6, x1: -2.75, z0: -12.74, z1: -11.92 },
  ...GROVES.filter(({ x0, z0 }) => !inGarden(x0, z0)).map(({ x0, x1, z0, z1 }): Rect => ({ x0: x0 - 0.15, x1: x1 + 0.15, z0: z0 - 0.15, z1: z1 + 0.15 })),
  ...OUTER_TREES.map(({ x, z }): Rect => ({ x0: x - 0.62, x1: x + 0.62, z0: z - 0.62, z1: z + 0.62 })),
];
const SOIL = 0.05;

/** 花池牙子：青砖斜立成锯齿，半截埋入地里。 */
export function buildBedEdging(): Builder {
  const b = new Builder();
  const rand = seeded(140);
  const row = (x: number, z: number, length: number, yaw: number) => {
    const count = Math.round(length / 0.135);
    for (let i = 0; i < count; i += 1) {
      const shade = 0.42 + rand() * 0.22;
      b.place(x + Math.cos(yaw) * (i + 0.5) * (length / count), -0.015 + rand() * 0.01, z - Math.sin(yaw) * (i + 0.5) * (length / count), yaw + (rand() - 0.5) * 0.05, () => {
        b.within(new THREE.Matrix4().makeRotationZ(Math.PI / 4 + (rand() - 0.5) * 0.06), () => b.box("cut", 0.125, 0.125, 0.055, 0, 0, 0, [shade, shade, shade], "l"));
      });
    }
  };
  for (const { x0, x1, z0, z1 } of BEDS) {
    row(x0, z1, x1 - x0, 0);
    row(x0, z0, x1 - x0, 0);
    row(x0, z1, z1 - z0, Math.PI / 2);
    row(x1, z1, z1 - z0, Math.PI / 2);
  }
  return b;
}

/** 池土中间略高，表面有锄过的起伏。 */
export function buildBedSoil(): THREE.BufferGeometry {
  const position: number[] = [], uv: number[] = [], index: number[] = [];
  for (const { x0, x1, z0, z1 } of BEDS) {
    const columns = Math.round((x1 - x0) / 0.18), rows = 6;
    const base = position.length / 3;
    for (let j = 0; j <= rows; j += 1) {
      for (let i = 0; i <= columns; i += 1) {
        const x = x0 + ((x1 - x0) * i) / columns, z = z0 + ((z1 - z0) * j) / rows;
        const edge = Math.min(i, columns - i, j, rows - j);
        position.push(x, Math.min(1, edge / 2) * SOIL + (edge ? noise2(x * 5, z * 5) * 0.035 : -0.01), z);
        uv.push(x / 1.6, z / 1.6);
        if (i < columns && j < rows) {
          const a = base + j * (columns + 1) + i, c = a + columns + 1;
          index.push(a, c, a + 1, a + 1, c, c + 1);
        }
      }
    }
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute("position", new THREE.Float32BufferAttribute(position, 3));
  geometry.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  geometry.setIndex(index);
  geometry.computeVertexNormals();
  return geometry;
}

type Batches = Record<"cards" | "roses" | "daisies" | "grass" | "hosta" | "litter", FoliageBatch>;

function tuft(batch: FoliageBatch, x: number, y: number, z: number, size: number, rand: () => number, tint: Rgb = [0.27, 0.26, 0.4]) {
  batch.add(CELL.ivy, "card", {
    position: [x, y, z], up: new THREE.Vector3((rand() - 0.5) * 0.3, 1, (rand() - 0.5) * 0.3).normalize(), spin: rand() * 6.28,
    size: size * (0.85 + rand() * 0.3), outward: [(rand() - 0.5) * 0.6, 1, (rand() - 0.5) * 0.6], shade: 0.75 + rand() * 0.25, flex: 0.03, color: tone(tint, 0.8 + rand() * 0.4),
  });
}

/** 一丛圆形枝叶，顶上开花；牡丹、菊花都由它变化。 */
function mound(b: Batches, x: number, y: number, z: number, radius: number, height: number, rand: () => number, bloom: { batch: "roses" | "daisies"; count: number; size: number; tint: Rgb }) {
  const up = new THREE.Vector3();
  for (let i = 0; i < 9; i += 1) {
    const a = i * 2.4 + rand();
    const tilt = Math.sqrt(i / 9);
    up.set(Math.cos(a) * tilt, 0.9, Math.sin(a) * tilt).normalize();
    b.cards.add(SPRIGS[0], "card", {
      position: [x + up.x * radius * 0.3, y - 0.03, z + up.z * radius * 0.3], up, spin: rand() * 6.28, size: height * (0.84 + rand() * 0.2),
      outward: [up.x, up.y * 0.6, up.z], shade: 0.5 + 0.4 * up.y, flex: 0.04, color: tone([0.38, 0.41, 0.5], 0.8 + rand() * 0.4),
    });
  }
  for (let i = 0; i < bloom.count; i += 1) {
    const a = i * 2.4 + rand() * 0.9, r = Math.sqrt((i + 0.4) / bloom.count);
    const facing = new THREE.Vector3(Math.cos(a) * r * 1.3, 0.8, Math.sin(a) * r * 1.3).normalize();
    b[bloom.batch].add(CELL.rosePink, "card", {
      position: [x + Math.cos(a) * r * radius, y + height * (0.88 - r * r * 0.42) + rand() * 0.03, z + Math.sin(a) * r * radius], up: facing, spin: rand() * 6.28,
      size: bloom.size * (0.75 + rand() * 0.4), outward: [facing.x, facing.y, facing.z], flex: 0, color: tone(bloom.tint, 0.85 + rand() * 0.25),
    });
  }
}

const PEONIES: readonly Rgb[] = [[1.05, 0.55, 0.72], [0.62, 0.1, 0.2], [1.5, 1.95, 1.8], [1.15, 1, 1.05]];
const MUMS: readonly Rgb[] = [[0.95, 0.62, 0.08], [0.85, 0.8, 0.72], [0.62, 0.2, 0.3]];

/** 牡丹行：正房台基前的花池，以及后园花池的南缘。 */
const PEONY_ROWS: readonly { x0: number; x1: number; z: number; grass: number }[] = [
  { x0: 2.75, x1: 8.6, z: -12.42, grass: 0.38 }, { x0: -8.6, x1: -2.75, z: -12.42, grass: 0.38 },
  { x0: 2.3, x1: 6.6, z: -24.42, grass: 0.2 }, { x0: -10.4, x1: -2.3, z: -24.46, grass: 0.2 },
];

function beds(b: Batches) {
  const rand = seeded(333);
  PEONY_ROWS.forEach(({ x0, x1, z, grass }, k) => {
    const y = k < 2 ? SOIL : 0;
    for (let x = x0 + 0.35; x < x1 - 0.2; x += 0.56 + rand() * 0.14) {
      const tint = PEONIES[Math.min(3, Math.floor(noise2(x * 0.7 + k * 9, k) * 4.4))];
      mound(b, x, y + yardHeight(x, z), z + (rand() - 0.5) * 0.1, 0.3, 0.52 + rand() * 0.14, rand, { batch: "roses", count: 3 + Math.floor(rand() * 5), size: 0.07, tint });
    }
    for (let x = x0 + 0.2; x < x1 - 0.1; x += 0.24) tuft(b.grass, x + (rand() - 0.5) * 0.1, y - 0.02, z + grass + (rand() - 0.5) * 0.06, 0.2, rand);
  });
}

function pots(b: Batches) {
  const rand = seeded(303);
  potSoil().filter((pot) => pot.radius < 0.25).forEach(({ x, y, z, radius }, i) => {
    if (i % 3 === 0) {
      for (let k = 0; k < 3; k += 1) tuft(b.grass, x + (rand() - 0.5) * radius, y, z + (rand() - 0.5) * radius, 0.4, rand, [0.34, 0.34, 0.48]);
    } else mound(b, x, y, z, 0.17, 0.3, rand, { batch: "daisies", count: 15, size: 0.032, tint: MUMS[i % 3] });
  });
}

/** 树池里的麦冬与玉簪、池岸与假山脚的草、墙根砖缝里的小草。 */
function undergrowth(b: Batches) {
  const rand = seeded(909);
  YARD_TREES.forEach(({ x, z, pit, kind }) => {
    const reach = pit / 2 - 0.12;
    for (let i = 0; i < pit * pit * 32; i += 1) {
      const dx = (rand() * 2 - 1) * reach, dz = (rand() * 2 - 1) * reach;
      if (Math.hypot(dx, dz) < (kind === "scholar" ? 0.62 : 0.2)) continue;
      if (kind === "scholar" && rand() < 0.35) {
        b.hosta.add(CELL.ivy, "card", { position: [x + dx, yardHeight(x + dx, z + dz) + 0.02, z + dz], spin: rand() * 6.28, size: 0.85 + rand() * 0.4, outward: [dx * 0.5, 1, dz * 0.5], shade: 0.9, flex: 0.02, color: tone([0.42, 0.46, 0.62], 0.8 + rand() * 0.35) });
      } else tuft(b.grass, x + dx, yardHeight(x + dx, z + dz) + 0.01, z + dz, 0.2, rand);
    }
  });
  const ring = (cx: number, cz: number, radius: (angle: number) => number, count: number, size: number) => {
    for (let i = 0; i < count; i += 1) {
      const a = rand() * 6.28, r = radius(a) + rand() * 0.4;
      if (noise2(Math.cos(a) * 2 + cx, Math.sin(a) * 2) < 0.42) continue;
      const x = cx + Math.cos(a) * r, z = cz + Math.sin(a) * r;
      tuft(b.grass, x, yardHeight(x, z), z, size * (0.7 + rand() * 0.6), rand);
    }
  };
  ring(KOI_POND.x, KOI_POND.z, (a) => shoreRadius(a) + 0.7, 70, 0.32);
  ring(ROCKERY.x, ROCKERY.z, () => ROCKERY.radius, 60, 0.24);
  const walls = WALLS.filter((wall) => wall.from[0] === wall.to[0]);
  for (let i = 0; i < 200; i += 1) {
    const { from, to } = walls[i % walls.length], side = Math.sign(from[0]);
    const z = from[1] + (to[1] - from[1]) * rand();
    if (noise2(z * 0.5, side * 7) > 0.5) tuft(b.grass, side * (19.5 - rand() ** 3 * 0.9), -0.005, z, 0.06 + rand() * 0.09, rand, [0.5, 0.55, 0.5]);
  }
}

const DRY: readonly Rgb[] = [[0.62, 0.46, 0.3], [0.42, 0.26, 0.18], [0.45, 0.46, 0.34]];

function litter(b: Batches) {
  const rand = seeded(717);
  for (const { x, z, crown } of YARD_TREES) {
    for (let i = 0; i < 12 * crown; i += 1) {
      const a = rand() * 6.28, r = 0.3 + rand() * crown * 1.3;
      const px = x + Math.cos(a) * r, pz = z + Math.sin(a) * r;
      b.litter.add(CELL.sprigA, "card", {
        position: [px, yardHeight(px, pz) + 0.008, pz], up: new THREE.Vector3((rand() - 0.5) * 0.3, 1, (rand() - 0.5) * 0.3).normalize(), spin: rand() * 6.28,
        size: 0.045 + rand() * 0.03, outward: [0, 1, 0], flex: 0, color: tone(DRY[Math.floor(rand() * 3)], 0.7 + rand() * 0.5),
      });
    }
  }
}

export function buildCourtyardPlants(bark: THREE.Material, foliage: THREE.Material) {
  const b: Batches = { cards: new FoliageBatch(), roses: new FoliageBatch(), daisies: new FoliageBatch(), grass: new FoliageBatch(), hosta: new FoliageBatch(), litter: new FoliageBatch() };
  const flowers = new FoliageBatch(), ivy = new FoliageBatch();
  const stems = new StemMesh();
  const woodland = trees(bark, foliage, flowers);
  const canes = bamboo(stems);
  creepers(ivy, stems);
  beds(b);
  pots(b);
  undergrowth(b);
  litter(b);
  const shaped = (batch: FoliageBatch, geometry: THREE.BufferGeometry, castShadow = true) => {
    const mesh = batch.buildAs(geometry, foliage, castShadow);
    mesh.receiveShadow = true;
    return mesh;
  };
  const low = [
    shaped(ivy, ivyCard()), shaped(b.cards, sprigSpray(1, 9)),
    shaped(flowers, blossom(ROSE, 2), false), shaped(b.roses, blossom(ROSE, 3)), shaped(b.daisies, blossom(DAISY, 2)),
    ...canes.map((leaves) => shaped(leaves, bambooSpray())),
  ];
  const fine = [shaped(b.grass, grassClump(), false), shaped(b.hosta, hostaClump(), false), shaped(b.litter, fallenLeaf(), false)];
  return { woodland, stems: stems.build(), low, fine };
}

/** 从屋顶以上俯瞰时，草与落叶不足一个像素，却占近两成面数，索性不画。 */
export function updateFineDetail(fine: readonly THREE.Object3D[], eyeHeight: number) {
  for (const mesh of fine) mesh.visible = eyeHeight < 16;
}
