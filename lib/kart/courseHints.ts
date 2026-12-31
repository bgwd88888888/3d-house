import { challengesFor } from "./challenges";
import { surfaces } from "./courseThemes";
import type { Driver } from "./grid";
import { HELIX_START } from "./helix";
import { clamp, type Track } from "./track";

export function courseHint(track: Track, player: Driver) {
  if (player.shortcut || player.finish || player.speed < 8 || player.height) return "";
  const lap = player.laps.length;
  const at = player.distance - lap * track.length;
  const lead = clamp(player.speed * 1.7, 46, 120);
  const { props, flights, zones } = challengesFor(track);
  for (const prop of props) {
    if (lap !== prop.lap || at >= prop.at || prop.at - at > lead || player.pickupLap[prop.id] === lap) continue;
    if (!prop.moving) return "撞碎青色标记收集氮气";
    return prop.side < 0 ? "靠右避让 · 氮气可击破" : "靠左避让 · 氮气可击破";
  }
  if (track.circuit.id === "orbit" && at < HELIX_START && HELIX_START - at <= lead) return "磁轨加速 · 保持方向";
  for (const gate of flights) {
    if (gate.lap === lap && at < gate.launch && gate.launch - at <= lead) {
      return gate.landingOffset < 0 ? "穿环后瞄准左侧落点" : "穿环后瞄准右侧落点";
    }
  }
  for (const zone of zones) {
    if (zone.lap === lap && at < zone.start + 10 && zone.start - at <= lead) return surfaces[zone.kind].tip;
  }
  return "";
}
