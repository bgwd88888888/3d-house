import { KARTS } from "./grid";

interface Scheme {
  name: string;
  paint: string;
  trim: string;
}

export const SCHEMES: Scheme[] = [
  { name: "原厂竞速", paint: "", trim: "" },
  { name: "雪线蓝", paint: "#ecfaff", trim: "#0874fb" },
  { name: "日落樱", paint: "#ff479b", trim: "#ffe79f" },
  { name: "电光紫", paint: "#742bfe", trim: "#00f5ff" },
  { name: "碳纤黑", paint: "#242638", trim: "#caff23" },
  { name: "薄荷极光", paint: "#18ffb9", trim: "#141f56" },
  { name: "冠军鎏金", paint: "#ffbd3a", trim: "#1f1417" },
];

export function colorsFor(model: number, index: number) {
  const { trim, paint } = index ? SCHEMES[index] : KARTS[model];
  return { trim, paint };
}

export function isSchemeIndex(index: unknown): index is number {
  return typeof index === "number" && Number.isInteger(index) && index >= 0 && index < SCHEMES.length;
}
