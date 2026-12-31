import { SSS } from "./series";

export const KARTS = SSS;

export const DRIVERS = [
  { name: "你", paint: KARTS[0].paint },
  { name: "NOVA", paint: "#30caff" }, { name: "JET", paint: "#ffb31f" },
  { name: "KIRA", paint: "#f052a1" }, { name: "AXEL", paint: "#7545f3" },
  { name: "MOMO", paint: "#55db6c" }, { name: "RIN", paint: "#edf7ff" },
  { name: "FLUX", paint: "#ff6229" },
];

export const LEVELS = ["新秀", "职业", "大师"];
export const MODES = { race: "竞速赛", items: "道具赛", trial: "计时赛", cup: "大奖赛" };
export const POINTS = [12, 9, 7, 5, 4, 3, 2, 1];
export const LAPS = 2;
export const TRACE_LIMIT = 960;
export const FINISH_SECONDS = 1.35;
export type Mode = keyof typeof MODES;

export function formatTime(seconds: number) {
  if (!Number.isFinite(seconds)) return "--:--.---";
  const ms = Math.round(Math.abs(seconds) * 1000);
  return [Math.floor(ms / 60000), Math.floor(ms / 1000) % 60]
    .map(part => String(part).padStart(2, "0")).join(":") + "." + String(ms % 1000).padStart(3, "0");
}

export interface Controls {
  gas: boolean;
  brake: boolean;
  steer: number;
  sensitivity?: number;
  drift: boolean;
  boost: boolean;
  mini?: boolean;
  assist?: number;
  item?: boolean;
}

export const NEUTRAL: Controls = { gas: false, brake: false, steer: 0, drift: false, boost: false };

export function createDriver(id: number, kart: number, solo: boolean, position?: number) {
  const grid = position ?? (id === 0 ? (solo ? 0 : 5) : id > 5 ? id : id - 1);
  const model = (kart + id) % KARTS.length;
  return {
    id, model, paint: id >= KARTS.length ? DRIVERS[id].paint : KARTS[model].paint,
    distance: -5 - Math.floor(grid / 2) * 5.8 - (grid % 2) * 1.6,
    offset: solo ? 0 : (grid % 2 === 1 ? 1 : -1) * 2.35,
    shortcut: false, openFork: -1,
    speed: 0, braking: false, yaw: 0, wheel: 0, slide: 0, drift: 0, driftTime: 0, driftCharge: 0, recovery: 0, cleanArc: 0, insideArc: 0,
    nitro: 0, boostTime: 0, miniTime: 0, doubleWindow: 0, doubleTime: 0, slipstream: 0, height: 0, vertical: 0,
    heldMini: false, miniBuffer: 0, tapBuffer: 0, exitSide: 0, landing: 0, airBoost: false, scrape: 0,
    roll: 0, trickPhase: 0, trickRate: 0, clearAt: 0,
    trick: false, airTime: 0, contact: 0, invulnerable: 0, push: 0, bump: 0,
    launch: -Infinity, heldGas: false, heldDrift: false, heldBoost: false, queuedBoost: false, pickupLap: [] as number[],
    laps: [] as number[], lapStart: 0, finish: 0, drifts: 0, boosts: 0, peak: 0, hits: 0,
  };
}

export type Driver = ReturnType<typeof createDriver>;
