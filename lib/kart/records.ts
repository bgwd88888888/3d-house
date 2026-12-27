import { available, type PaintCollection } from "./paint";
import type { CircuitId } from "./circuits";
import type { Mode } from "./grid";
import type { Result, Trace } from "./race";

export interface RecordTime {
  lap: number;
  time: number;
  trace?: Trace;
}

function key(id: CircuitId, mode: Mode) {
  return `voltkart.v1.${id}.${mode}`;
}

export function loadRecord(id: CircuitId, mode: Mode): RecordTime | undefined {
  try {
    const record = JSON.parse(localStorage.getItem(key(id, mode)) || "null");
    if (!(record?.lap > 0 && Number.isFinite(record.lap) && record.time > record.lap && Number.isFinite(record.time))) return;
    const trace = record.trace;
    const valid = Array.isArray(trace) && trace.length <= 30005 && !(trace.length % 5) && trace.every(Number.isFinite);
    return { lap: record.lap, time: record.time, trace: valid ? trace : undefined };
  } catch {
    return;
  }
}

export function saveResult(id: CircuitId, mode: Mode, result: Result, trace: Trace) {
  const before = loadRecord(id, mode);
  const faster = result.time < (before?.time ?? Infinity);
  const fasterLap = result.bestLap < (before?.lap ?? Infinity);
  const record = {
    lap: Math.min(before?.lap ?? Infinity, result.bestLap),
    time: Math.min(before?.time ?? Infinity, result.time),
    trace: mode === "trial" && faster && result.time <= 600 ? trace : faster ? undefined : before?.trace,
  };
  try {
    localStorage.setItem(key(id, mode), JSON.stringify(record));
    return { faster, fasterLap, saved: true };
  } catch {
    return { faster, fasterLap, saved: false };
  }
}

const paintKey = "voltkart.v1.garage";

function loadSelection(key: string, count: number, fallback: number) {
  try {
    const value = localStorage.getItem(key);
    const index = value?.trim() ? Number(value) : NaN;
    return Number.isInteger(index) && index >= 0 && index < count ? index : fallback;
  } catch {
    return fallback;
  }
}

function storeSelection(key: string, index: number) {
  try {
    localStorage.setItem(key, String(index));
  } catch {
    // Private and file-based sessions can still switch selections in memory.
  }
}

export function loadPaint(): PaintCollection {
  const stock = { active: 0, earned: [] };
  try {
    const value = JSON.parse(localStorage.getItem(paintKey) || "null");
    if (!Number.isInteger(value?.active) || !Array.isArray(value.earned) || !value.earned.every(Number.isInteger)) return stock;
    return { active: available(value.active, value) ? value.active : 0, earned: value.earned };
  } catch {
    return stock;
  }
}

export function storePaint(collection: PaintCollection) {
  try {
    localStorage.setItem(paintKey, JSON.stringify(collection));
    return true;
  } catch {
    return false;
  }
}

export function loadAudioSettings() {
  return {
    music: !!loadSelection("voltkart.v1.music", 2, 1),
    effects: !!loadSelection("voltkart.v1.effects", 2, 1),
    volume: loadSelection("voltkart.v1.volume", 101, 55),
    local: !!loadSelection("voltkart.v1.local", 2, 0),
  };
}

export function storeAudioSetting(key: keyof ReturnType<typeof loadAudioSettings>, value: boolean | number) {
  storeSelection(`voltkart.v1.${key}`, Number(value));
}
