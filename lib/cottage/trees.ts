/** 阔叶树：用空间殖民算法长出枝干，枝梢挂上真实叶片拍摄的枝条卡片。 */
import * as THREE from "three";
import { FoliageBatch, LEAF_TRANSLUCENCY, SPRIGS } from "@/lib/cottage/foliage";
import type { SharedUniforms } from "@/lib/cottage/grass";
import { fbm2, seeded, smoothstep } from "@/lib/cottage/random";
import { COTTAGE_TREES } from "@/lib/cottageTreeLayout";
import { terrainHeight } from "@/lib/cottage/terrain";

export type TreeShape = {
  seed: number;
  height: number;
  /** 第一层分枝的高度。 */
  bole: number;
  radius: number;
  lean: number;
  /** 树干半径与树高之比；缺省 0.034，花木细得多。 */
  girth?: number;
  /** 0..1，冠下部向树干收拢的程度；海棠一类下窄上宽，呈瓶形。 */
  vase?: number;
  /** 自分枝点斜展的主枝数；缺省由吸引点自然分叉。 */
  stems?: number;
  /** 吸引点数量，决定分枝的细密程度。 */
  points?: number;
  /** 0..1，挂叶小枝的保留比例；越小树影越疏朗。 */
  leafing?: number;
  /** 细于此半径的枝条藏在叶丛里，不建模；缺省 0.0088。 */
  finest?: number;
  /** 叶丛卡片的边长范围（米）。 */
  sprigSize?: readonly [number, number];
  /** 叶色在通用色调上的倍率（线性）。 */
  tint?: readonly [number, number, number];
};
export type TreePlacement = {
  shape: number;
  x: number;
  z: number;
  yaw: number;
  scale: number;
  /** 整棵树只用一种叶丛贴图，省去两次绘制；缺省三种混用。 */
  sprig?: 0 | 1 | 2;
};
type Sprig = { position: THREE.Vector3; up: THREE.Vector3; spin: number; size: number; outward: THREE.Vector3; shade: number; cell: number };
type GrownTree = { wood: THREE.BufferGeometry; sprigs: Sprig[] };
type Node = { p: THREE.Vector3; parent: number; dir: THREE.Vector3; radius: number; children: number; main: number; joint: THREE.Vector3 };

const STEP = 0.26;
const REACH = 2.6;
const KILL = 0.62;

function crownPoints(shape: TreeShape, rand: () => number): THREE.Vector3[] {
  const { height, bole, radius } = shape;
  const center = new THREE.Vector3(shape.lean * 1.4, bole + (height - bole) * 0.52, 0);
  const lobes = Array.from({ length: 9 }, (_, i) => {
    const angle = i * 2.4 + rand();
    const level = (i / 8) * 2 - 1;
    const spread = Math.sqrt(1 - level * level * 0.85) * radius * 0.62;
    return {
      p: new THREE.Vector3(Math.cos(angle) * spread, level * (height - bole) * 0.34, Math.sin(angle) * spread).add(center),
      r: radius * (0.42 + rand() * 0.2),
    };
  });
  const points: THREE.Vector3[] = [];
  while (points.length < (shape.points ?? 780)) {
    const lobe = lobes[Math.floor(rand() * lobes.length)];
    const d = new THREE.Vector3(rand() - 0.5, rand() - 0.5, rand() - 0.5);
    if (d.lengthSq() < 0.001) continue;
    // 吸引点偏向团块外缘，内部只剩骨架，符合阔叶树的受光规律。
    d.normalize().multiplyScalar(lobe.r * Math.pow(rand(), 0.4));
    d.y *= 0.8;
    d.add(lobe.p);
    if (shape.vase) {
      const waist = 1 - shape.vase * (1 - smoothstep(0, 0.75, (d.y - bole) / (height - bole)));
      d.x *= waist;
      d.z *= waist;
    }
    if (d.y > bole * 0.92) points.push(d);
  }
  return points;
}

function growTree(shape: TreeShape): GrownTree {
  const rand = seeded(shape.seed);
  const attractors = crownPoints(shape, rand);
  const nodes: Node[] = [];
  const add = (p: THREE.Vector3, parent: number, dir: THREE.Vector3) => {
    nodes.push({ p, parent, dir, radius: 0, children: 0, main: -1, joint: dir });
    if (parent >= 0) nodes[parent].children += 1;
  };
  add(new THREE.Vector3(0, -0.25, 0), -1, new THREE.Vector3(0, 1, 0));
  while (nodes[nodes.length - 1].p.y < shape.bole) {
    const last = nodes[nodes.length - 1];
    const t = last.p.y / shape.bole;
    const dir = new THREE.Vector3(shape.lean * 0.22 + Math.sin(t * 4 + shape.seed) * 0.09, 1, Math.cos(t * 3 + shape.seed) * 0.08).normalize();
    add(last.p.clone().addScaledVector(dir, STEP), nodes.length - 1, dir);
  }
  const fork = nodes.length - 1;
  for (let stem = 0; stem < (shape.stems ?? 0); stem += 1) {
    const angle = stem * 2.4 + rand() * 0.7;
    const open = 0.4 + rand() * 0.4;
    let from = fork - (stem % 3);
    for (let k = 0; k < 6; k += 1) {
      const dir = new THREE.Vector3(Math.cos(angle) * open + (rand() - 0.5) * 0.3, 1, Math.sin(angle) * open + (rand() - 0.5) * 0.3).normalize();
      add(nodes[from].p.clone().addScaledVector(dir, STEP), from, dir);
      from = nodes.length - 1;
    }
  }
  const nearest = attractors.map(() => ({ index: -1, distance: Infinity }));
  let checked = 0;
  for (let round = 0; round < 90; round += 1) {
    for (; checked < nodes.length; checked += 1) {
      attractors.forEach((point, i) => {
        const distance = point.distanceTo(nodes[checked].p);
        if (distance < nearest[i].distance) nearest[i] = { index: checked, distance };
      });
    }
    const pull = new Map<number, THREE.Vector3>();
    attractors.forEach((point, i) => {
      const { index, distance } = nearest[i];
      if (distance < KILL || distance > (round < 12 ? 99 : REACH)) return;
      const sum = pull.get(index) ?? new THREE.Vector3();
      sum.add(point.clone().sub(nodes[index].p).normalize());
      pull.set(index, sum);
    });
    if (!pull.size) break;
    for (const [index, sum] of pull) {
      const from = nodes[index];
      if (from.children > 3) continue;
      const dir = sum.normalize().multiplyScalar(0.8).add(from.dir.clone().multiplyScalar(0.45));
      dir.x += (rand() - 0.5) * 0.34;
      dir.y += (rand() - 0.5) * 0.28;
      dir.z += (rand() - 0.5) * 0.34;
      dir.normalize();
      add(from.p.clone().addScaledVector(dir, STEP), index, dir);
    }
  }

  // 管道模型：枝条截面积由末梢累加到树干。
  const area = new Float64Array(nodes.length);
  for (let i = nodes.length - 1; i >= 0; i -= 1) {
    if (!nodes[i].children) area[i] = Math.pow(0.0085, 2.25);
    nodes[i].radius = Math.pow(area[i], 1 / 2.25);
    if (nodes[i].parent >= 0) area[nodes[i].parent] += area[i];
  }
  const trunk = Math.max(nodes[2].radius, 0.001);
  const target = (shape.girth ?? 0.034) * shape.height;
  for (const node of nodes) {
    // 主干粗细按树高校准，细枝保持原尺寸。
    const k = THREE.MathUtils.lerp(1, target / trunk, Math.min(1, node.radius / trunk));
    node.radius *= k;
    node.radius *= 1 + 0.75 * Math.exp(-Math.max(node.p.y, 0) / 0.28);
  }

  // 每个节点认最粗的一支为主延续，接缝两侧共用同一圈截面。
  nodes.forEach((node, i) => {
    const parent = nodes[node.parent];
    if (parent && (parent.main < 0 || node.radius > nodes[parent.main].radius)) parent.main = i;
  });
  for (const node of nodes) {
    if (node.main >= 0) node.joint = node.dir.clone().add(nodes[node.main].dir).normalize();
  }

  const crown = new THREE.Vector3(shape.lean * 1.4, shape.bole + (shape.height - shape.bole) * 0.42, 0);
  const sprigs: Sprig[] = [];
  const [small, large] = shape.sprigSize ?? [0.46, 0.78];
  nodes.forEach((node, i) => {
    if (i < 6 || node.radius > 0.03) return;
    if (shape.leafing !== undefined && rand() > shape.leafing) return;
    // 瓶形树的分枝处少叶，露出主枝。
    if (shape.vase && node.p.y < shape.bole + (shape.height - shape.bole) * 0.24) return;
    const count = node.children === 0 ? 4 : rand() < 0.85 ? 2 : 1;
    for (let k = 0; k < count; k += 1) {
      const up = node.dir.clone().multiplyScalar(0.7);
      up.add(new THREE.Vector3(rand() - 0.5, (rand() - 0.5) * 0.7, rand() - 0.5).multiplyScalar(1.7)).normalize();
      const offset = node.p.clone().sub(crown);
      offset.y *= 1.15;
      const reach = Math.min(1, offset.length() / (shape.radius * 1.05));
      const outward = offset.normalize();
      outward.y += 0.22;
      sprigs.push({
        position: node.p.clone(), up, spin: rand() * Math.PI * 2, size: small + rand() * (large - small),
        outward: outward.normalize(), shade: 0.3 + 0.7 * Math.pow(reach, 1.7), cell: Math.floor(rand() * 3),
      });
    }
  });
  return { wood: woodGeometry(nodes, shape.finest ?? 0.0088), sprigs };
}

function woodGeometry(nodes: Node[], finest: number): THREE.BufferGeometry {
  const position: number[] = [];
  const normal: number[] = [];
  const uv: number[] = [];
  const index: number[] = [];
  const reference = new THREE.Vector3(0.31, 0.17, 0.93).normalize();
  const along = new Float64Array(nodes.length);
  const ring = (node: { p: THREE.Vector3; dir: THREE.Vector3; radius: number }, sides: number, v: number, turns: number) => {
    const a = new THREE.Vector3().crossVectors(node.dir, reference).normalize();
    const b = new THREE.Vector3().crossVectors(node.dir, a);
    for (let s = 0; s <= sides; s += 1) {
      const angle = (s / sides) * Math.PI * 2;
      const n = a.clone().multiplyScalar(Math.cos(angle)).addScaledVector(b, Math.sin(angle));
      // 老树干有棱有沟，不是圆管。
      const ridge = node.radius > 0.12 ? 1 + 0.07 * Math.sin(angle * 5 + node.p.y * 0.7) + 0.05 * Math.sin(angle * 3 - 1) : 1;
      const at = node.p.clone().addScaledVector(n, node.radius * ridge);
      position.push(at.x, at.y, at.z);
      normal.push(n.x, n.y, n.z);
      uv.push((s / sides) * turns, v);
    }
  };
  nodes.forEach((node, i) => {
    if (node.parent < 0) return;
    const from = nodes[node.parent];
    along[i] = along[node.parent] + STEP;
    if (node.radius < finest) return;
    const sides = node.radius > 0.1 ? 14 : node.radius > 0.035 ? 7 : 4;
    const base = position.length / 3;
    const turns = node.radius > 0.13 ? 3 : node.radius > 0.06 ? 2 : 1;
    const continues = from.main === i;
    ring(continues ? { p: from.p, dir: from.joint, radius: from.radius } : { p: from.p, dir: node.dir, radius: node.radius * 1.25 }, sides, along[node.parent] / 0.75, turns);
    ring({ p: node.p, dir: node.joint, radius: node.radius }, sides, along[i] / 0.75, turns);
    for (let s = 0; s < sides; s += 1) {
      const a = base + s;
      const c = a + sides + 1;
      index.push(a, a + 1, c, a + 1, c + 1, c);
    }
  });
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute("position", new THREE.Float32BufferAttribute(position, 3));
  geometry.setAttribute("normal", new THREE.Float32BufferAttribute(normal, 3));
  geometry.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  geometry.setIndex(index);
  return geometry;
}

export type Crown = { x: number; z: number; near: THREE.InstancedMesh[]; far: THREE.InstancedMesh[] };
export type Woodland = { wood: THREE.InstancedMesh[]; crowns: Crown[] };

const CROWN_NEAR = 15;

/** 走近的树换成立体枝条，其余用整枝卡片；进出距离错开，避免在边界来回闪。 */
export function updateCrowns(crowns: Crown[], camera: THREE.Vector3) {
  for (const crown of crowns) {
    const distance = Math.hypot(camera.x - crown.x, camera.z - crown.z);
    const close = distance < (crown.near[0].visible ? CROWN_NEAR + 1.5 : CROWN_NEAR);
    for (const mesh of crown.near) mesh.visible = close;
    for (const mesh of crown.far) mesh.visible = !close;
  }
}

export type TreeSprig = { tree: number; position: THREE.Vector3; up: THREE.Vector3; outward: THREE.Vector3; size: number; shade: number };

/** 按形态生长、按位置种下；onSprig 逐枝回调，供调用方在枝梢添花果。 */
export function buildTrees(shapes: readonly TreeShape[], placements: readonly TreePlacement[], { groundAt, bark, foliage, leaves, onSprig }: {
  groundAt: (x: number, z: number) => number;
  bark: THREE.Material;
  foliage: THREE.Material;
  /** 自定义近、远景叶丛网格；此时每棵树须指定 sprig。 */
  leaves?: { near: (sprig: number) => THREE.BufferGeometry; far: (sprig: number) => THREE.BufferGeometry };
  onSprig?: (sprig: TreeSprig) => void;
}): Woodland {
  const crowns: Crown[] = [];
  const wood: THREE.InstancedMesh[] = [];
  const matrix = new THREE.Matrix4();
  shapes.forEach((shape, kind) => {
    const spots = placements.map((spot, tree) => ({ ...spot, tree })).filter((spot) => spot.shape === kind);
    if (!spots.length) return;
    const tree = growTree(shape);
    const mesh = new THREE.InstancedMesh(tree.wood, bark, spots.length);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    spots.forEach(({ x, z, yaw, scale, sprig: only, tree: id }, i) => {
      const rand = seeded(1000 + kind * 50 + i);
      const root = new THREE.Vector3(x, groundAt(x, z), z);
      const turn = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), yaw);
      mesh.setMatrixAt(i, matrix.compose(root, turn, new THREE.Vector3(scale, scale, scale)));
      const hue = new THREE.Color().setRGB(0.62 + rand() * 0.16, 0.66 + rand() * 0.1, 0.6 + rand() * 0.1);
      if (shape.tint) hue.setRGB(hue.r * shape.tint[0], hue.g * shape.tint[1], hue.b * shape.tint[2]);
      const near = new FoliageBatch();
      const far = new FoliageBatch();
      for (const sprig of tree.sprigs) {
        const outward = sprig.outward.clone().applyQuaternion(turn);
        const tone = 0.78 + rand() * 0.4;
        const cell = SPRIGS[only ?? sprig.cell];
        const options = {
          position: sprig.position.clone().multiplyScalar(scale).applyQuaternion(turn).add(root),
          up: sprig.up.clone().applyQuaternion(turn),
          spin: sprig.spin,
          size: sprig.size * scale,
          outward: [outward.x, outward.y, outward.z] as [number, number, number],
          shade: sprig.shade,
          flex: 0.045,
          color: hue.clone().multiplyScalar(tone),
        };
        near.add(cell, "spray", options);
        far.add(cell, "card", options);
        onSprig?.({ tree: id, position: options.position, up: options.up, outward, size: options.size, shade: sprig.shade });
      }
      crowns.push(leaves && only !== undefined
        ? { x, z, near: [near.buildAs(leaves.near(only), foliage, true)], far: [far.buildAs(leaves.far(only), foliage, true)] }
        : { x, z, near: near.build(foliage, true), far: far.build(foliage, true) });
    });
    mesh.computeBoundingSphere();
    wood.push(mesh);
  });
  return { wood, crowns };
}

const GARDEN_SHAPES: TreeShape[] = [
  { seed: 11, height: 7.6, bole: 2.2, radius: 2.75, lean: 0.25 },
  { seed: 29, height: 9.4, bole: 2.5, radius: 3.5, lean: -0.2 },
  { seed: 47, height: 11.6, bole: 2.9, radius: 4.1, lean: 0.1 },
];

/** [形态, x, z, 朝向, 缩放]；院内两棵沿用原有避障位置，其余在院墙外围合视野。 */
const GARDEN_PLACEMENTS: [number, number, number, number, number][] = [
  [1, COTTAGE_TREES[0].position[0], COTTAGE_TREES[0].position[2], 0.6, 0.86],
  [0, COTTAGE_TREES[1].position[0], COTTAGE_TREES[1].position[2], 2.1, 1],
  [2, -10.5, -14.5, 0.4, 1.02],
  [1, -2.5, -17.5, 2.9, 1.12],
  [2, 8.5, -18, 4.1, 0.92],
  [1, 17.5, -14.5, 1.3, 1.05],
  [2, 27.5, -9, 5.2, 0.95],
  [0, 26, 4.5, 3.3, 1.12],
  [1, -19.5, -4, 4.4, 1],
  [2, -21.5, 9.5, 1.9, 0.86],
  [0, -8.5, 21.5, 0.2, 1.08],
];

export function buildGardenTrees(bark: THREE.Material, foliage: THREE.Material): Woodland {
  const placements = GARDEN_PLACEMENTS.map(([shape, x, z, yaw, scale]) => ({ shape, x, z, yaw, scale }));
  return buildTrees(GARDEN_SHAPES, placements, { groundAt: terrainHeight, bark, foliage });
}

/** 与 GROUND_GLSL 的 gHash / gNoise 相同，让远处树篱正好落在田块边界上。 */
function fract(v: number) { return v - Math.floor(v); }
function gHash(x: number, y: number) {
  let a = fract(x * 0.1031);
  let b = fract(y * 0.1031);
  let c = a;
  const d = a * (b + 33.33) + b * (c + 33.33) + c * (a + 33.33);
  a += d;
  b += d;
  c += d;
  return fract((a + b) * c);
}
function gNoise(x: number, y: number) {
  const ix = Math.floor(x);
  const iy = Math.floor(y);
  const u = (x - ix) ** 2 * (3 - 2 * (x - ix));
  const v = (y - iy) ** 2 * (3 - 2 * (y - iy));
  const top = gHash(ix, iy) * (1 - u) + gHash(ix + 1, iy) * u;
  const bottom = gHash(ix, iy + 1) * (1 - u) + gHash(ix + 1, iy + 1) * u;
  return top * (1 - v) + bottom * v;
}
function hedgeDistance(x: number, z: number) {
  const px = x * 0.0062 + gNoise(x * 0.004, z * 0.004) * 0.7;
  const pz = z * 0.0062 + gNoise(x * 0.004 + 40, z * 0.004 + 40) * 0.7;
  // 与着色器里的列主序 mat2(0.94, -0.34, 0.34, 0.94) 一致。
  let qx = 0.94 * px + 0.34 * pz;
  const qz = -0.34 * px + 0.94 * pz;
  qx += Math.floor(qz) * 0.37;
  const fx = fract(qx);
  const fz = fract(qz);
  return Math.min(fx, 1 - fx, fz, 1 - fz) / 0.0062;
}

/** 与 scripts/prepare-cottage-atlas.py 的 TREES 顺序一致：前六种整树，后两种灌木。 */
const IMPOSTOR_TREES = 6;
const IMPOSTOR_SHRUBS = 2;

/**
 * 远处植物的公告板：每株一张始终面向镜头的整株贴图。
 * 法线贴图按正视方向烘焙，着色时换到世界方向，受光面随太阳变化。
 */
export function createImpostorMaterial(shared: SharedUniforms, map: THREE.Texture, normalMap: THREE.Texture) {
  const material = new THREE.MeshStandardMaterial({
    map, roughness: 0.85, metalness: 0, alphaTest: 0.42, alphaToCoverage: true, envMapIntensity: 0.85,
  });
  material.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, shared, { uTreeNormal: { value: normalMap } });
    shader.vertexShader = shader.vertexShader
      .replace("#include <common>", /* glsl */ `#include <common>
        // plant: 世界坐标与高度；look: 宽高比、图集格子、左右镜像、明暗。
        attribute vec4 plant;
        attribute vec4 look;
        attribute vec3 hue;
        varying vec3 vRight;
        varying vec3 vToward;
        varying vec3 vHue;
      `)
      .replace("#include <uv_vertex>", /* glsl */ `
        vec2 cell = vec2(mod(look.y, 4.0), floor(look.y / 4.0));
        vec2 corner = vec2(position.x * look.z + 0.5, position.y);
        vMapUv = vec2((cell.x + 0.002 + corner.x * 0.996) / 4.0, 1.0 - (cell.y + 0.998 - corner.y * 0.996) / 2.0);
      `)
      .replace("#include <begin_vertex>", /* glsl */ `
        vec3 toward = normalize(vec3(cameraPosition.x - plant.x, 0.0, cameraPosition.z - plant.z));
        vec3 right = vec3(toward.z, 0.0, -toward.x);
        vec3 transformed = plant.xyz + right * position.x * plant.w * look.x + vec3(0.0, position.y * plant.w, 0.0);
        vRight = right * look.z;
        vToward = toward;
        vHue = hue * look.w;
      `);
    shader.fragmentShader = shader.fragmentShader
      .replace("#include <common>", /* glsl */ `#include <common>
        uniform sampler2D uTreeNormal;
        varying vec3 vRight;
        varying vec3 vToward;
        varying vec3 vHue;
      `)
      .replace("#include <map_fragment>", /* glsl */ `
        diffuseColor *= texture2D(map, vMapUv, -0.5);
        {
          vec2 texel = vMapUv * vec2(textureSize(map, 0));
          float lod = max(0.0, 0.5 * log2(max(dot(dFdx(texel), dFdx(texel)), dot(dFdy(texel), dFdy(texel)))));
          diffuseColor.a *= 1.0 + lod * 0.22;
          diffuseColor.rgb *= vHue;
        }
      `)
      .replace("#include <normal_fragment_maps>", /* glsl */ `
        {
          vec3 baked = texture2D(uTreeNormal, vMapUv).xyz * 2.0 - 1.0;
          vec3 turned = vRight * baked.x + vec3(0.0, baked.y, 0.0) + vToward * baked.z;
          normal = normalize((viewMatrix * vec4(turned, 0.0)).xyz);
        }
      `)
      .replace("#include <lights_physical_pars_fragment>", LEAF_TRANSLUCENCY);
  };
  material.customProgramCacheKey = () => "cottage-impostor";
  return material;
}

/** 田野里的树篱、孤树与小树林，整片只有一次绘制，不投射阴影。 */
export function buildCountryside(material: THREE.Material): THREE.Mesh {
  const rand = seeded(404);
  const plants: number[] = [];
  const looks: number[] = [];
  const hues: number[] = [];
  const plant = (x: number, z: number, height: number, stretch: number, cell: number, tone: number) => {
    plants.push(x, terrainHeight(x, z) - height * 0.02, z, height);
    looks.push(stretch, cell, rand() < 0.5 ? -1 : 1, tone);
    const warm = rand() - 0.5;
    hues.push(1 + warm * 0.22, 1, 1 - warm * 0.2);
  };
  let trees = 0;
  let shrubs = 0;
  for (let i = 0; i < 160000 && (trees < 3600 || shrubs < 5200); i += 1) {
    const angle = rand() * Math.PI * 2;
    const r = 46 + 1100 * Math.pow(rand(), 1.6);
    const x = 3 + Math.cos(angle) * r;
    const z = 3.5 + Math.sin(angle) * r;
    const hedge = hedgeDistance(x, z);
    const copse = r > 90 && fbm2(x * 0.0085 + 60, z * 0.0085, 3) > 0.635;
    const tone = 0.86 + rand() * 0.26;
    if (hedge < 2 && shrubs < 5200) {
      plant(x, z, 2.7 + rand() * 1.8, 1.15 + rand() * 0.5, IMPOSTOR_TREES + Math.floor(rand() * IMPOSTOR_SHRUBS), tone);
      shrubs += 1;
      if (rand() > 0.2) continue;
    }
    if (trees < 3600 && ((hedge < 4 && rand() < 0.36) || copse)) {
      plant(x, z, 7.5 + rand() * 7.5, 0.9 + rand() * 0.25, Math.floor(rand() * IMPOSTOR_TREES), tone);
      trees += 1;
    }
  }
  const quad = new THREE.PlaneGeometry(1, 1).translate(0, 0.5, 0);
  const geometry = new THREE.InstancedBufferGeometry();
  geometry.setIndex(quad.index);
  geometry.setAttribute("position", quad.getAttribute("position"));
  geometry.setAttribute("normal", quad.getAttribute("normal"));
  geometry.setAttribute("uv", quad.getAttribute("uv"));
  geometry.setAttribute("plant", new THREE.InstancedBufferAttribute(new Float32Array(plants), 4));
  geometry.setAttribute("look", new THREE.InstancedBufferAttribute(new Float32Array(looks), 4));
  geometry.setAttribute("hue", new THREE.InstancedBufferAttribute(new Float32Array(hues), 3));
  geometry.instanceCount = plants.length / 4;
  const mesh = new THREE.Mesh(geometry, material);
  mesh.frustumCulled = false;
  mesh.renderOrder = 2;
  return mesh;
}
