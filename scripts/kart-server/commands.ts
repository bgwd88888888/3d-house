import { CIRCUITS } from "../../lib/kart/circuits";
import { KARTS, LEVELS, type Controls } from "../../lib/kart/grid";
import type { Command } from "../../lib/kart/online/protocol";
import { isSchemeIndex } from "../../lib/kart/paint";
import { NO_PET, PETS } from "../../lib/kart/pets";
import { RACERS } from "../../lib/kart/racers";
import { assistModes, steeringModes } from "../../lib/kart/settings";

function index(value: unknown, list: readonly unknown[]): value is number {
  return typeof value === "number" && Number.isInteger(value) && value >= 0 && value < list.length;
}

function controls(value: Record<string, unknown>): Controls | undefined {
  const { gas, brake, drift, boost, mini, steer, sensitivity = 1, assist = 1 } = value;
  if (typeof gas !== "boolean" || typeof brake !== "boolean" || typeof drift !== "boolean" ||
    typeof boost !== "boolean" || (mini !== undefined && typeof mini !== "boolean") ||
    typeof steer !== "number" || !Number.isFinite(steer) || Math.abs(steer) > 1 ||
    typeof sensitivity !== "number" || !steeringModes.some(mode => mode.gain === sensitivity) ||
    typeof assist !== "number" || !assistModes.some(mode => mode.strength === assist)) return;
  return { gas: gas && !brake, brake, drift, boost, mini, steer, sensitivity, assist };
}

export function parseCommand(text: string): Command | undefined {
  let data;
  try {
    data = JSON.parse(text);
  } catch {
    return;
  }
  switch (data?.type) {
    case "join": {
      const { name, kart, scheme, racer, pet = NO_PET } = data.driver ?? {};
      if (typeof name !== "string" || !index(kart, KARTS) || !index(racer, RACERS) || !isSchemeIndex(scheme)) return;
      if (pet !== NO_PET && !index(pet, PETS)) return;
      const clean = name.trim().replace(/[\p{Cc}\p{Cf}]/gu, "").trim();
      if (!clean || [...clean].length > 10) return;
      return { type: "join", driver: { name: clean, kart, racer, scheme, pet } };
    }
    case "course": {
      const { track, level } = data.course ?? {};
      if (index(track, CIRCUITS) && index(level, LEVELS)) return { type: "course", course: { track, level } };
      return;
    }
    case "input": {
      const input = controls(data.controls ?? {});
      if (input && Number.isSafeInteger(data.seq) && data.seq > 0) return { type: "input", controls: input, seq: data.seq };
      return;
    }
    case "ready":
      if (typeof data.ready === "boolean") return { type: "ready", ready: data.ready };
      return;
    case "loaded":
    case "start":
    case "reset":
      return { type: data.type };
  }
}
