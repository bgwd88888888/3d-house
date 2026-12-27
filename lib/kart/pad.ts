export const keyLabels = { item: "使用道具 (Q)", left: "左转", right: "右转", brake: "刹车", drift: "漂移", boost: "氮气", mini: "小喷" };
export type PadKey = keyof typeof keyLabels;
export const padKeys = Object.keys(keyLabels) as PadKey[];
export interface KeyConfig { x?: number; y?: number; scale?: number; alpha?: number }
export interface PadLayout { leftHand?: boolean; keys?: Partial<Record<PadKey, KeyConfig>> }
export type Orientation = "portrait" | "landscape";
export type Layouts = Partial<Record<Orientation, PadLayout>>;
export type PadSize = { width: number; height: number; orientation: Orientation };
export type KeyBox = { x: number; y: number; width: number; height: number; opacity: number };
export type KeyBoxes = Record<PadKey, KeyBox>;

function fit(n: number, min: number, max: number) {
  return Math.max(min, Math.min(max, n));
}

// Store edits as fractions of the safe play area, so a browser toolbar resize
// can't move a key underneath the home indicator or the pause button.
export function keyBoxes({ width: w, height: h, orientation }: PadSize, size: number, layout: PadLayout): KeyBoxes {
  const narrow = orientation === "portrait" && w < 540;
  const edge = narrow ? 3 : Math.min(w * 0.04, 64);
  const lift = narrow ? 47 : Math.min(60, h * 0.065);
  const ratio = [0.88, 1, 1.12][size];
  const base = narrow ? Math.min(w * 0.22, 106) : fit(Math.min(w * 0.14, (h + 98) * 0.26), 76, 118);
  const k = Math.min(base * ratio, (h - lift - 18) / 2, (w - edge * 2) / (narrow ? 4.08 : 5.95));
  const gap = Math.max(10, k * (narrow ? 0.145 : 0.17));
  const arrow = k * (narrow ? 0.84 : 0.94);
  const outer = w - edge - k * 0.5;
  const inner = w - edge - k - gap - k * 0.39;
  const bottom = h - lift;
  const row = bottom - k - gap;
  const keys = {} as KeyBoxes;
  function place(id: PadKey, x: number, y: number, width: number, height = width) {
    const config = layout.keys?.[id];
    const scale = config?.scale ?? 1;
    width = Math.max(46, width * scale);
    height = Math.max(46, height * scale);
    const cx = config?.x !== undefined ? config.x * w : layout.leftHand ? w - x : x;
    const cy = config?.y !== undefined ? config.y * h : y;
    keys[id] = { x: fit(cx, width / 2, w - width / 2), y: fit(cy, height / 2, h - height / 2),
      width, height, opacity: config?.alpha ?? 1 };
  }
  const first = edge + arrow / 2, second = first + arrow + gap;
  place("left", layout.leftHand ? second : first, bottom - k / 2, arrow, k * 0.84);
  place("right", layout.leftHand ? first : second, bottom - k / 2, arrow, k * 0.84);
  place("item", second, row - k * 0.35, k * 0.73);
  place("drift", outer, bottom - k / 2, k);
  place("brake", inner, bottom - k * 0.36, k * 0.69);
  place("boost", inner, bottom - k * 1.12 - gap, k * 0.8);
  place("mini", outer, row - k * 0.39, k * 0.78);
  return keys;
}

export function overlap(boxes: KeyBoxes) {
  return padKeys.some((a, i) => padKeys.slice(i + 1).some(b => {
    const p = boxes[a], q = boxes[b];
    return 2 * Math.abs(p.x - q.x) < p.width + q.width + 4 && 2 * Math.abs(p.y - q.y) < p.height + q.height + 4;
  }));
}

export function mirrorLayout(layout: PadLayout): PadLayout {
  const keys: PadLayout["keys"] = {};
  for (const key of padKeys) {
    const original = layout.keys?.[key];
    if (!original) continue;
    const opposite = key === "left" ? "right" : key === "right" ? "left" : key;
    keys[opposite] = { ...original };
    if (original.x !== undefined) keys[opposite].x = 1 - original.x;
  }
  return { leftHand: !layout.leftHand, keys };
}

export function parseLayouts(data: unknown): Layouts {
  const result: Layouts = {};
  for (const mode of ["portrait", "landscape"] as const) {
    const saved = (data as Layouts | null)?.[mode];
    if (!saved) continue;
    const keys: PadLayout["keys"] = {};
    for (const key of padKeys) {
      const config = saved.keys?.[key];
      if (!config) continue;
      const clean: KeyConfig = {};
      for (const k of ["x", "y", "scale", "alpha"] as const) {
        const n = config[k];
        if (typeof n === "number" && Number.isFinite(n)) clean[k] = k === "scale" ? fit(n, 0.7, 1.45) : fit(n, k === "alpha" ? 0.25 : 0, 1);
      }
      keys[key] = clean;
    }
    result[mode] = { leftHand: saved.leftHand === true, keys };
  }
  return result;
}
