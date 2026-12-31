import type { CircuitId } from "./circuits";

// The inside line can be slippery or offer a grip advantage. Numbers are
// changes to top speed (m/s), acceleration and tyre response respectively.
export const surfaces = {
  water:   { speed: -3, power: 0.89, grip: 0.88, name: "浅滩", tip: "浅滩有阻力，沿干地出弯" },
  sand:    { speed: -5, power: 0.81, grip: 0.82, name: "流沙", tip: "沙地掉速，走岩面保持速度" },
  draft:   { speed: 9, power: 1.28, grip: 1, name: "列车风道", tip: "跟随青色箭头借风加速" },
  gutter:  { speed: 4, power: 1, grip: 1.35, name: "排水渠", tip: "贴住内弯水渠，增强抓地" },
  ice:     { speed: 1, power: 0.93, grip: 0.65, name: "蓝冰", tip: "蓝冰易滑，提前回正方向" },
  lantern: { speed: 2, power: 1, grip: 1.09, name: "灯阵", tip: "漂过灯阵，点亮出口攒氮气" },
  grass:   { speed: -4, power: 0.84, grip: 0.82, name: "湿草甸", tip: "草甸阻力大，切弯别贪内线" },
  current: { speed: 8, power: 1.26, grip: 0.95, name: "洋流", tip: "驶入蓝色洋流，顺流加速" },
  cloud:   { speed: 7, power: 1.25, grip: 1.06, name: "云阶", tip: "沿云阶加速，冲出云海" },
  magma:   { speed: -6, power: 0.8, grip: 0.95, name: "熔渣", tip: "避开熔渣，保留出弯速度" },
  moss:    { speed: -2, power: 0.9, grip: 0.74, name: "湿苔", tip: "湿苔易滑，走干燥石板" },
  magnet:  { speed: 8, power: 1.23, grip: 1.18, name: "磁轨", tip: "沿磁轨加速，转向更灵敏" },
};

export type SurfaceKind = keyof typeof surfaces;

export function isFastLine(kind: SurfaceKind) {
  return surfaces[kind].power >= 1;
}

interface Theme {
  kind: SurfaceKind;
  // Preferred lap fractions, in pairs of racing sectors.
  lines: number[];
  props: number[];
}

export const courseThemes: Record<CircuitId, Theme> = {
  bay:       { kind: "water",   lines: [.118, .53, .79], props: [.237, .685] },
  mesa:      { kind: "sand",    lines: [.153, .416, .674], props: [.31, .938] },
  metro:     { kind: "draft",   lines: [.089, .337, .545, .81], props: [.244, .683] },
  maple:     { kind: "gutter",  lines: [.066, .137, .425, .691, .878], props: [.231, .532, .821] },
  frost:     { kind: "ice",     lines: [.093, .284, .58, .75], props: [.22, .414, .842] },
  lantern:   { kind: "lantern", lines: [.14, .246, .331, .415, .658, .871], props: [.089, .54, .919] },
  bayan:     { kind: "grass",   lines: [.083, .217, .518, .78, .93], props: [.163, .396, .682, .856] },
  abyss:     { kind: "current", lines: [.132, .326, .471, .69, .896], props: [.06, .28, .514, .748] },
  celestial: { kind: "cloud",   lines: [.031, .223, .372, .664, .881], props: [.146, .314, .56, .786] },
  caldera:   { kind: "magma",   lines: [.074, .16, .331, .615, .739, .852], props: [.121, .276, .556, .69, .947] },
  ruins:     { kind: "moss",    lines: [.068, .169, .318, .623, .705, .837], props: [.146, .263, .405, .508, .777] },
  orbit:     { kind: "magnet",  lines: [.087, .166, .413, .556, .721, .86, .975], props: [.114, .276, .472, .581, .698, .829] },
};
