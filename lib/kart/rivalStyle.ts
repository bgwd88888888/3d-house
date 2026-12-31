import { challengesFor } from "./challenges";
import { isFastLine } from "./courseThemes";
import type { Driver } from "./grid";
import { clamp, lerp, type Track } from "./track";

// Entry line, drift threshold, boost threshold and passing distance.
export const styles = [
  { apex: 3.5, drift: 0.35, boost: 0.36, pass: 13, risk: 0 },
  { apex: 4.1, drift: 0.31, boost: 0.43, pass: 16, risk: 7 }, // NOVA attacks the inside.
  { apex: 2.9, drift: 0.45, boost: 0.25, pass: 11, risk: 3 }, // JET saves nitro for the straights.
  { apex: 4.4, drift: 0.26, boost: 0.36, pass: 15, risk: 5 }, // KIRA links adjacent drifts.
  { apex: 3.1, drift: 0.38, boost: 0.27, pass: 17, risk: 0 }, // AXEL favours the full-width route.
  { apex: 3.6, drift: 0.32, boost: 0.47, pass: 13, risk: 2 }, // MOMO hunts jumps and cells.
  { apex: 3.9, drift: 0.33, boost: 0.29, pass: 14, risk: 6 }, // RIN specialises in tight branches.
  { apex: 3.3, drift: 0.41, boost: 0.44, pass: 10, risk: 4 }, // FLUX drafts until the last moment.
];

// Encourage different lines through the same section. Rivals can see the
// marked half of the road, but don't know the exact future obstacle position.
export function courseLine(track: Track, car: Driver, lane: number, level: number) {
  if (!car.id || !level || car.shortcut || car.height) return lane;
  const { props, zones } = challengesFor(track);
  const lap = car.laps.length;
  const d = car.distance - lap * track.length;
  for (const prop of props) {
    const ahead = prop.at - d;
    if (prop.lap !== lap || ahead < 0 || ahead > 70 || car.pickupLap[prop.id] === lap) continue;
    const dodge = prop.moving && car.boostTime * car.speed < ahead + 3;
    if (!dodge && car.id !== 5 && (car.id + prop.id) % 3) break;
    const target = prop.side * (dodge ? -2.3 : 3.3);
    return lerp(lane, target, clamp((70 - ahead) / 50, 0, 1));
  }
  for (const zone of zones) {
    if (zone.lap !== lap || d < zone.start - 55 || d > zone.end || (zone.id + car.id) % 4 >= level + 1) continue;
    const target = zone.offset * (isFastLine(zone.kind) ? 1 : -.72);
    const weight = clamp((d - zone.start + 55) / 60, 0, .76);
    return lerp(lane, target, weight);
  }
  return lane;
}

export function forkChoice(track: Track, car: Driver, field: Driver[], level: number) {
  const cut = track.nextCut(car.distance);
  if (!cut || !level || (cut.secondLap && car.distance < track.length)) return false;
  if (!car.id) return level === 2 || car.laps.length === 1;
  const style = styles[car.id];
  if (!style.risk) return false;
  if (level === 2 && style.risk === 7) return true;
  const crowd = field.filter(other => {
    const gap = other.distance - car.distance;
    return gap > 0 && gap < 39 && other.offset * cut.side > 1.4 && !other.finish;
  }).length;
  const pressure = field[0].distance - car.distance > 30 ? 1 : 0;
  const roll = (Math.round(cut.start / 29) + car.id * 5 + 3 * car.laps.length) % 7;
  return style.risk + level - 2 + pressure - Math.min(2, crowd) > roll;
}
