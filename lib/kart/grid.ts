export const KARTS = [
  { name: "赤隼", model: "FALCON RS", paint: "#ff3026", trim: "#fff4cf", top: 48, acceleration: 21, agility: 1.04, nitro: 1.85 },
  { name: "冰刃", model: "ZERO GT", paint: "#00d7f8", trim: "#2b3cd2", top: 46, acceleration: 24, agility: 1.16, nitro: 1.9 },
  { name: "雷暴", model: "THUNDER X", paint: "#ffba0b", trim: "#262344", top: 51, acceleration: 19, agility: 0.96, nitro: 1.72 },
];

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
  drift: boolean;
  boost: boolean;
  item?: boolean;
}

export const NEUTRAL: Controls = { gas: false, brake: false, steer: 0, drift: false, boost: false };

export function createDriver(id: number, kart: number, solo: boolean) {
  const grid = id === 0 ? (solo ? 0 : 5) : id > 5 ? id : id - 1;
  const model = id === 0 ? kart : id % KARTS.length;
  return {
    id, model, paint: id === 0 ? KARTS[kart].paint : DRIVERS[id].paint,
    distance: -5 - Math.floor(grid / 2) * 5.8 - (grid % 2) * 1.6,
    offset: solo ? 0 : (grid % 2 === 1 ? 1 : -1) * 2.35,
    speed: 0, yaw: 0, wheel: 0, drift: 0, driftTime: 0, driftCharge: 0,
    nitro: 0, boostTime: 0, miniTime: 0, slipstream: 0, height: 0, vertical: 0,
    trick: false, airTime: 0, contact: 0, invulnerable: 0, push: 0, bump: 0,
    launch: -Infinity, heldGas: false, heldDrift: false, heldBoost: false, queuedBoost: false, pickupLap: [] as number[],
    laps: [] as number[], lapStart: 0, finish: 0, drifts: 0, boosts: 0, peak: 0, hits: 0,
  };
}

export type Driver = ReturnType<typeof createDriver>;
