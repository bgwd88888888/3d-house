export type ExhaustPort = readonly [x: number, y: number, z: number, radius: number, reach: number];

// Positions are local to the chassis. Both the nozzle model and the jet use these coordinates.
function pair(x: number, y: number, z: number, radius: number, reach: number): ExhaustPort[] {
  return [[-x, y, z, radius, reach], [x, y, z, radius, reach]];
}

export const SSS = [
  {
    id: "phoenix", name: "曜凰", model: "SOLARIS", equipment: "炽羽翼", style: "爆发型",
    paint: "#fa2117", trim: "#ffba46", alloy: "#ffba49", dark: "#4c0c1d",
    light: "#ffdf66", plume: "#ff310b", core: "#ffbc16",
    top: 54, acceleration: 29, agility: 1.11, nitro: 2.04,
    ports: [[0, 0.515, 1.886, 0.278, 1.15], ...pair(0.483, 0.45, 1.794, 0.169, 0.86),
      ...pair(0.852, 0.644, 1.756, 0.185, 0.68)] as ExhaustPort[],
  },
  {
    id: "glacier", name: "霜穹", model: "BOREAL", equipment: "破空翼", style: "操控型",
    paint: "#eafaff", trim: "#197bff", alloy: "#9bdcff", dark: "#10265e",
    light: "#54ffff", plume: "#145bff", core: "#21efff",
    top: 53, acceleration: 26, agility: 1.27, nitro: 2.21,
    ports: [...pair(0.288, 0.54, 1.896, 0.237, 1.08), ...pair(0.811, 0.513, 1.783, 0.194, 0.8)],
  },
  {
    id: "eclipse", name: "蚀月", model: "ECLIPSE", equipment: "月蚀环翼", style: "氮气型",
    paint: "#7132e2", trim: "#ff4199", alloy: "#e0bdff", dark: "#290c56",
    light: "#ff6cfa", plume: "#8410ff", core: "#ff2caa",
    top: 55, acceleration: 25, agility: 1.18, nitro: 2.58,
    ports: [[0, 0.557, 1.88, 0.342, 1.16], ...pair(0.741, 0.606, 1.774, 0.273, 0.92)] as ExhaustPort[],
  },
  {
    id: "regent", name: "帝麟", model: "REGALIA", equipment: "龙脊重翼", style: "极速型",
    paint: "#123336", trim: "#ffc354", alloy: "#ffb93a", dark: "#091320",
    light: "#84ffdf", plume: "#00ae83", core: "#baff54",
    top: 58, acceleration: 24, agility: 1.06, nitro: 2.14,
    ports: [...pair(0.195, 0.431, 1.87, 0.173, 1.13), ...pair(0.61, 0.44, 1.809, 0.199, 0.91),
      ...pair(0.814, 0.792, 1.783, 0.177, 0.66)],
  },
  {
    id: "falcon", chassis: 0, name: "赤隼", model: "FALCON RS", equipment: "掠空翼", style: "均衡型",
    paint: "#ff3026", trim: "#fff4cf", alloy: "#f3dbc1", dark: "#481326",
    light: "#fff2db", plume: "#fc1239", core: "#ff865d",
    top: 55, acceleration: 27, agility: 1.18, nitro: 2.22,
    ports: [[0, 0.508, 1.906, 0.237, 1.16], ...pair(0.518, 0.453, 1.795, 0.174, 0.88)] as ExhaustPort[],
  },
  {
    id: "zero", chassis: 1, name: "冰刃", model: "ZERO GT", equipment: "冰棱翼", style: "灵动型",
    paint: "#00d7f8", trim: "#2b3cd2", alloy: "#d1f3ff", dark: "#101d57",
    light: "#bbffff", plume: "#2356ff", core: "#56c6ff",
    top: 53, acceleration: 28, agility: 1.24, nitro: 2.08,
    ports: [...pair(0.207, 0.549, 1.883, 0.176, 1.04), ...pair(0.632, 0.427, 1.78, 0.146, 0.79)],
  },
  {
    id: "thunder", chassis: 2, name: "雷暴", model: "THUNDER X", equipment: "闪电翼", style: "冲刺型",
    paint: "#ffba0b", trim: "#262344", alloy: "#ffce58", dark: "#1f1849",
    light: "#fff598", plume: "#8f26ff", core: "#bd91ff",
    top: 57, acceleration: 26, agility: 1.09, nitro: 2.03,
    ports: [[0, 0.528, 1.926, 0.209, 1.14], ...pair(0.413, 0.455, 1.849, 0.152, 0.91),
      ...pair(0.873, 0.399, 1.773, 0.157, 0.72)] as ExhaustPort[],
  },
] as const;

export type Edition = typeof SSS[number];
