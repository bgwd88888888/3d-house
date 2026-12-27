import { clamp, wrap, type Track } from "../track";

// A kart and its chase camera cross the divider at different times. Inside
// that gap both decks share the same tangent, but their lateral origins differ.
export function corridorWeight(track: Track, distance: number, branch: boolean, pull: number) {
  const cut = track.cut;
  if (!cut) return 1;
  const d = wrap(distance, track.length);
  const metres = Math.min(Math.abs(d - cut.start), Math.abs(d - cut.end)) * (branch ? cut.ratio : 1);
  const t = clamp((metres - pull) / 18, 0, 1);
  return t * t * (3 - 2 * t);
}
