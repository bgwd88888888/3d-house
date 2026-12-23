/** 花境、墙面攀援、窗台花箱与院外草甸的种植布置。 */
import * as THREE from "three";
import { CELL, FoliageBatch, SPRIGS, type FoliageCell } from "@/lib/cottage/foliage";
import { HOUSE, HOUSE_FACADES, PORCH } from "@/lib/cottage/house";
import { fbm2, seeded, smoothstep } from "@/lib/cottage/random";
import { GROUND_LEVEL, groundCover, terrainHeight, YARD_CENTER } from "@/lib/cottage/terrain";
import { POTS } from "@/lib/cottage/yard";
import { COTTAGE_YARD } from "@/lib/cottageYard";
import { GARDEN_POND } from "@/lib/gardenPondLayout";

const FLOWER_SIZE: Partial<Record<FoliageCell, [number, number]>> = {
  [CELL.lavender]: [0.52, 0.66],
  [CELL.hydrangea]: [0.8, 1.02],
  [CELL.foxglove]: [0.95, 1.35],
  [CELL.daisy]: [0.4, 0.56],
  [CELL.rosePink]: [0.85, 1.15],
  [CELL.roseWhite]: [0.8, 1.1],
  [CELL.meadow]: [0.42, 0.95],
};

function flower(batch: FoliageBatch, cell: FoliageCell, x: number, z: number, rand: () => number, scale = 1, y = GROUND_LEVEL) {
  const [min, max] = FLOWER_SIZE[cell] ?? [0.5, 0.8];
  const size = (min + rand() * (max - min)) * scale;
  const lean = new THREE.Vector3((rand() - 0.5) * 0.2, 1, (rand() - 0.5) * 0.2).normalize();
  const pale = cell === CELL.roseWhite || cell === CELL.daisy;
  const warm = (pale ? 0.62 : cell === CELL.meadow ? 0.44 : 0.8) + rand() * (cell === CELL.meadow ? 0.34 : 0.2);
  batch.add(cell, "cross", {
    position: [x, y - size * 0.03, z],
    up: lean,
    spin: rand() * Math.PI * 2,
    size: size * (0.9 + rand() * 0.2),
    height: size,
    outward: [(rand() - 0.5) * 0.7, 1, (rand() - 0.5) * 0.7],
    shade: 0.92,
    flex: 0.06,
    color: new THREE.Color(warm, warm * (0.96 + rand() * 0.06), warm * 0.95),
  });
}

/** 花境：后排高、前排矮，同种成片而不是均匀撒点。 */
function borders(batch: FoliageBatch) {
  const rand = seeded(515);
  const tiers: [number, FoliageCell[], number][] = [
    [0.3, [CELL.foxglove, CELL.rosePink, CELL.foxglove, CELL.roseWhite], 0.42],
    [0.66, [CELL.hydrangea, CELL.lavender, CELL.hydrangea, CELL.daisy], 0.4],
    [0.98, [CELL.lavender, CELL.daisy, CELL.lavender, CELL.daisy], 0.3],
  ];
  const run = (length: number, at: (s: number, out: number) => [number, number] | null, seed: number) => {
    tiers.forEach(([out, cells, gap], tier) => {
      for (let s = 0; s < length; s += gap * (0.75 + rand() * 0.5)) {
        const drift = fbm2(s * 0.55 + seed + tier * 9, seed, 2);
        const cell = cells[Math.min(cells.length - 1, Math.floor(drift * 1.35 * cells.length - 0.4 < 0 ? 0 : drift * 1.35 * cells.length - 0.4))];
        const spot = at(s, out + (rand() - 0.5) * 0.24);
        if (spot) flower(batch, cell, spot[0], spot[1], rand);
      }
    });
  };
  const gap = PORCH.halfWidth + 0.42;
  run(HOUSE.halfX * 2, (s, out) => {
    const x = s - HOUSE.halfX;
    return Math.abs(x - HOUSE.doorX) < gap ? null : [x, HOUSE.halfZ + out];
  }, 3);
  run(HOUSE.halfZ * 2, (s, out) => [HOUSE.halfX + out, HOUSE.halfZ - s], 27);

  // 石径两侧的薰衣草镶边，靠近院门处换成雏菊。
  for (const side of [-1, 1]) {
    for (let z = 7.1; z < 14.5; z += 0.33 + rand() * 0.14) {
      // 左侧靠近门廊处、右侧岔路口留出通行的缺口。
      if (side < 0 ? z < 7.9 : z > 8 && z < 9.9) continue;
      flower(batch, z > 12.9 ? CELL.daisy : CELL.lavender, HOUSE.doorX + side * (1.12 + rand() * 0.16), z, rand, 0.92);
    }
  }

  // 院墙内侧断续的花丛与灌木状玫瑰。
  const yard = COTTAGE_YARD;
  const wall = (x: number, z: number, along: number) => {
    const patch = fbm2(along * 0.24, 5.2, 2);
    if (patch < 0.46) return;
    const cell = patch > 0.66 ? CELL.rosePink : patch > 0.58 ? CELL.hydrangea : patch > 0.52 ? CELL.foxglove : CELL.daisy;
    flower(batch, cell, x + (rand() - 0.5) * 0.4, z + (rand() - 0.5) * 0.4, rand);
  };
  for (let x = yard.minX + 0.7; x < yard.maxX - 0.6; x += 0.45) {
    if (Math.abs(x - yard.gateX) > yard.gateHalf + 0.7) wall(x, yard.maxZ - 0.62, x);
    wall(x, yard.minZ + 0.62, x + 60);
  }
  for (let z = yard.minZ + 0.7; z < yard.maxZ - 0.6; z += 0.45) {
    wall(yard.minX + 0.62, z, z + 120);
    if (z < -6 || z > 4.4) wall(yard.maxX - 0.62, z, z + 200);
  }
}

/** 由小枝堆成的圆灌木；法线朝外，受光像一个整体。 */
function shrub(batch: FoliageBatch, x: number, z: number, radius: number, height: number, rand: () => number, tint: THREE.Color, bloom?: FoliageCell) {
  const count = Math.round(70 * radius * radius + 34);
  const up = new THREE.Vector3();
  for (let i = 0; i < count; i += 1) {
    up.set(rand() - 0.5, rand() * 0.95 - 0.12, rand() - 0.5).normalize();
    const reach = 0.42 + rand() * 0.32;
    const outward: [number, number, number] = [up.x, up.y + 0.25, up.z];
    const cell = bloom !== undefined && rand() < 0.4 ? bloom : SPRIGS[Math.floor(rand() * 3)];
    batch.add(cell, "card", {
      position: [x + up.x * radius * reach, GROUND_LEVEL + height * (0.3 + up.y * 0.55 * reach), z + up.z * radius * reach],
      up,
      spin: rand() * 6.28,
      size: radius * (0.52 + rand() * 0.28),
      outward,
      shade: 0.45 + 0.55 * Math.min(1, Math.max(0, up.y * 0.6 + 0.55)),
      flex: 0.03,
      color: cell === bloom ? new THREE.Color(0.74, 0.74, 0.7) : tint.clone().multiplyScalar(0.8 + rand() * 0.35),
    });
  }
}

function shrubs(batch: FoliageBatch) {
  const rand = seeded(808);
  const box = new THREE.Color(0.27, 0.38, 0.23);
  const loose = new THREE.Color(0.38, 0.47, 0.29);
  // 门廊两侧修剪过的黄杨球。
  for (const side of [-1, 1]) shrub(batch, HOUSE.doorX + side * 1.62, HOUSE.halfZ + 1.5, 0.5, 0.86, rand, box);
  const spots: [number, number, number, number, FoliageCell?][] = [
    [-6.7, 5.6, 0.85, 1.25, CELL.rosePink], [6.95, 5.5, 0.8, 1.15, CELL.roseWhite],
    [-11.2, 13.8, 1.05, 1.5], [-9.6, 14.2, 0.8, 1.1, CELL.roseWhite], [17.2, 13.6, 1.1, 1.6], [15.6, 14.1, 0.8, 1.05, CELL.rosePink],
    [-11.3, -7.3, 1.2, 1.9], [-9.2, -7.7, 0.95, 1.5], [7.4, -7.6, 1, 1.6], [9.1, -7.5, 1.2, 1.8, CELL.roseWhite], [-6.9, -5.4, 0.9, 1.4],
  ];
  for (const [x, z, radius, height, bloom] of spots) shrub(batch, x, z, radius, height, rand, loose, bloom);
}

type WallSpot = { position: THREE.Vector3; normal: THREE.Vector3; crowd: number };

/** 沿墙随机生长的藤茎；碰到窗洞就绕行，所以窗户始终露在外面。 */
function climb(facadeIndex: number, options: {
  roots: number[]; stems: number; steps: number; top: number; drift: number; seed: number; reachU: [number, number];
}): WallSpot[] {
  const { matrix, windows, half } = HOUSE_FACADES[facadeIndex];
  const normal = new THREE.Vector3().setFromMatrixColumn(matrix, 2);
  const rand = seeded(options.seed);
  const spots: WallSpot[] = [];
  const blocked = (u: number, v: number) =>
    windows.some((o) => Math.abs(u - o.u) < o.w / 2 + 0.24 && v > o.sill - 0.42 && v < o.sill + o.h + 0.24)
    || (facadeIndex === 0 && Math.abs(u - HOUSE.doorX) < PORCH.halfWidth + 0.02 && v < PORCH.beam + PORCH.rise * 0.7);
  for (let stem = 0; stem < options.stems; stem += 1) {
    let u = options.roots[stem % options.roots.length] + (rand() - 0.5) * 0.5;
    let v = 0.05;
    let heading = (rand() - 0.5) * options.drift;
    const life = options.steps * (0.35 + rand() * 0.65);
    for (let i = 0; i < life; i += 1) {
      heading = THREE.MathUtils.clamp(heading + (rand() - 0.5) * 0.5, -1.35, 1.35);
      let nu = u + Math.sin(heading) * 0.12;
      let nv = v + Math.cos(heading) * 0.12;
      if (blocked(nu, nv)) {
        const side = rand() < 0.5 ? -1 : 1;
        nu = u + side * 0.12;
        nv = v;
        if (blocked(nu, nv)) break;
        heading = side * 0.8;
      }
      if (nv > options.top || nu < options.reachU[0] || nu > options.reachU[1] || Math.abs(nu) > half - 0.05) break;
      u = nu;
      v = nv;
      const density = 1 - i / (life * 1.25);
      if (rand() < density) {
        const ju = u + (rand() - 0.5) * 0.2;
        const jv = v + (rand() - 0.5) * 0.2;
        if (blocked(ju, jv)) continue;
        spots.push({
          position: new THREE.Vector3(ju, jv, 0.03 + rand() * 0.13 * density).applyMatrix4(matrix),
          normal,
          crowd: density,
        });
      }
    }
  }
  return spots;
}

function climbers(batch: FoliageBatch) {
  const rand = seeded(616);
  const cover = (spots: WallSpot[], cells: [FoliageCell, number][], size: [number, number], tint: THREE.Color) => {
    for (const spot of spots) {
      let pick = rand();
      let cell = cells[0][0];
      for (const [candidate, weight] of cells) {
        cell = candidate;
        pick -= weight;
        if (pick <= 0) break;
      }
      const facing = spot.normal.clone()
        .add(new THREE.Vector3((rand() - 0.5) * 0.8, rand() * 0.75, (rand() - 0.5) * 0.8)).normalize();
      const bloom = cell === CELL.rosePink || cell === CELL.roseWhite;
      batch.addFacing(cell, {
        position: spot.position,
        facing,
        roll: (rand() - 0.5) * (bloom ? 1.5 : 6.28),
        size: size[0] + rand() * (size[1] - size[0]),
        outward: [spot.normal.x, 0.5, spot.normal.z],
        shade: 0.62 + rand() * 0.42,
        flex: 0.035,
        color: bloom ? WHITE_TINT : tint.clone().multiplyScalar(0.72 + rand() * 0.5),
      });
    }
  };
  const ivy = new THREE.Color(0.42, 0.52, 0.36);
  const roseLeaf = new THREE.Color(0.42, 0.51, 0.32);
  // 正面左角的老常春藤一直爬到檐口，沿二层窗间铺开。
  cover(climb(0, { roots: [-5.5, -5.2, -4.9], stems: 86, steps: 74, top: 5.0, drift: 1.8, seed: 71, reachU: [-5.75, 0.4] }), [[CELL.ivy, 1]], [0.26, 0.44], ivy);
  // 门廊两侧的藤本月季，在廊顶上方汇合。
  cover(climb(0, { roots: [1.0, 0.85, 3.45], stems: 46, steps: 46, top: 4.95, drift: 1.7, seed: 83, reachU: [0.1, 4.2] }), [[CELL.rosePink, 0.42], [CELL.sprigB, 0.32], [CELL.sprigC, 0.26]], [0.34, 0.56], roseLeaf);
  // 东山墙靠后一片常春藤。
  cover(climb(1, { roots: [3.9, 3.5, 4.1], stems: 60, steps: 66, top: 6.2, drift: 0.8, seed: 97, reachU: [0.2, 4.3] }), [[CELL.ivy, 1]], [0.26, 0.44], ivy);
  cover(climb(2, { roots: [-3.9, 3.8], stems: 44, steps: 56, top: 6.4, drift: 0.8, seed: 109, reachU: [-4.3, 4.3] }), [[CELL.ivy, 1]], [0.26, 0.44], ivy);
  cover(climb(3, { roots: [-5.3, 5.2, 0], stems: 60, steps: 52, top: 5.0, drift: 1.1, seed: 127, reachU: [-5.7, 5.7] }), [[CELL.ivy, 1]], [0.26, 0.44], ivy);
}

const WHITE_TINT = new THREE.Color(0.78, 0.77, 0.74);

function windowBoxes(batch: FoliageBatch) {
  const rand = seeded(919);
  for (const facade of HOUSE_FACADES) {
    const normal = new THREE.Vector3().setFromMatrixColumn(facade.matrix, 2);
    for (const opening of facade.windows) {
      if (!opening.box) continue;
      for (let u = -opening.w / 2 + 0.09; u < opening.w / 2 - 0.05; u += 0.11) {
        const at = new THREE.Vector3(opening.u + u, opening.sill - 0.15, 0.13 + (rand() - 0.5) * 0.06).applyMatrix4(facade.matrix);
        const pick = rand();
        const cell = pick < 0.36 ? CELL.rosePink : pick < 0.62 ? CELL.daisy : pick < 0.8 ? CELL.roseWhite : CELL.hydrangea;
        const lean = normal.clone().multiplyScalar(0.25 + rand() * 0.45).add(new THREE.Vector3(0, 1, 0)).normalize();
        batch.add(cell, "cross", {
          position: at, up: lean, spin: rand() * 6.28, size: 0.27 + rand() * 0.09,
          outward: [normal.x * 0.7, 0.8, normal.z * 0.7], shade: 0.95, flex: 0.03,
        });
        if (rand() < 0.6) {
          // 垂到箱沿外的藤叶。
          batch.addFacing(CELL.ivy, {
            position: at.clone().addScaledVector(normal, 0.14).add(new THREE.Vector3(0, -0.06 - rand() * 0.14, 0)),
            facing: normal, roll: rand() * 6.28, size: 0.17 + rand() * 0.1,
            outward: [normal.x, 0.4, normal.z], shade: 0.8, flex: 0.02,
          });
        }
      }
    }
  }
}

/** 门前陶盆：中间一丛主花，盆沿垂藤。 */
function pots(batch: FoliageBatch) {
  const rand = seeded(303);
  POTS.forEach((pot, i) => {
    const y = pot.base + pot.height * 0.84;
    const main = [CELL.hydrangea, CELL.daisy, CELL.lavender, CELL.rosePink][i];
    for (let k = 0; k < 4; k += 1) {
      const a = k * 1.6 + rand();
      flower(batch, main, pot.x + Math.cos(a) * pot.radius * 0.4, pot.z + Math.sin(a) * pot.radius * 0.4, rand, (pot.radius * 2.6) / (FLOWER_SIZE[main]?.[1] ?? 1), y);
    }
    for (let k = 0; k < 7; k += 1) {
      const a = (k / 7) * Math.PI * 2 + rand() * 0.5;
      const facing = new THREE.Vector3(Math.cos(a), 0.25, Math.sin(a)).normalize();
      batch.addFacing(CELL.ivy, {
        position: new THREE.Vector3(pot.x + facing.x * pot.radius, y - rand() * 0.07, pot.z + facing.z * pot.radius),
        facing, roll: rand() * 6.28, size: pot.radius * (0.7 + rand() * 0.4), outward: [facing.x, 0.6, facing.z], shade: 0.85, flex: 0.02,
      });
    }
  });
}

/** 院墙外未修剪的草甸：抽穗的禾草夹着成片野花，不投影。 */
function meadow(batch: FoliageBatch) {
  const rand = seeded(727);
  for (let i = 0; i < 15000; i += 1) {
    const angle = rand() * Math.PI * 2;
    const r = 13 + 45 * Math.sqrt(rand());
    const x = YARD_CENTER.x + Math.cos(angle) * r;
    const z = YARD_CENTER.z + Math.sin(angle) * r;
    const cover = groundCover(x, z);
    if (cover.meadow < 0.55 || cover.gravel > 0.12 || cover.grass < 0.5) continue;
    const patch = fbm2(x * 0.16 + 9, z * 0.16, 3);
    if (rand() > smoothstep(0.34, 0.68, patch) * 0.9 + 0.06) continue;
    const bloom = fbm2(x * 0.11 - 30, z * 0.11 + 8, 2) > 0.6 && rand() < 0.5;
    const wall = Math.max(COTTAGE_YARD.minX - x, x - COTTAGE_YARD.maxX, COTTAGE_YARD.minZ - z, z - COTTAGE_YARD.maxZ);
    flower(batch, bloom ? CELL.daisy : CELL.meadow, x, z, rand, (wall < 1.2 ? 1.05 : 0.7) + patch * 0.35, terrainHeight(x, z));
  }
}

/** 池边的禾草与落新妇，留出靠石径一侧的视线。 */
function pondside(batch: FoliageBatch) {
  const rand = seeded(454);
  for (let i = 0; i < 46; i += 1) {
    const angle = rand() * Math.PI * 2;
    if (angle > 2.5 && angle < 3.7) continue;
    const r = 1.32 + rand() * 0.3;
    const x = GARDEN_POND.x + Math.cos(angle) * (GARDEN_POND.waterRx * r + 0.1);
    const z = GARDEN_POND.z + Math.sin(angle) * (GARDEN_POND.waterRz * r + 0.1);
    const cell = rand() < 0.62 ? CELL.meadow : rand() < 0.5 ? CELL.lavender : CELL.daisy;
    flower(batch, cell, x, z, rand, 0.72);
  }
}

export function buildPlanting(foliage: THREE.Material) {
  const beds = new FoliageBatch();
  borders(beds);
  shrubs(beds);
  climbers(beds);
  windowBoxes(beds);
  pots(beds);
  pondside(beds);
  const wild = new FoliageBatch();
  meadow(wild);
  return [...beds.build(foliage, true), ...wild.build(foliage, false)];
}
