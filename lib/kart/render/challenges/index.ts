import type { Group, Object3D } from "three";
import { challengesFor } from "../../challenges";
import type { Driver } from "../../grid";
import type { Track } from "../../track";
import { flightStyle } from "./flight";
import { exitLanterns } from "./lanterns";
import { marking } from "./markings";
import { surfacePaint } from "./surfaces";

const behind = 18;

export function createChallengeArt(actors: Group, track: Track, reducedMotion: boolean) {
  const { zones, flights } = challengesFor(track);
  const clock = { value: 0 };
  const pieces: { node: Object3D; lap: number; start: number; until: number; id?: number;
    animate?: (player: Driver, detail: number) => void }[] = [];
  const paint = zones.length && surfacePaint(zones[0].kind, clock);
  if (paint) for (const zone of zones) {
    const { lap, start, end } = zone;
    const node = marking(track, zone, paint, Math.round((end - start) / 10));
    pieces.push({ node, lap, start, until: end + behind });
    if (zone.kind === "lantern") {
      const lamps = exitLanterns(track, zone);
      pieces.push({ node: lamps.node, lap, start: end, until: end + behind,
        animate: player => lamps.light(player.pickupLap[zone.id] === lap, clock.value) });
    }
  }
  // Each lap shares the ring geometry and both materials across all ramps.
  const styles: ReturnType<typeof flightStyle>[] = [];
  for (const gate of flights) {
    const { lap, launch, at, id, landingStart: start, landingEnd: end } = gate;
    const style = styles[lap] ??= flightStyle(track, lap, clock);
    const { node, rotor } = style.ring(gate);
    const target = marking(track, { start, end, width: gate.landingWidth, offset: gate.landingOffset }, style.landing);
    pieces.push({ node: style.launch(gate), lap, start: launch - 8, until: launch + behind });
    // Retire missed hoops before the chase camera can pass through the rim.
    pieces.push({ node, lap, start: at, until: at, id, animate: (_, detail) => {
      rotor.visible = detail > .65;
      rotor.rotation.z = clock.value * (lap ? 1.9 : -1.55);
    } });
    pieces.push({ node: target, lap, start, until: end + behind, id: id + 1 });
  }
  for (const piece of pieces) actors.add(piece.node);
  return (player: Driver, time: number, detail: number) => {
    if (!reducedMotion) clock.value = time;
    const lap = player.laps.length;
    const distance = player.distance - lap * track.length;
    const ahead = 86 + 98 * detail;
    for (const piece of pieces) {
      piece.node.visible = piece.lap === lap && piece.start <= distance + ahead && piece.until >= distance - 1e-6 &&
        (piece.id === undefined || player.pickupLap[piece.id] !== lap);
      if (piece.node.visible) piece.animate?.(player, detail);
    }
  };
}
