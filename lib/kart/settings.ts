export const steeringModes = [
  { label: "柔和", gain: 0.78 },
  { label: "标准", gain: 1 },
  { label: "灵敏", gain: 1.22 },
];

export const assistModes = [
  { label: "新手", strength: 1.55 },
  { label: "标准", strength: 1 },
  { label: "高手", strength: 0.26 },
];

export const qualityModes = [
  { label: "流畅", mode: "performance" },
  { label: "自动", mode: "auto" },
  { label: "高清", mode: "high" },
  { label: "极致", mode: "ultra" },
] as const;

export const buttonSizes = [
  { label: "适中", size: "medium" },
  { label: "大号", size: "large" },
  { label: "特大", size: "xl" },
] as const;

export type Quality = typeof qualityModes[number]["mode"];
export const defaultSettings = { steering: 1, assist: 1, quality: 3, buttons: 1 };
export type KartSettings = typeof defaultSettings;
