/**
 * 石砌小屋的几何。
 *
 * 占地与 DEFAULT_HOUSE_SPEC 相同（人物寻路、花境和旧入口坐标继续有效），
 * 立面改为一层半的真实尺度：门高 2.15 米，上下两层窗，山墙压顶石与两座烟囱。
 * 每面墙用局部坐标 (u 沿墙, v 向上, n 向外) 搭建，再整体变换到世界，四面共用同一套构件。
 */
import * as THREE from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import { seeded } from "@/lib/cottage/random";
import { DEFAULT_HOUSE_SPEC } from "@/lib/geoBuildings";
import { mergeGeometryParts } from "@/lib/mergeGeometryParts";

const { width: W, depth: D, wallHeight: EAVE, roofHeight: RISE } = DEFAULT_HOUSE_SPEC;
export const HOUSE = {
  halfX: W / 2,
  halfZ: D / 2,
  eave: EAVE,
  ridge: EAVE + RISE,
  doorX: DEFAULT_HOUSE_SPEC.door.offsetX,
  floor: 0.24,
} as const;

const WALL = 0.5;
const SLOPE = RISE / (D / 2);
const PITCH = Math.atan(SLOPE);
const OVERHANG = 0.36;
const ROOF_LIFT = 0.13;
const PARAPET = 0.42;
const RECESS = 0.17;
const DOOR = { width: 1.08, height: 2.14 } as const;

export type HousePart =
  | "stone" | "ashlar" | "paint" | "door" | "oak" | "iron" | "clay" | "lead" | "glass" | "dark";
export type HouseGeometry = Partial<Record<HousePart, THREE.BufferGeometry>>;

type Opening = { u: number; sill: number; w: number; h: number; mullion?: boolean; box?: boolean };
type Facade = {
  matrix: THREE.Matrix4;
  half: number;
  gable: boolean;
  windows: Opening[];
  door?: number;
};

type Bucket = Record<HousePart, THREE.BufferGeometry[]>;

function facadeMatrix(normal: [number, number, number], origin: [number, number, number]) {
  const n = new THREE.Vector3(...normal);
  const v = new THREE.Vector3(0, 1, 0);
  const u = new THREE.Vector3().crossVectors(v, n);
  return new THREE.Matrix4().makeBasis(u, v, n).setPosition(...origin);
}

/** 窗洞排布；u 以各立面中心为原点，从室外看向右为正。 */
export const HOUSE_FACADES: Facade[] = [
  {
    matrix: facadeMatrix([0, 0, 1], [0, 0, D / 2]),
    half: W / 2,
    gable: false,
    door: HOUSE.doorX,
    windows: [
      { u: -3.75, sill: 0.98, w: 1.5, h: 1.24, mullion: true, box: true },
      { u: -0.75, sill: 0.98, w: 1.5, h: 1.24, mullion: true, box: true },
      { u: 4.55, sill: 0.98, w: 0.95, h: 1.24 },
      { u: -3.75, sill: 3.34, w: 1.12, h: 1.04 },
      { u: -0.75, sill: 3.34, w: 1.12, h: 1.04 },
      { u: 2.25, sill: 3.34, w: 1.12, h: 1.04 },
      { u: 4.55, sill: 3.34, w: 0.86, h: 1.04 },
    ],
  },
  {
    matrix: facadeMatrix([1, 0, 0], [W / 2, 0, 0]),
    half: D / 2,
    gable: true,
    windows: [
      { u: -2.05, sill: 0.98, w: 1.3, h: 1.24, mullion: true, box: true },
      { u: 1.75, sill: 0.98, w: 1.3, h: 1.24, mullion: true },
      { u: 0, sill: 3.5, w: 1.12, h: 1.08 },
      { u: 0, sill: 6.05, w: 0.56, h: 0.72 },
    ],
  },
  {
    matrix: facadeMatrix([-1, 0, 0], [-W / 2, 0, 0]),
    half: D / 2,
    gable: true,
    windows: [
      { u: -1.8, sill: 0.98, w: 1.3, h: 1.24, mullion: true },
      { u: 1.9, sill: 0.98, w: 1.3, h: 1.24, mullion: true },
      { u: 0, sill: 3.5, w: 1.12, h: 1.08 },
      { u: 0, sill: 6.05, w: 0.56, h: 0.72 },
    ],
  },
  {
    matrix: facadeMatrix([0, 0, -1], [0, 0, -D / 2]),
    half: W / 2,
    gable: false,
    windows: [
      { u: -3, sill: 0.98, w: 1.3, h: 1.24, mullion: true },
      { u: 2.6, sill: 0.98, w: 1.3, h: 1.24, mullion: true },
      { u: -3, sill: 3.34, w: 1.12, h: 1.04 },
      { u: 2.6, sill: 3.34, w: 1.12, h: 1.04 },
    ],
  },
];

function block(w: number, h: number, d: number, x: number, y: number, z: number, radius = 0) {
  const geometry = radius > 0
    ? new RoundedBoxGeometry(w, h, d, 2, Math.min(radius, w / 2.01, h / 2.01, d / 2.01))
    : new THREE.BoxGeometry(w, h, d);
  return geometry.translate(x, y, z);
}

/** 按主要朝向用世界坐标投影 UV（单位米），墙角两侧的石层自然对齐。 */
function projectUv(geometry: THREE.BufferGeometry, scale: number): THREE.BufferGeometry {
  const position = geometry.getAttribute("position");
  const normal = geometry.getAttribute("normal");
  const uv = new Float32Array(position.count * 2);
  for (let i = 0; i < position.count; i += 1) {
    const nx = Math.abs(normal.getX(i));
    const ny = Math.abs(normal.getY(i));
    const nz = Math.abs(normal.getZ(i));
    const x = position.getX(i);
    const y = position.getY(i);
    const z = position.getZ(i);
    if (ny > nx && ny > nz) uv.set([x / scale, z / scale], i * 2);
    else if (nx > nz) uv.set([(z + 1.3) / scale, y / scale], i * 2);
    else uv.set([x / scale, y / scale], i * 2);
  }
  geometry.setAttribute("uv", new THREE.BufferAttribute(uv, 2));
  return geometry;
}

function rectPath(u: number, y: number, w: number, h: number) {
  const path = new THREE.Path();
  path.moveTo(u - w / 2, y);
  path.lineTo(u - w / 2, y + h);
  path.lineTo(u + w / 2, y + h);
  path.lineTo(u + w / 2, y);
  path.closePath();
  return path;
}

/** 窗玻璃：每块小玻璃单独成面并有极小的倾角，反射像旧玻璃一样错开。 */
function glassPane(u: number, y: number, w: number, h: number, z: number, window: Opening, seed: number, rand: () => number) {
  const geometry = new THREE.PlaneGeometry(w, h);
  const position = geometry.getAttribute("position");
  const local = new Float32Array(4 * 4);
  const info = new Float32Array(4 * 2);
  const cx = window.u;
  const cy = window.sill + window.h / 2;
  for (let i = 0; i < 4; i += 1) {
    local.set([position.getX(i) + u - cx, position.getY(i) + y - cy, window.w, window.h], i * 4);
    info.set([seed, window.sill > 3 ? 1 : 0], i * 2);
  }
  geometry.setAttribute("pane", new THREE.BufferAttribute(local, 4));
  geometry.setAttribute("room", new THREE.BufferAttribute(info, 2));
  geometry.rotateX((rand() - 0.5) * 0.02);
  geometry.rotateY((rand() - 0.5) * 0.026);
  geometry.translate(u, y, z);
  return geometry;
}

function addWindow(parts: Bucket, opening: Opening, seed: number, rand: () => number) {
  const { u, sill, w, h } = opening;
  const mid = sill + h / 2;
  // 石质窗套：窗台外挑带滴水，过梁为整石。
  parts.ashlar.push(
    block(w + 0.34, 0.11, 0.36, u, sill - 0.055, -0.1, 0.014),
    block(w + 0.44, 0.24, 0.3, u, sill + h + 0.12, -0.124, 0.016),
    block(0.13, h, 0.3, u - w / 2 - 0.02, mid, -0.128, 0.012),
    block(0.13, h, 0.3, u + w / 2 + 0.02, mid, -0.128, 0.012),
  );
  const clear = w - 0.09;
  const lights = opening.mullion ? 2 : 1;
  const mullion = opening.mullion ? 0.12 : 0;
  if (opening.mullion) parts.ashlar.push(block(0.12, h, 0.2, u, mid, -0.12, 0.014));
  const lightW = (clear - mullion) / lights;
  for (let i = 0; i < lights; i += 1) {
    const cx = u - clear / 2 + lightW * (i + 0.5) + mullion * i;
    addCasement(parts, opening, cx, mid, lightW, h, seed, rand);
  }
  // 窗洞深处的底板，防止从侧面看穿。
  parts.dark.push(block(w + 0.04, h + 0.04, 0.03, u, mid, -WALL + 0.02));
}

function addCasement(
  parts: Bucket, opening: Opening, cx: number, cy: number, w: number, h: number, seed: number, rand: () => number,
) {
  const z = -RECESS;
  const frame = 0.042;
  const sash = 0.048;
  parts.paint.push(
    block(frame, h, 0.085, cx - w / 2 + frame / 2, cy, z, 0.006),
    block(frame, h, 0.085, cx + w / 2 - frame / 2, cy, z, 0.006),
    block(w, frame, 0.085, cx, cy + h / 2 - frame / 2, z, 0.006),
    block(w, frame * 1.25, 0.1, cx, cy - h / 2 + frame * 0.62, z + 0.008, 0.006),
  );
  const iw = w - frame * 2 - 0.008;
  const ih = h - frame * 2.25 - 0.008;
  const iy = cy + frame * 0.12;
  parts.paint.push(
    block(sash, ih, 0.05, cx - iw / 2 + sash / 2, iy, z + 0.014, 0.007),
    block(sash, ih, 0.05, cx + iw / 2 - sash / 2, iy, z + 0.014, 0.007),
    block(iw, sash, 0.05, cx, iy + ih / 2 - sash / 2, z + 0.014, 0.007),
    block(iw, sash * 1.2, 0.05, cx, iy - ih / 2 + sash * 0.6, z + 0.014, 0.007),
  );
  const gw = iw - sash * 2;
  const gh = ih - sash * 2.2;
  const gy = iy + sash * 0.1;
  const columns = Math.max(2, Math.round(gw / 0.3));
  const rows = Math.max(2, Math.round(gh / 0.33));
  for (let c = 1; c < columns; c += 1) {
    parts.paint.push(block(0.02, gh, 0.034, cx - gw / 2 + (gw * c) / columns, gy, z + 0.012));
  }
  for (let r = 1; r < rows; r += 1) {
    parts.paint.push(block(gw, 0.02, 0.034, cx, gy - gh / 2 + (gh * r) / rows, z + 0.012));
  }
  for (let c = 0; c < columns; c += 1) {
    for (let r = 0; r < rows; r += 1) {
      parts.glass.push(glassPane(
        cx - gw / 2 + (gw * (c + 0.5)) / columns,
        gy - gh / 2 + (gh * (r + 0.5)) / rows,
        gw / columns, gh / rows, z + 0.006, opening, seed, rand,
      ));
    }
  }
  // 铸铁风撑与把手。
  parts.iron.push(block(0.014, 0.1, 0.03, cx + iw / 2 - sash / 2, cy - h * 0.04, z + 0.052, 0.005));
}

/** 窗下木质花箱，由铁托支承；花由植被层种入。 */
function addWindowBox(parts: Bucket, opening: Opening) {
  const { u, sill, w } = opening;
  const y = sill - 0.24;
  parts.oak.push(
    block(w + 0.02, 0.2, 0.025, u, y, 0.235, 0.004),
    block(w + 0.02, 0.2, 0.025, u, y, 0.045, 0.004),
    block(0.025, 0.2, 0.21, u - w / 2, y, 0.14, 0.004),
    block(0.025, 0.2, 0.21, u + w / 2, y, 0.14, 0.004),
    block(w + 0.06, 0.022, 0.24, u, y + 0.1, 0.14, 0.006),
  );
  parts.dark.push(block(w - 0.02, 0.02, 0.18, u, y + 0.105, 0.14));
  for (const side of [-1, 1]) {
    parts.iron.push(
      block(0.025, 0.025, 0.24, u + side * w * 0.36, y - 0.115, 0.13),
      block(0.025, 0.2, 0.025, u + side * w * 0.36, y - 0.2, 0.02),
    );
  }
}

function addDoor(parts: Bucket, u: number) {
  const { width: w, height: h } = DOOR;
  const y0 = HOUSE.floor;
  const z = -0.16;
  parts.ashlar.push(
    block(0.15, h, 0.32, u - w / 2 - 0.09, y0 + h / 2, -0.13, 0.014),
    block(0.15, h, 0.32, u + w / 2 + 0.09, y0 + h / 2, -0.13, 0.014),
    block(w + 0.62, 0.26, 0.32, u, y0 + h + 0.13, -0.125, 0.018),
    block(w + 0.36, 0.07, 0.46, u, y0 - 0.02, -0.1, 0.012),
  );
  parts.oak.push(
    block(0.07, h, 0.12, u - w / 2 + 0.02, y0 + h / 2, z, 0.008),
    block(0.07, h, 0.12, u + w / 2 - 0.02, y0 + h / 2, z, 0.008),
    block(w, 0.07, 0.12, u, y0 + h - 0.035, z, 0.008),
  );
  // 企口木板门：板缝由倒角自然形成，上部开四格小窗。
  const leaf = w - 0.11;
  const boards = 7;
  const bw = leaf / boards;
  const lightW = bw * 3;
  const lightH = 0.46;
  const lightY = y0 + h - 0.52;
  for (let i = 0; i < boards; i += 1) {
    const x = u - leaf / 2 + bw * (i + 0.5);
    const inLight = Math.abs(i - (boards - 1) / 2) < 1.5;
    if (!inLight) {
      parts.door.push(block(bw - 0.003, h - 0.1, 0.045, x, y0 + (h - 0.1) / 2 + 0.012, z + 0.01, 0.007));
      continue;
    }
    const lower = lightY - lightH / 2 - y0 - 0.012;
    parts.door.push(
      block(bw - 0.003, lower, 0.045, x, y0 + 0.012 + lower / 2, z + 0.01, 0.007),
      block(bw - 0.003, 0.2, 0.045, x, lightY + lightH / 2 + 0.1, z + 0.01, 0.007),
    );
  }
  const light: Opening = { u, sill: lightY - lightH / 2, w: lightW, h: lightH };
  parts.door.push(
    block(lightW + 0.06, 0.04, 0.065, u, lightY + lightH / 2, z + 0.014, 0.008),
    block(lightW + 0.06, 0.05, 0.075, u, lightY - lightH / 2, z + 0.018, 0.008),
    block(0.04, lightH, 0.065, u - lightW / 2, lightY, z + 0.014, 0.008),
    block(0.04, lightH, 0.065, u + lightW / 2, lightY, z + 0.014, 0.008),
    block(0.02, lightH, 0.045, u, lightY, z + 0.012),
    block(lightW, 0.02, 0.045, u, lightY, z + 0.012),
  );
  const rand = seeded(5);
  for (const sx of [-1, 1]) {
    for (const sy of [-1, 1]) {
      parts.glass.push(glassPane(u + (sx * lightW) / 4, lightY + (sy * lightH) / 4, lightW / 2, lightH / 2, z + 0.004, light, 3, rand));
    }
  }
  // 长铁铰链、门环、信箱口。
  for (const y of [y0 + 0.34, y0 + 1.38]) {
    parts.iron.push(block(leaf * 0.72, 0.042, 0.012, u - leaf * 0.12, y, z + 0.038, 0.004));
    for (let i = 0; i < 4; i += 1) {
      const stud = new THREE.SphereGeometry(0.011, 8, 6);
      stud.translate(u - leaf * 0.42 + i * leaf * 0.2, y, z + 0.046);
      parts.iron.push(stud);
    }
  }
  const ring = new THREE.TorusGeometry(0.05, 0.008, 8, 20).translate(u + leaf * 0.38, y0 + 1.02, z + 0.056);
  parts.iron.push(
    ring,
    block(0.05, 0.16, 0.012, u + leaf * 0.38, y0 + 1.05, z + 0.038, 0.004),
    block(0.24, 0.065, 0.014, u, y0 + 0.92, z + 0.038, 0.005),
  );
  parts.dark.push(block(w + 0.1, h + 0.05, 0.03, u, y0 + h / 2, -WALL + 0.02));
}

function addFacade(parts: Bucket, facade: Facade, index: number) {
  const { half, gable, windows, door } = facade;
  const local: Bucket = emptyBucket();
  const shape = new THREE.Shape();
  shape.moveTo(-half, -0.3);
  shape.lineTo(half, -0.3);
  if (gable) {
    // 山墙高出屋面，由压顶石收口。
    const lift = ROOF_LIFT + 0.17;
    shape.lineTo(half, EAVE + lift);
    shape.lineTo(0, EAVE + RISE + lift + 0.03);
    shape.lineTo(-half, EAVE + lift);
  } else {
    shape.lineTo(half, EAVE);
    shape.lineTo(-half, EAVE);
  }
  shape.closePath();
  for (const o of windows) shape.holes.push(rectPath(o.u, o.sill, o.w, o.h));
  if (door !== undefined) shape.holes.push(rectPath(door, HOUSE.floor - 0.02, DOOR.width, DOOR.height + 0.02));
  local.stone.push(new THREE.ExtrudeGeometry(shape, { depth: WALL, bevelEnabled: false }).translate(0, 0, -WALL));

  const rand = seeded(300 + index);
  windows.forEach((opening, i) => {
    addWindow(local, opening, index * 7 + i, rand);
    if (opening.box) addWindowBox(local, opening);
  });
  if (door !== undefined) addDoor(local, door);

  // 粗石勒脚，上缘做斜面排水。
  const plinth = (from: number, to: number) => {
    const w = to - from;
    if (w <= 0) return;
    local.stone.push(block(w, 0.62, 0.07, (from + to) / 2, 0.01, 0.035));
    const cap = new THREE.BoxGeometry(w, 0.055, 0.09);
    cap.rotateX(0.45).translate((from + to) / 2, 0.325, 0.03);
    local.ashlar.push(cap);
  };
  if (door === undefined) plinth(-half - 0.07, half + 0.07);
  else {
    plinth(-half - 0.07, door - DOOR.width / 2 - 0.18);
    plinth(door + DOOR.width / 2 + 0.18, half + 0.07);
  }

  for (const [key, list] of Object.entries(local) as [HousePart, THREE.BufferGeometry[]][]) {
    for (const geometry of list) parts[key].push(geometry.applyMatrix4(facade.matrix));
  }
}

function emptyBucket(): Bucket {
  return { stone: [], ashlar: [], paint: [], door: [], oak: [], iron: [], clay: [], lead: [], glass: [], dark: [] };
}

/** 转角石长短交错；每块尺寸略有出入。 */
function addQuoins(parts: Bucket) {
  const rand = seeded(61);
  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      let y = 0.36;
      let long = sx * sz > 0;
      while (y < EAVE - 0.02) {
        const h = Math.min(0.25 + rand() * 0.11, EAVE + 0.02 - y);
        const a = long ? 0.52 + rand() * 0.1 : 0.29 + rand() * 0.05;
        const b = long ? 0.29 + rand() * 0.05 : 0.52 + rand() * 0.1;
        const out = 0.022 + rand() * 0.012;
        parts.ashlar.push(block(
          a, h - 0.012, b,
          sx * (HOUSE.halfX + out - a / 2), y + h / 2, sz * (HOUSE.halfZ + out - b / 2), 0.018,
        ));
        y += h;
        long = !long;
      }
    }
  }
}

function addParapets(parts: Bucket) {
  const rand = seeded(83);
  const length = Math.hypot(HOUSE.halfZ, RISE);
  for (const sx of [-1, 1]) {
    const x = sx * (HOUSE.halfX - WALL / 2 + 0.02);
    for (const sz of [-1, 1]) {
      const stones = 8;
      for (let i = 0; i < stones; i += 1) {
        const step = length / stones;
        const slab = new RoundedBoxGeometry(WALL + 0.12, 0.085, step - 0.008, 2, 0.02);
        slab.rotateX(sz * PITCH);
        const t = (i + 0.5) / stones;
        slab.translate(x, EAVE + RISE * t + ROOF_LIFT + 0.225 + (rand() - 0.5) * 0.008, sz * HOUSE.halfZ * (1 - t));
        parts.ashlar.push(slab);
      }
      // 山墙脚的托石承住压顶。
      parts.ashlar.push(
        block(WALL + 0.12, 0.26, 0.44, x, EAVE + 0.17, sz * (HOUSE.halfZ + 0.1), 0.03),
        block(WALL + 0.06, 0.2, 0.26, x, EAVE - 0.05, sz * (HOUSE.halfZ + 0.04), 0.05),
      );
    }
    parts.ashlar.push(block(WALL + 0.13, 0.16, 0.34, x, HOUSE.ridge + ROOF_LIFT + 0.25, 0, 0.04));
  }
}

function addChimney(parts: Bucket, x: number, top: number) {
  const w = 0.86;
  const d = 1.12;
  const base = HOUSE.ridge - 0.9;
  parts.stone.push(block(w, top - base, d, x, (top + base) / 2, 0));
  parts.ashlar.push(
    block(w + 0.1, 0.09, d + 0.1, x, HOUSE.ridge + 0.62, 0, 0.02),
    block(w + 0.12, 0.08, d + 0.12, x, top - 0.04, 0, 0.02),
    block(w + 0.24, 0.1, d + 0.24, x, top + 0.05, 0, 0.025),
  );
  parts.lead.push(block(w + 0.05, 0.16, d + 0.05, x, HOUSE.ridge + 0.02, 0));
  for (const sz of [-1, 1]) {
    const profile = [
      [0.15, 0], [0.155, 0.06], [0.125, 0.1], [0.112, 0.46], [0.138, 0.5], [0.142, 0.57], [0.118, 0.6], [0.095, 0.58], [0.09, 0.2],
    ].map(([r, y]) => new THREE.Vector2(r, y));
    parts.clay.push(new THREE.LatheGeometry(profile, 24).translate(x, top + 0.1, sz * 0.27));
    parts.dark.push(new THREE.CylinderGeometry(0.095, 0.095, 0.02, 16).translate(x, top + 0.32, sz * 0.27));
  }
}

function addEaves(parts: Bucket) {
  const eaveY = EAVE + ROOF_LIFT - SLOPE * OVERHANG;
  const span = W - PARAPET * 2 - 0.1;
  for (const sz of [-1, 1]) {
    const z = sz * (HOUSE.halfZ + OVERHANG);
    parts.oak.push(block(span, 0.14, 0.03, 0, eaveY - 0.13, z - sz * 0.05));
    for (let x = -span / 2 + 0.2; x < span / 2; x += 0.42) {
      const rafter = new THREE.BoxGeometry(0.065, 0.11, 0.62);
      rafter.rotateX(sz * PITCH).translate(x, eaveY + 0.06, sz * (HOUSE.halfZ + 0.14));
      parts.oak.push(rafter);
    }
    // 半圆铸铁檐沟与吊钩。
    const gutter = new THREE.CylinderGeometry(0.066, 0.066, span, 14, 1, true, 0, Math.PI);
    gutter.rotateY(Math.PI / 2).rotateZ(Math.PI / 2);
    const lip = gutter.getAttribute("position");
    let minY = 0;
    for (let i = 0; i < lip.count; i += 1) minY = Math.min(minY, lip.getY(i));
    if (minY > -0.05) gutter.rotateX(Math.PI);
    gutter.translate(0, eaveY - 0.05, z + sz * 0.05);
    parts.iron.push(gutter);
    for (let x = -span / 2 + 0.4; x < span / 2; x += 0.9) {
      parts.iron.push(new THREE.TorusGeometry(0.071, 0.006, 6, 12, Math.PI).rotateY(Math.PI / 2).rotateX(Math.PI).translate(x, eaveY - 0.05, z + sz * 0.05));
    }
    const px = sz > 0 ? -HOUSE.halfX + 0.62 : HOUSE.halfX - 0.62;
    const wallZ = sz * (HOUSE.halfZ + 0.09);
    const path = new THREE.CatmullRomCurve3([
      new THREE.Vector3(px, eaveY - 0.1, z + sz * 0.05),
      new THREE.Vector3(px, eaveY - 0.24, z + sz * 0.04),
      new THREE.Vector3(px, eaveY - 0.46, wallZ + sz * 0.05),
      new THREE.Vector3(px, eaveY - 0.62, wallZ),
      new THREE.Vector3(px, 2.6, wallZ),
      new THREE.Vector3(px, 0.4, wallZ),
      new THREE.Vector3(px, 0.2, wallZ + sz * 0.03),
      new THREE.Vector3(px, 0.1, wallZ + sz * 0.16),
    ], false, "centripetal");
    parts.iron.push(new THREE.TubeGeometry(path, 60, 0.038, 10));
    for (const y of [0.8, 2.5, 4.1]) parts.iron.push(block(0.13, 0.05, 0.1, px, y, wallZ - sz * 0.02, 0.008));
  }
}

export const PORCH = {
  halfWidth: 0.98,
  depth: 1.28,
  beam: 2.5,
  rise: 0.66,
} as const;

/** 橡木门廊：两柱、斜撑、小人字顶，瓦片与主屋顶同一做法。 */
function addPorch(parts: Bucket) {
  const x0 = HOUSE.doorX;
  const front = HOUSE.halfZ + PORCH.depth;
  const { halfWidth: hw, beam } = PORCH;
  const post = 0.125;
  for (const s of [-1, 1]) {
    parts.ashlar.push(block(0.26, 0.3, 0.26, x0 + s * hw, 0.12, front - 0.12, 0.03));
    parts.oak.push(
      block(post, beam - 0.27, post, x0 + s * hw, (beam + 0.27) / 2, front - 0.12, 0.012),
      block(0.11, 0.13, PORCH.depth, x0 + s * hw, beam + 0.02, HOUSE.halfZ + PORCH.depth / 2, 0.01),
      block(0.09, beam - 0.3, 0.05, x0 + s * hw, (beam + 0.3) / 2, HOUSE.halfZ + 0.03, 0.008),
    );
    const brace = new THREE.BoxGeometry(0.075, 0.6, 0.065);
    brace.rotateZ(s * 0.78).translate(x0 + s * (hw - 0.24), beam - 0.24, front - 0.12);
    parts.oak.push(brace);
    const slope = Math.hypot(hw + 0.2, PORCH.rise + 0.13);
    const angle = Math.atan2(PORCH.rise + 0.13, hw + 0.2);
    // 屋面衬板与博风板。
    const deck = new THREE.BoxGeometry(slope, 0.03, PORCH.depth + 0.2);
    deck.rotateZ(-s * angle).translate(x0 + (s * (hw + 0.2)) / 2, beam + 0.08 + (PORCH.rise + 0.02) / 2, HOUSE.halfZ + PORCH.depth / 2 + 0.08);
    const barge = new THREE.BoxGeometry(slope, 0.13, 0.03);
    barge.rotateZ(-s * angle).translate(x0 + (s * (hw + 0.2)) / 2, beam + 0.05 + PORCH.rise / 2, front + 0.18);
    parts.oak.push(deck, barge);
  }
  parts.oak.push(
    block(hw * 2 + 0.24, 0.14, 0.12, x0, beam + 0.02, front - 0.12, 0.012),
    block(0.1, PORCH.rise, 0.1, x0, beam + PORCH.rise / 2, front - 0.12, 0.01),
  );
  // 磨圆的石灰岩台阶与门槛石。
  parts.ashlar.push(
    block(2.3, 0.26, 1.5, x0, 0.09, HOUSE.halfZ + 0.74, 0.035),
    block(1.7, 0.16, 0.5, x0, 0.03, HOUSE.halfZ + 1.7, 0.035),
  );
  // 门廊灯：四坡铁皮罩、玻璃由 lamp 网格单独绘制。
  const lx = x0 + hw + 0.32;
  const lz = HOUSE.halfZ;
  parts.iron.push(
    block(0.1, 0.2, 0.02, lx, 2.04, lz + 0.01, 0.006),
    block(0.022, 0.022, 0.2, lx, 2.13, lz + 0.1),
    new THREE.ConeGeometry(0.115, 0.09, 4).rotateY(Math.PI / 4).translate(lx, 2.09, lz + 0.18),
    block(0.13, 0.014, 0.13, lx, 1.83, lz + 0.18),
  );
  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) parts.iron.push(block(0.012, 0.22, 0.012, lx + sx * 0.056, 1.94, lz + 0.18 + sz * 0.056));
  }
}

/** 东烟囱靠前一只陶管的管口。 */
export const CHIMNEY_TOP: [number, number, number] = [HOUSE.halfX - 0.5, HOUSE.ridge + 2.2, 0.27];
export const LANTERN_POSITION: [number, number, number] = [HOUSE.doorX + PORCH.halfWidth + 0.32, 1.94, HOUSE.halfZ + 0.18];

export function buildHouse(): HouseGeometry {
  const parts = emptyBucket();
  HOUSE_FACADES.forEach((facade, index) => addFacade(parts, facade, index));
  addQuoins(parts);
  addParapets(parts);
  addChimney(parts, HOUSE.halfX - 0.5, HOUSE.ridge + 1.5);
  addChimney(parts, -HOUSE.halfX + 0.5, HOUSE.ridge + 1.25);
  addEaves(parts);
  addPorch(parts);

  // 瓦下衬面：遮住瓦片接缝，也挡住进入阁楼的光。
  const slopeLength = (HOUSE.halfZ + OVERHANG) / Math.cos(PITCH);
  for (const sz of [-1, 1]) {
    const deck = new THREE.BoxGeometry(W - PARAPET * 2 + 0.1, 0.05, slopeLength);
    deck.rotateX(sz * PITCH);
    deck.translate(0, HOUSE.ridge + ROOF_LIFT - 0.09 - (SLOPE * (HOUSE.halfZ + OVERHANG)) / 2, (sz * (HOUSE.halfZ + OVERHANG)) / 2);
    parts.dark.push(deck);
  }

  const scale: Partial<Record<HousePart, number>> = { stone: 3.2, ashlar: 2.4, oak: 0.9, door: 0.9, paint: 0.9, clay: 1, lead: 1, iron: 1, dark: 1 };
  const result: HouseGeometry = {};
  for (const [key, list] of Object.entries(parts) as [HousePart, THREE.BufferGeometry[]][]) {
    const merged = mergeGeometryParts(list);
    if (!merged) continue;
    if (scale[key]) projectUv(merged, scale[key]);
    result[key] = merged;
  }
  return result;
}

/** 平瓦：横向微拱、下缘略翘，约 0.21 x 0.3 米。 */
export function makeTileGeometry(): THREE.BufferGeometry {
  const w = 0.205;
  const l = 0.31;
  const t = 0.015;
  const columns = 3;
  const positions: number[] = [];
  const index: number[] = [];
  const camber = (u: number) => 0.009 * (1 - (u * 2 - 1) ** 2);
  for (const top of [1, 0]) {
    for (const row of [0, 1]) {
      for (let c = 0; c <= columns; c += 1) {
        const u = c / columns;
        // 下缘两角略圆，成排后檐线不会过分笔直。
        const round = row === 1 ? -0.012 * Math.pow(Math.abs(u * 2 - 1), 3) : 0;
        positions.push((u - 0.5) * w, camber(u) + (top ? t : 0) + row * 0.004, (row - 0.5) * l + round);
      }
    }
  }
  const n = columns + 1;
  for (let c = 0; c < columns; c += 1) {
    index.push(c, n + c, c + 1, c + 1, n + c, n + c + 1);
    const a = n + c;
    const b = 3 * n + c;
    index.push(a, b, a + 1, a + 1, b, b + 1);
  }
  for (const side of [0, columns]) {
    const a = side;
    const b = n + side;
    const c = 2 * n + side;
    const d = 3 * n + side;
    if (side === 0) index.push(a, c, b, b, c, d);
    else index.push(a, b, c, b, d, c);
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
  geometry.setIndex(index);
  const flat = geometry.toNonIndexed();
  geometry.dispose();
  flat.computeVertexNormals();
  return flat;
}

export type TileLayout = { matrices: THREE.Matrix4[]; colors: THREE.Color[] };

const TILE_COLORS = ["#8a4f37", "#7c4632", "#955c40", "#6f4434", "#a06a4b", "#7d5540", "#66443a", "#8d6650"];

/** 逐片铺瓦：搭接、错缝、轻微歪斜，老屋脊中段略微下垂。 */
export function layRoofTiles(): TileLayout {
  const rand = seeded(2024);
  const matrices: THREE.Matrix4[] = [];
  const colors: THREE.Color[] = [];
  const palette = TILE_COLORS.map((c) => new THREE.Color(c));
  const dummy = new THREE.Object3D();
  const place = (matrix: THREE.Matrix4, along: number, across: number) => {
    matrices.push(matrix);
    const streak = Math.sin(across * 1.7) * 0.5 + Math.sin(across * 0.6 + along) * 0.5;
    colors.push(palette[Math.floor(rand() * palette.length)].clone().multiplyScalar(0.82 + rand() * 0.34 + streak * 0.05));
  };
  const slab = (
    origin: THREE.Vector3, yaw: number, pitch: number, width: number, length: number, sag: boolean,
  ) => {
    const exposure = 0.152;
    const step = 0.21;
    const rows = Math.ceil(length / exposure);
    const columns = Math.ceil(width / step);
    for (let r = 0; r < rows; r += 1) {
      const shift = r % 2 ? 0.5 : 0;
      for (let c = 0; c <= columns; c += 1) {
        const x = (c + shift) * step - width / 2 - step * 0.25;
        if (Math.abs(x) > width / 2 + 0.02) continue;
        const down = length - r * exposure - 0.15;
        if (down < 0.07) continue;
        dummy.position.set(x + (rand() - 0.5) * 0.007, 0, down + (rand() - 0.5) * 0.009);
        dummy.rotation.set(-0.075 + (rand() - 0.5) * 0.022, (rand() - 0.5) * 0.035, (rand() - 0.5) * 0.03);
        if (rand() < 0.008) dummy.rotation.y += (rand() - 0.5) * 0.24;
        dummy.position.y = 0.01 + rand() * 0.005;
        dummy.updateMatrix();
        const matrix = new THREE.Matrix4().makeRotationX(pitch).multiply(dummy.matrix);
        matrix.premultiply(new THREE.Matrix4().makeRotationY(yaw)).premultiply(new THREE.Matrix4().makeTranslation(origin));
        if (sag) {
          const u = x / (width / 2);
          matrix.elements[13] -= 0.055 * (1 - u * u) * (1 - (down / length) * 0.55) + 0.012 * Math.sin(x * 2.1 + r * 0.13);
        }
        place(matrix, r * 0.2, x);
      }
    }
  };
  const length = (HOUSE.halfZ + OVERHANG + 0.05) / Math.cos(PITCH);
  const width = W - PARAPET * 2 - 0.16;
  const ridge = new THREE.Vector3(0, HOUSE.ridge + ROOF_LIFT - 0.02, 0);
  slab(ridge, 0, PITCH, width, length, true);
  slab(ridge, Math.PI, PITCH, width, length, true);
  const porchPitch = Math.atan2(PORCH.rise + 0.13, PORCH.halfWidth + 0.2);
  const porchLength = Math.hypot(PORCH.halfWidth + 0.24, PORCH.rise + 0.15);
  const porchRidge = new THREE.Vector3(HOUSE.doorX, PORCH.beam + PORCH.rise + 0.18, HOUSE.halfZ + PORCH.depth / 2 + 0.1);
  slab(porchRidge, Math.PI / 2, porchPitch, PORCH.depth + 0.2, porchLength, false);
  slab(porchRidge, -Math.PI / 2, porchPitch, PORCH.depth + 0.2, porchLength, false);
  return { matrices, colors };
}

/** 半圆脊瓦，每片压住前一片。 */
export function layRidgeTiles(): TileLayout {
  const rand = seeded(77);
  const matrices: THREE.Matrix4[] = [];
  const colors: THREE.Color[] = [];
  const dummy = new THREE.Object3D();
  const run = (from: THREE.Vector3, axis: "x" | "z", length: number, sag: number) => {
    const count = Math.round(length / 0.38);
    for (let i = 0; i < count; i += 1) {
      const t = (i + 0.5) / count;
      const at = (t - 0.5) * length;
      const u = t * 2 - 1;
      dummy.position.copy(from);
      dummy.position[axis] += at;
      dummy.position.y -= sag * (1 - u * u) - rand() * 0.006;
      dummy.rotation.set(0, axis === "x" ? 0 : Math.PI / 2, 0.012 + (rand() - 0.5) * 0.018);
      dummy.scale.set(length / count / 0.38, 1, 1);
      dummy.updateMatrix();
      matrices.push(dummy.matrix.clone());
      colors.push(new THREE.Color(TILE_COLORS[Math.floor(rand() * 5)]).multiplyScalar(0.78 + rand() * 0.3));
    }
  };
  run(new THREE.Vector3(0, HOUSE.ridge + ROOF_LIFT - 0.045, 0), "x", W - PARAPET * 2 - 0.16, 0.055);
  run(new THREE.Vector3(HOUSE.doorX, PORCH.beam + PORCH.rise + 0.16, HOUSE.halfZ + PORCH.depth / 2 + 0.1), "z", PORCH.depth + 0.2, 0);
  return { matrices, colors };
}

export function makeRidgeTileGeometry(): THREE.BufferGeometry {
  const outer = new THREE.CylinderGeometry(0.128, 0.12, 0.41, 14, 1, true, 0, Math.PI);
  const rim = new THREE.CylinderGeometry(0.136, 0.136, 0.05, 14, 1, true, 0, Math.PI).translate(0, 0.18, 0);
  for (const part of [outer, rim]) part.rotateZ(Math.PI / 2).rotateX(-Math.PI / 2);
  const merged = mergeGeometryParts([outer, rim]);
  if (!merged) throw new Error("脊瓦几何合并失败");
  merged.computeBoundingBox();
  // 保证拱面朝上。
  if (merged.boundingBox && merged.boundingBox.max.y < 0.05) merged.rotateX(Math.PI);
  return merged;
}
