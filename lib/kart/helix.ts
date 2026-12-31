import type { Track } from "./track";

// The straight above the station bridge has no takeoffs, tunnels or splits.
export const HELIX_START = 5148;
export const HELIX_END = 5364;

export function inHelix(track: Track, at: number) {
  return track.circuit.id === "orbit" && at >= HELIX_START - 15 && at <= HELIX_END + 15;
}

export function helixAngle(at: number) {
  const t = Math.min(1, Math.max(0, (at - HELIX_START) / (HELIX_END - HELIX_START)));
  return Math.PI * 2 * t * t * (3 - t * 2);
}
