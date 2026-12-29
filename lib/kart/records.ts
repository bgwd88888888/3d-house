import { defaultBindings, parseBindings, type KeyBindings } from "./keyboard";
import { parseLayouts, type Layouts } from "./pad";
import { isSchemeIndex } from "./paint";
import type { CircuitId } from "./circuits";
import { KARTS, TRACE_LIMIT, type Mode } from "./grid";
import type { Result, Trace } from "./race";
import { RACERS } from "./racers";
import { NO_PET } from "./pets";
import { assistModes, buttonSizes, defaultSettings, hapticModes, qualityModes, steeringModes, touchModes, type KartSettings } from "./settings";

export interface RecordTime {
  lap: number;
  time: number;
  trace?: Trace;
}

function key(id: CircuitId, mode: Mode) {
  // Manual steering and the new corners invalidate earlier times and ghost coordinates.
  return `voltkart.v3.${id}.${mode}`;
}

export function loadRecord(id: CircuitId, mode: Mode): RecordTime | undefined {
  try {
    const record = JSON.parse(localStorage.getItem(key(id, mode)) || "null");
    if (!(record?.lap > 0 && Number.isFinite(record.lap) && record.time > record.lap && Number.isFinite(record.time))) return;
    const trace = record.trace;
    const valid = Array.isArray(trace) && trace.length <= (TRACE_LIMIT * 10 + 1) * 5 && !(trace.length % 5) && trace.every(Number.isFinite);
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
    trace: mode === "trial" && faster && result.time <= TRACE_LIMIT ? trace : faster ? undefined : before?.trace,
  };
  try {
    localStorage.setItem(key(id, mode), JSON.stringify(record));
    return { faster, fasterLap, saved: true };
  } catch {
    return { faster, fasterLap, saved: false };
  }
}

const paintKey = "voltkart.v1.garage";
const petKey = "voltkart.v1.pet";
const racerKey = "voltkart.v1.racer";
const kartKey = "voltkart.v2.kart";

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

export const loadPet = () => loadSelection(petKey, NO_PET + 1, 0);
export const storePet = (index: number) => storeSelection(petKey, index);
export const loadRacer = () => loadSelection(racerKey, RACERS.length, 0);
export const storeRacer = (index: number) => storeSelection(racerKey, index);
export const loadKart = () => loadSelection(kartKey, KARTS.length, 0);
export const storeKart = (index: number) => storeSelection(kartKey, index);

export function loadSettings(): KartSettings {
  return {
    assist: loadSelection("voltkart.v1.assist", assistModes.length, defaultSettings.assist),
    steering: loadSelection("voltkart.v1.steering", steeringModes.length, defaultSettings.steering),
    quality: loadSelection("voltkart.v1.quality", qualityModes.length, defaultSettings.quality),
    control: loadSelection("voltkart.v1.control", touchModes.length, defaultSettings.control),
    haptics: loadSelection("voltkart.v1.haptics", hapticModes.length, defaultSettings.haptics),
    buttons: loadSelection("voltkart.v1.buttons", buttonSizes.length, defaultSettings.buttons),
  };
}

export const storeSetting = (key: keyof KartSettings, index: number) => storeSelection(`voltkart.v1.${key}`, index);

const layoutKey = "voltkart.v1.layouts";
const bindingsKey = "voltkart.v1.bindings";

export function loadLayouts(): Layouts {
  try {
    return parseLayouts(JSON.parse(localStorage.getItem(layoutKey) || "{}"));
  } catch {
    return {};
  }
}

export function loadBindings(): KeyBindings {
  try {
    return parseBindings(JSON.parse(localStorage.getItem(bindingsKey) || "null"));
  } catch {
    return defaultBindings;
  }
}

function storeControls(key: string, value: Layouts | KeyBindings) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
    return true;
  } catch {
    return false;
  }
}

export const storeLayouts = (layouts: Layouts) => storeControls(layoutKey, layouts);
export const storeBindings = (bindings: KeyBindings) => storeControls(bindingsKey, bindings);

export function loadPaint(): number {
  try {
    const active = JSON.parse(localStorage.getItem(paintKey) || "null")?.active;
    return isSchemeIndex(active) ? active : 0;
  } catch {
    return 0;
  }
}

export function storePaint(active: number) {
  try {
    localStorage.setItem(paintKey, JSON.stringify({ active }));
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
