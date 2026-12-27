import type { Quality } from "../view/renderer";
import { type Options, type Difficulty, clamp } from "../battle/rules";

export type Preferences = Options & {
  volume: number; sensitivity: number; quality: Quality; fps: boolean; best: number;
};

const key = "last-trench-v1";

export function readPreferences(): Preferences {
  const initial: Preferences = {
    allies: 2, difficulty: 1, mode: "campaign", quality: "auto", volume: 36, sensitivity: 100, fps: false, best: 0,
  };
  try {
    const data = JSON.parse(localStorage.getItem(key) || "{}");
    return {
      allies: clamp(Math.round(data.allies ?? 2), 0, 8),
      difficulty: clamp(Math.round(data.difficulty ?? 1), 0, 2) as Difficulty,
      mode: data.mode === "endless" ? "endless" : "campaign",
      quality: data.quality === "high" || data.quality === "low" ? data.quality : "auto",
      volume: clamp(Number(data.volume ?? 36), 0, 100),
      sensitivity: clamp(Number(data.sensitivity ?? 100), 25, 175),
      fps: data.fps === true,
      best: Math.max(0, Number(data.best) || 0),
    };
  } catch { return initial; }
}

export function savePreferences(value: Preferences) {
  try { localStorage.setItem(key, JSON.stringify(value)); } catch { /* Private browsing. */ }
}
