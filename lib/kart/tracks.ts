import { CIRCUITS } from "./circuits";
import { Track } from "./track";

export const REGIONS = ["经典", "山道", "秘境", "极限"];
export const REGION_SIZE = 3;
const tracks: Track[] = [];

export function trackAt(index: number) {
  return tracks[index] ??= new Track(CIRCUITS[index]);
}
