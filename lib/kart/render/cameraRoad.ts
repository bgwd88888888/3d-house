import { clamp, wrap, type Track } from "../track";

// A kart and its chase camera cross the divider at different times. Inside
// that gap both decks share the same tangent, but their lateral origins differ.
export function corridorWeight(track: Track, distance: number, branch: boolean, pull: number) {
  const d = wrap(distance, track.length);
  let metres = Infinity;
  for (const cut of track.cuts) {
    const gap = Math.min(Math.abs(d - cut.start), Math.abs(d - cut.end));
    metres = Math.min(metres, gap * (branch ? cut.ratio : 1));
  }
  const t = clamp((metres - pull) / 35, 0, 1);
  return t * t * (3 - 2 * t);
}
