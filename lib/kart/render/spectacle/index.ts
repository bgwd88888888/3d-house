import { Group } from "three";
import type { Track } from "../../track";
import { align } from "../road";
import { choreography } from "./batch";
import { eagle, phoenix } from "./birds";
import { collapse, eruption, temple } from "./earth";
import { fleet, flyover, hologram } from "./flight";
import { fireworks, iceBloom, jellyfish, koi } from "./festival";
import { spectacleAt } from "./timing";

const scenes = {
  bay: flyover, mesa: collapse, metro: hologram, maple: koi, frost: iceBloom, lantern: fireworks,
  bayan: eagle, abyss: jellyfish, celestial: phoenix, caldera: eruption, ruins: temple, orbit: fleet,
};

export function createSpectacle(actors: Group, track: Track, reducedMotion: boolean) {
  if (reducedMotion) return () => {};
  const id = track.circuit.id;
  const at = track.length * spectacleAt[id];
  const root = new Group();
  root.applyMatrix4(align(track.at(at)));
  root.visible = false;
  actors.add(root);
  const { batch, update } = choreography(root);
  scenes[id](batch);

  // Drive the crossing by road coordinates so braking, resets and online
  // corrections cannot leave a model blocking the player's path.
  return (distance: number, time: number, detail: number) => {
    const lap = Math.floor(distance / track.length);
    update(at - (distance - lap * track.length), time, lap > 0, detail);
  };
}
