import { angle, clamp, type Track } from "./track";

// Accumulate signed changes along the road. Comparing just the two end headings
// would cancel an S-bend or point the wrong way halfway up a spiral.
export function upcomingTurns(track: Pick<Track, "at">, distance: number, speed: number) {
  const lead = clamp(speed * 1.55, 44, 119);
  let heading = track.at(distance).heading;
  let turn = 0;
  let following = 0;
  for (let ahead = 6; ahead <= lead * 1.75; ahead += 6) {
    const next = track.at(distance + ahead).heading;
    const change = angle(next - heading);
    heading = next;
    if (Math.abs(turn) < 0.56) {
      if (ahead > lead) break;
      if (change * turn < 0) turn = 0;
      turn += change;
    } else if (change * turn < 0) {
      following += change;
    } else {
      if (Math.abs(following) > 0.12) break;
      following = 0;
      turn += change;
    }
  }
  return { turn: Math.abs(turn) >= 0.56 ? turn : 0, following: Math.abs(following) >= 0.58 ? following : 0 };
}
