const overview = {
  label: "全景",
  icon: "M3 9V4h5m8 0h5v5M3 15v5h5m8 0h5v-5M6 12h12m-6-3v6",
};

const cockpit = { label: "驾驶舱", icon: "M3 16a9 9 0 0 1 18 0H3Zm9-9v9M5 20h14" };
const engineIcon = "M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0Zm-6 0a3 3 0 1 1-6 0 3 3 0 0 1 6 0Zm-3-3 3-5m-3 11-3 5m6-8 5 3M9 12 4 9";
const jetViews = [
  { ...overview, target: [0.1, 0.24, 0], offset: [-7.4, 3.35, 7.5], fit: 1.4 },
  { ...cockpit, target: [-1.1, 0.25, 0], offset: [-3.45, 1.27, 2.85], fit: 1.18 },
  { label: "尾喷口", icon: engineIcon, target: [1.98, -0.04, 0], offset: [3.8, 1, 1.62], fit: 1.02 },
] as const;

export const aircraftModels = [
  {
    label: "游隼", file: "vela-02.glb", scale: 0.46,
    name: "VELA", number: "02", description: "游隼 · 倾转涵道飞行器",
    views: [
      { ...overview, target: [0.18, 0.27, 0.25], offset: [-7.3, 3.3, 6.8], fit: 1.4 },
      { ...cockpit, target: [-0.85, 0.29, 0.02], offset: [-3.65, 1.35, 2.6], fit: 1.18 },
      { label: "涵道", icon: engineIcon, target: [-0.71, 0.03, 1.23], offset: [-2.32, 3.46, 1.87], fit: 0.94 },
    ],
  },
  {
    label: "猎鹰", file: "falcon.glb", scale: 0.245,
    name: "FALCON", number: "47", description: "猎鹰 · 双发护航战机", views: jetViews,
  },
  {
    label: "追击者", file: "bandit.glb", scale: 0.218,
    name: "BANDIT", number: "90", description: "追击者 · 双发截击机", views: jetViews,
  },
  {
    label: "渡鸦", file: "raven.glb", scale: 0.125,
    name: "RAVEN", number: "14", description: "渡鸦 · 四发涡桨运输机",
    views: [
      { ...overview, target: [0.1, 0.3, 0], offset: [-7.8, 3, 7.55], fit: 1.4 },
      { ...cockpit, target: [-1.36, 0.08, 0], offset: [-3.6, 1.02, 2.55], fit: 1.18 },
      { label: "螺旋桨", icon: engineIcon, target: [-0.71, 0.2, 0.9], offset: [-3.49, 0.5, 2], fit: 1.02 },
    ],
  },
] as const;

export const vehicles = [
  {
    id: "car", label: "汽车", series: "LAND", name: "VELA", number: "01", description: "双座概念超跑",
    icon: "m4 10 2.2-5h11.6l2.2 5M2 9l2 1h16l2-1M4 10l-1 3v5h18v-5l-1-3M5 18v2m14-2v2M6 14l2 .5m10-.5-2 .5",
    views: [
      { ...overview, target: [-0.18, 0.53, 0], offset: [-6.5, 1.72, 6.8], fit: 1.53 },
      { label: "侧面", icon: "M2 16v-4l5-1 4-4h5l4 4 2 1v4h-2m-4 0H8m-4 0H2m6 0a2 2 0 1 1-4 0 2 2 0 0 1 4 0Zm12 0a2 2 0 1 1-4 0 2 2 0 1 1 4 0Z", target: [0, 0.53, 0], offset: [0, 0.65, 8.8], fit: 1.58 },
      { label: "车尾", icon: "M4 11h16l-2 6H6l-2-6ZM3 7h18M7 7l1 4m9-4-1 4M8 14h1m6 0h1", target: [1.45, 0.56, 0], offset: [4.8, 0.95, 2.55], fit: 1.32 },
    ],
  },
  {
    id: "aircraft", label: "飞机", series: "AIR",
    icon: "M10.5 8V4a1.5 1.5 0 0 1 3 0v4l8 5v2l-8-2v5l2.5 2v1l-4-1-4 1v-1l2.5-2v-5l-8 2v-2l8-5Z",
  },
  {
    id: "submarine", label: "潜水艇", series: "SEA", name: "深潜者", number: "07", description: "深海科考潜艇",
    icon: "M3 13a5 5 0 0 1 5-5h5a5 5 0 0 1 0 10H8a5 5 0 0 1-5-5Zm7-5V4H7m11 9 4-3v6l-4-3ZM7 13h1m3 0h1M7 21h7",
    views: [
      { ...overview, target: [0.16, 0.04, 0], offset: [-8.1, 3.35, 13], fit: 1.02 },
      { label: "观察舱", icon: "M21 12a9 9 0 1 1-18 0 9 9 0 1 1 18 0Zm-4 0a5 5 0 1 1-10 0 5 5 0 1 1 10 0Zm-5-1.8q-1.8 0-1.8 1.8", target: [-1.55, 0, 0], offset: [-6.3, 1.15, 3.9], fit: 0.94 },
      { label: "推进器", icon: "M12 10c-5-3-3-8 0-8s4 5 1 8m1 2c5-3 8 1 7 4s-6 2-8-2m-2 0c0 6-5 7-7 4s2-6 6-6m4 0a2 2 0 1 1-4 0 2 2 0 1 1 4 0Z", target: [1.85, 0, 0], offset: [6.1, 1.35, 3.1], fit: 1.1 },
    ],
  },
] as const;

export type Vehicle = (typeof vehicles)[number];
export type Aircraft = (typeof aircraftModels)[number];

export function getFleetModel(vehicle: Vehicle, aircraft: Aircraft) {
  return vehicle.id === "aircraft" ? aircraft : vehicle;
}

export type View = ReturnType<typeof getFleetModel>["views"][number];
