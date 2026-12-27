/**
 * 四进合院的平面与真实尺寸，几何、寻路、植物、机位都只从这里取值。
 *
 * 坐北朝南：+Z 为南（大门），-Z 为北，+X 为东；单位米，院内地面 y = 0。
 * 占地 40 × 83.3 米，约五亩。高度按清式小式做法推算，不再凭观感放大：
 * 檐柱高约为明间面阔的八成，柱径约为柱高的十一分之一，上檐出约为柱高的三成。
 */
import type { GardenObstacle } from "@/lib/gardenNavigation";

export const COMPOUND = { halfX: 20, halfZ: 41.65 } as const;

/** 山墙外皮到梢间柱中线的距离；山墙总厚 0.42。 */
export const GABLE = 0.3;

export type BayKind = "door" | "window" | "wall";
export type HallSpec = {
  id: string;
  /** 柱网中心 */
  x: number;
  z: number;
  /** 朝向：0 朝南、π 朝北、π/2 朝东、-π/2 朝西 */
  yaw: number;
  /** 自左向右（面对房屋正面时）各间面阔 */
  bays: readonly number[];
  fronts: readonly BayKind[];
  /** 前后檐柱中线距离，含前廊 */
  depth: number;
  /** 前廊深；0 表示无廊，门窗装在檐柱间 */
  porch: number;
  column: number;
  base: number;
  /** 背面：实墙、临街实墙带高窗、与正面同样开门窗 */
  back: "wall" | "street" | "open";
  /** 正面、背面设踏跺的开间下标 */
  steps: readonly number[];
  backSteps?: readonly number[];
  /** 山墙在前廊处开门洞，与抄手游廊相通 */
  passage?: boolean;
  /** 彩画等级：full 为苏式包袱彩画，plain 只画箍头 */
  painted: "full" | "plain";
};

export const columnHeight = (bay: number) => Math.round(bay * 0.8 * 100) / 100;
export const columnRadius = (height: number) => height / 22;
export const eaveReach = (height: number) => Math.round(height * 0.3 * 100) / 100;
export const hallWidth = (hall: Pick<HallSpec, "bays">) => hall.bays.reduce((sum, bay) => sum + bay, 0);

const wing = (id: string, side: 1 | -1, z: number): HallSpec => ({
  id, x: side * 17, z, yaw: side > 0 ? -Math.PI / 2 : Math.PI / 2,
  bays: [3.3, 3.6, 3.3], fronts: ["window", "door", "window"], depth: 5.4, porch: 1.3,
  column: columnHeight(3.6), base: 0.45, back: "wall", steps: [1], passage: true, painted: "plain",
});
const side = (id: string, x: number, z: number, bay: number): HallSpec => ({
  id, x, z, yaw: 0, bays: [bay, bay], fronts: x < 0 ? ["window", "door"] : ["door", "window"], depth: 4.7, porch: 0,
  column: 2.45, base: 0.3, back: "wall", steps: [x < 0 ? 1 : 0], painted: "plain",
});

export const HALLS: readonly HallSpec[] = [
  ...([-1, 1] as const).map((s): HallSpec => ({
    id: s < 0 ? "倒座西" : "倒座东", x: s * 11.3, z: 38.9, yaw: Math.PI,
    bays: [3.36, 3.36, 3.36, 3.36, 3.36], fronts: ["window", "door", "window", "door", "window"], depth: 4.8, porch: 0,
    column: columnHeight(3.36), base: 0.3, back: "street", steps: [1, 3], painted: "plain",
  })),
  wing("西厢二进", -1, 18.6), wing("东厢二进", 1, 18.6),
  {
    id: "过厅", x: 0, z: 6.9, yaw: 0, bays: [3.3, 3.6, 3.96, 3.6, 3.3], fronts: ["window", "window", "door", "window", "window"],
    depth: 7.4, porch: 1.3, column: columnHeight(3.96), base: 0.6, back: "open", steps: [2], backSteps: [2], passage: true, painted: "full",
  },
  side("过厅西耳房", -12.4, 5.55, 2.9), side("过厅东耳房", 12.4, 5.55, 2.9),
  wing("西厢三进", -1, -5.8), wing("东厢三进", 1, -5.8),
  {
    id: "正房", x: 0, z: -18, yaw: 0, bays: [3.6, 3.7, 4.2, 3.7, 3.6], fronts: ["window", "window", "door", "window", "window"],
    depth: 8, porch: 1.3, column: columnHeight(4.2), base: 0.75, back: "wall", steps: [2], passage: true, painted: "full",
  },
  side("正房西耳房", -12.7, -19.05, 2.7), side("正房东耳房", 12.7, -19.05, 2.7),
  {
    id: "后罩房", x: 0, z: -38.9, yaw: 0, bays: Array.from({ length: 11 }, () => 3.58),
    fronts: ["window", "window", "door", "window", "window", "door", "window", "window", "door", "window", "window"],
    depth: 4.8, porch: 0, column: columnHeight(3.58), base: 0.35, back: "wall", steps: [2, 5, 8], painted: "plain",
  },
];

/** 南面正中的广亮大门：单开间，门扇装在中柱缝，前后皆敞。 */
export const GATE = { x: 0, z: 38.75, bay: 4.2, depth: 6.2, column: 3.9, base: 0.6 } as const;
/** 分隔内外宅的垂花门，两侧接看面墙。 */
export const FLOWER_GATE = { x: 0, z: 27.5, bay: 3.2, depth: 2.6, column: 3.0, base: 0.45 } as const;
export const SCREEN_WALL = { x: 0, z: 31.9, width: 5.4, height: 3.5, thickness: 0.55 } as const;
/** 门外石狮（含须弥座高约 1.9 米）。 */
export const LIONS = [{ x: -3.7, z: 44.3 }, { x: 3.7, z: 44.3 }] as const;

export type WallSpec = {
  id: string;
  from: readonly [number, number];
  to: readonly [number, number];
  height: number;
  thickness: number;
  /** 月洞门圆心到起点的距离；净径 2.1 米 */
  moonGate?: number;
};
export const MOON_GATE_RADIUS = 1.05;

export const WALLS: readonly WallSpec[] = [
  // 看面墙：垂花门两侧，隔开前院与主院。
  { id: "看面墙西", from: [-19.6, 27.5], to: [-1.75, 27.5], height: 2.9, thickness: 0.4 },
  { id: "看面墙东", from: [1.75, 27.5], to: [19.6, 27.5], height: 2.9, thickness: 0.4 },
  ...([-1, 1] as const).flatMap((s): WallSpec[] => [
    // 没有房屋后檐墙的地方，由院墙补齐。
    { id: `院墙南${s}`, from: [s * 19.78, 36.3], to: [s * 19.78, 23.9], height: 3.3, thickness: 0.44 },
    { id: `院墙中${s}`, from: [s * 19.78, 13.3], to: [s * 19.78, -0.5], height: 3.3, thickness: 0.44 },
    { id: `院墙北${s}`, from: [s * 19.78, -11.1], to: [s * 19.78, -36.4], height: 3.3, thickness: 0.44 },
    // 耳房与院墙之间的过道，以月洞门相通。
    { id: `过厅角门${s}`, from: [s * 15.55, 7.4], to: [s * 19.6, 7.4], height: 2.9, thickness: 0.4, moonGate: 2.02 },
    { id: `正房角门${s}`, from: [s * 15.65, -17.2], to: [s * 19.6, -17.2], height: 2.9, thickness: 0.4, moonGate: 1.98 },
  ]),
];

/** 抄手游廊中线，宽 1.3 米；相邻两段在转角处 45° 交接。 */
export const GALLERY = { width: 1.3, column: 2.6, base: 0.3 } as const;
export type GalleryRun = {
  id: string;
  /** 折线顶点（中线）；首尾为直切，中间顶点为转角 */
  points: readonly (readonly [number, number])[];
  /** 贴墙一侧：该侧不设坐凳与外檐，墙面挂画 */
  walled?: "south" | "north";
};
export const GALLERIES: readonly GalleryRun[] = ([-1, 1] as const).flatMap((s): GalleryRun[] => [
  { id: `主院南${s}`, points: [[s * 1.95, 26.55], [s * 14.95, 26.55], [s * 14.95, 24.05]], walled: "south" },
  { id: `主院北${s}`, points: [[s * 14.95, 13.15], [s * 14.95, 9.95], [s * 9.25, 9.95]] },
  { id: `三进北${s}`, points: [[s * 14.95, -11.25], [s * 14.95, -14.65], [s * 9.75, -14.65]] },
]);

export const KOI_POND = { x: 6.6, z: -29.3, radiusX: 3.5, radiusZ: 2.4, waterLevel: -0.16 } as const;
export const ROCKERY = { x: -7.2, z: -30, radius: 2.4, height: 3.1 } as const;

export type YardTree = { x: number; z: number; height: number; crown: number; pit: number; kind: "crabapple" | "scholar" | "pine" };
/** 院内树木与树池边长；海棠成对种在主院，老槐在后园。 */
export const YARD_TREES: readonly YardTree[] = [
  { x: -9.6, z: 31.8, height: 5.6, crown: 2.1, pit: 1.4, kind: "crabapple" },
  { x: 9.6, z: 31.8, height: 5.2, crown: 2, pit: 1.4, kind: "crabapple" },
  { x: -6.6, z: 18.2, height: 5.8, crown: 2.3, pit: 1.6, kind: "crabapple" },
  { x: 6.6, z: 18.2, height: 5.4, crown: 2.2, pit: 1.6, kind: "crabapple" },
  { x: -6.4, z: -6, height: 6.2, crown: 2.4, pit: 1.6, kind: "crabapple" },
  { x: 6.4, z: -6, height: 5.8, crown: 2.3, pit: 1.6, kind: "crabapple" },
  { x: -13.2, z: -28.4, height: 10.5, crown: 4, pit: 2.2, kind: "scholar" },
  { x: 14.2, z: -31.4, height: 7.4, crown: 2.8, pit: 1.8, kind: "scholar" },
];

/** 中轴甬路半宽；十字甬路通向厢房。 */
export const PATH_HALF = 1.3;
export const CROSS_PATHS = [18.6, -5.8] as const;

/** 门前胡同：大门外的东西向街道。 */
export const STREET = { z0: 41.95, z1: 50.5 } as const;

export type Viewpoint = { id: string; label: string; position: [number, number, number]; target: [number, number, number]; fov?: number };
export const VIEWPOINTS: readonly Viewpoint[] = [
  { id: "aerial", label: "鸟瞰", position: [-47, 31, 71], target: [0.5, 0, 3] },
  { id: "gate", label: "大门", position: [-6.4, 1.75, 49.6], target: [0.3, 2.7, 40] },
  { id: "first", label: "一进", position: [-13.6, 1.7, 33.6], target: [0, 2.1, 30.2] },
  { id: "second", label: "二进", position: [-9.2, 1.75, 24.2], target: [2.2, 2.3, 11.5] },
  { id: "third", label: "三进", position: [9.4, 1.75, 1.2], target: [-1.6, 2.5, -13.5] },
  { id: "fourth", label: "四进", position: [12.8, 1.9, -24.6], target: [-2.4, 1, -31.4] },
];

/** 黄昏点亮的灯：大门红灯笼与各进檐下。intensity 为坎德拉量级。 */
export const LAMPS: readonly { position: [number, number, number]; color: string; intensity: number; distance: number }[] = [
  { position: [0, 3.35, 42.7], color: "#ff8a48", intensity: 9, distance: 12 },
  { position: [0, 3, 12.2], color: "#ffac5e", intensity: 9, distance: 14 },
  { position: [0, 3.2, -12.2], color: "#ffac5e", intensity: 9, distance: 14 },
];

type Box = Extract<GardenObstacle, { kind: "box" }>;

/** 母鸡的寻路障碍：台基、游廊、墙与树池；各进院子彼此不连通。 */
export function buildCourtyardObstacles(): readonly GardenObstacle[] {
  const obstacles: GardenObstacle[] = [];
  const box = (minX: number, maxX: number, minZ: number, maxZ: number): Box => ({ kind: "box", minX, maxX, minZ, maxZ });
  for (const hall of HALLS) {
    const halfW = hallWidth(hall) / 2 + GABLE;
    const front = hall.depth / 2 + 0.75;
    const stepRun = Math.ceil(hall.base / 0.15) * 0.32 + 0.1;
    const along = Math.abs(Math.sin(hall.yaw)) > 0.5;
    const hx = along ? front : halfW;
    const hz = along ? halfW : front;
    obstacles.push(box(hall.x - hx, hall.x + hx, hall.z - hz, hall.z + hz));
    const treads = [...hall.steps.map((bay) => [bay, 1] as const), ...(hall.backSteps ?? []).map((bay) => [bay, -1] as const)];
    for (const [bay, facing] of treads) {
      const offset = hall.bays.slice(0, bay).reduce((sum, w) => sum + w, 0) + hall.bays[bay] / 2 - hallWidth(hall) / 2;
      const out = facing * (front + stepRun / 2);
      const x = hall.x + Math.cos(hall.yaw) * offset + Math.sin(hall.yaw) * out;
      const z = hall.z - Math.sin(hall.yaw) * offset + Math.cos(hall.yaw) * out;
      const w = hall.bays[bay] / 2;
      obstacles.push(along ? box(x - stepRun / 2, x + stepRun / 2, z - w, z + w) : box(x - w, x + w, z - stepRun / 2, z + stepRun / 2));
    }
  }
  obstacles.push(
    box(-2.6, 2.6, GATE.z - 4.9, GATE.z + 5.2),
    box(-2.1, 2.1, FLOWER_GATE.z - 2.7, FLOWER_GATE.z + 2.7),
    box(-SCREEN_WALL.width / 2 - 0.3, SCREEN_WALL.width / 2 + 0.3, SCREEN_WALL.z - 0.6, SCREEN_WALL.z + 0.6),
  );
  for (const wall of WALLS) {
    const t = wall.thickness / 2 + 0.1;
    obstacles.push(box(
      Math.min(wall.from[0], wall.to[0]) - t, Math.max(wall.from[0], wall.to[0]) + t,
      Math.min(wall.from[1], wall.to[1]) - t, Math.max(wall.from[1], wall.to[1]) + t,
    ));
  }
  for (const run of GALLERIES) {
    for (let i = 1; i < run.points.length; i += 1) {
      const [a, b] = [run.points[i - 1], run.points[i]];
      const t = GALLERY.width / 2 + 0.25;
      obstacles.push(box(Math.min(a[0], b[0]) - t, Math.max(a[0], b[0]) + t, Math.min(a[1], b[1]) - t, Math.max(a[1], b[1]) + t));
    }
  }
  for (const tree of YARD_TREES) obstacles.push({ kind: "circle", x: tree.x, z: tree.z, radius: tree.pit * 0.62 });
  for (const lion of LIONS) obstacles.push({ kind: "circle", x: lion.x, z: lion.z, radius: 0.8 });
  obstacles.push(
    { kind: "circle", x: KOI_POND.x - 1.1, z: KOI_POND.z, radius: KOI_POND.radiusZ + 0.75 },
    { kind: "circle", x: KOI_POND.x + 1.1, z: KOI_POND.z, radius: KOI_POND.radiusZ + 0.75 },
    { kind: "circle", x: ROCKERY.x, z: ROCKERY.z, radius: ROCKERY.radius + 0.3 },
    ...PROPS.map((prop) => ({ kind: "circle" as const, x: prop.x, z: prop.z, radius: prop.radius })),
  );
  return obstacles;
}

export type PropKind = "vat" | "table" | "pot" | "bigPot";
/** 院中陈设：荷花缸、石桌凳、盆栽；radius 同时用于避障。 */
export const PROPS: readonly { kind: PropKind; x: number; z: number; radius: number }[] = [
  { kind: "vat", x: -3.4, z: 21.6, radius: 0.65 }, { kind: "vat", x: 3.4, z: 21.6, radius: 0.65 },
  { kind: "vat", x: -3.4, z: -9.6, radius: 0.65 }, { kind: "vat", x: 3.4, z: -9.6, radius: 0.65 },
  { kind: "table", x: -9.6, z: -1.4, radius: 1.25 }, { kind: "table", x: 0.4, z: -32.6, radius: 1.25 },
  { kind: "bigPot", x: -3.6, z: 33.9, radius: 0.45 }, { kind: "bigPot", x: 3.6, z: 33.9, radius: 0.45 },
  { kind: "pot", x: -4.6, z: 13.1, radius: 0.35 }, { kind: "pot", x: 4.6, z: 13.1, radius: 0.35 },
  { kind: "pot", x: -5.2, z: -11.4, radius: 0.35 }, { kind: "pot", x: 5.2, z: -11.4, radius: 0.35 },
  { kind: "pot", x: -6, z: 13, radius: 0.35 }, { kind: "pot", x: 6, z: 13, radius: 0.35 },
];
