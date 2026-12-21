import { KARTS, type Mode } from "./grid";

interface Scheme {
  name: string;
  paint: string;
  trim: string;
  task?: string;
  mode?: Mode;
}

export const SCHEMES: Scheme[] = [
  { name: "原厂竞速", paint: "", trim: "" },
  { name: "雪线蓝", paint: "#ecfaff", trim: "#0874fb" },
  { name: "日落樱", paint: "#ff479b", trim: "#ffe79f" },
  { name: "电光紫", paint: "#742bfe", trim: "#00f5ff", task: "道具赛进入前三", mode: "items" },
  { name: "碳纤黑", paint: "#242638", trim: "#caff23", task: "赢得任意竞速赛", mode: "race" },
  { name: "薄荷极光", paint: "#18ffb9", trim: "#141f56", task: "计时赛获得银牌或金牌", mode: "trial" },
  { name: "冠军鎏金", paint: "#ffbd3a", trim: "#1f1417", task: "赢得大奖赛总冠军", mode: "cup" },
];

export function colorsFor(model: number, index: number) {
  const { trim, paint } = index ? SCHEMES[index] : KARTS[model];
  return { trim, paint };
}

export interface PaintCollection {
  active: number;
  earned: number[];
}

export function rewardFor(mode: Mode, place: number, bestLap: number, silver: number, finalRound: boolean) {
  const earned = mode === "trial" ? bestLap <= silver : mode === "items" ? place <= 3 :
    place === 1 && (mode !== "cup" || finalRound);
  return earned ? SCHEMES.findIndex(s => s.mode === mode) : -1;
}

export function available(index: number, collection: PaintCollection) {
  return !!SCHEMES[index] && (!SCHEMES[index].task || collection.earned.includes(index));
}
