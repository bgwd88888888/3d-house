import { challengesFor, type RoadProp, type SurfaceZone } from "./challenges";
import { surfaces } from "./courseThemes";
import type { Cue } from "./drive";
import type { Driver } from "./grid";
import { HELIX_END, HELIX_START } from "./helix";
import type { Track } from "./track";

export type CourseCue = "hoop" | "bullseye" | "smash" | "hazard" | "lantern" | "helix";

export function surfaceAt(track: Track, car: Driver): SurfaceZone | undefined {
  if (car.height || car.shortcut || car.distance < 0) return;
  const lap = Math.floor(car.distance / track.length);
  const d = car.distance - lap * track.length;
  for (const zone of challengesFor(track).zones) {
    if (zone.lap === lap && d >= zone.start && d <= zone.end &&
        Math.abs(car.offset - zone.offset) <= zone.width / 2) return zone;
  }
}

export function roadFeel(track: Track, car: Driver) {
  if (track.circuit.id === "orbit" && !car.shortcut) {
    const at = car.distance % track.length;
    if (at >= HELIX_START && at <= HELIX_END) return surfaces.magnet;
  }
  const zone = surfaceAt(track, car);
  return zone && surfaces[zone.kind];
}

// The countdown, authoritative simulation and prediction share race time.
// Keep enough room for a full kart in the opposite lane at either extreme.
export function propOffset(prop: RoadProp, time: number) {
  return prop.side * (prop.moving ? 3.2 + 2.05 * Math.sin(time * 2.25 + prop.id) : 3.3);
}

function flightRewards(track: Track, car: Driver, lap: number, before: number, d: number, landed: boolean, events: Cue[]) {
  for (const gate of challengesFor(track).flights) {
    if (lap !== gate.lap || d < gate.at || before > gate.landingEnd || car.pickupLap[gate.source] !== lap) continue;
    if (before < gate.at && car.height > 0 && car.pickupLap[gate.id] !== lap &&
        Math.hypot(car.offset - gate.offset, car.height + 1 - gate.height) <= gate.radius) {
      car.pickupLap[gate.id] = lap;
      car.nitro += 0.35;
      events.push("hoop");
    }
    if (landed && d >= gate.landingStart && d <= gate.landingEnd && car.pickupLap[gate.id + 1] !== lap &&
        Math.abs(car.offset - gate.landingOffset) <= gate.landingWidth / 2) {
      car.pickupLap[gate.id + 1] = lap;
      car.miniTime = Math.max(car.miniTime, 1.35);
      car.doubleTime = Math.max(car.doubleTime, 0.54);
      events.push("bullseye");
    }
  }
}

export function courseCrossings(track: Track, car: Driver, last: number, airborne: boolean, time: number, events: Cue[]) {
  if (car.shortcut || car.distance < 0 || car.distance <= last) return;
  const lap = Math.floor(car.distance / track.length);
  const before = last - lap * track.length;
  const d = car.distance - lap * track.length;
  if (airborne) flightRewards(track, car, lap, before, d, !car.height, events);
  if (car.height) return;
  const { zones, props } = challengesFor(track);
  if (track.circuit.id === "orbit" && before < HELIX_START && d >= HELIX_START) events.push("helix");
  if (track.circuit.id === "lantern" && car.drift && car.speed > 15) {
    for (const z of zones) {
      if (z.lap !== lap || before >= z.end || d < z.end || car.pickupLap[z.id] === lap ||
          Math.abs(car.offset - z.offset) > z.width / 2) continue;
      car.pickupLap[z.id] = lap;
      car.nitro += 0.32;
      events.push("lantern");
    }
  }
  for (const prop of props) {
    if (prop.lap !== lap || before >= prop.at || d < prop.at || car.pickupLap[prop.id] === lap ||
        Math.abs(car.offset - propOffset(prop, time)) > 2) continue;
    car.pickupLap[prop.id] = lap;
    if (prop.moving && !car.boostTime && !car.invulnerable) {
      car.speed *= 0.88;
      car.bump = Math.max(car.bump, 0.11);
      events.push("hazard");
    } else {
      car.nitro += 0.18;
      events.push("smash");
    }
  }
}
