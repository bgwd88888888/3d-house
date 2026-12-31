import { Group, MeshBasicMaterial, MeshLambertMaterial, OctahedronGeometry } from "three";
import { challengesFor } from "../challenges";
import { propOffset } from "../courseDriving";
import { courseThemes, type SurfaceKind } from "../courseThemes";
import type { Driver } from "../grid";
import type { Track } from "../track";
import { Parts } from "./geometry";
import { align } from "./road";

const finishes: Record<SurfaceKind, [string, string]> = {
  water: ["#ff9852", "#fff4c6"], sand: ["#b95231", "#ffb561"], draft: ["#5746e8", "#f995ff"],
  gutter: ["#872934", "#f8b454"], ice: ["#347dd9", "#b2eeff"], lantern: ["#d93335", "#ffaf48"],
  grass: ["#965635", "#fee990"], current: ["#134886", "#65cff4"], cloud: ["#4984ac", "#fff4bf"],
  magma: ["#542b45", "#ff7238"], moss: ["#576558", "#b4c778"], magnet: ["#363872", "#baaaff"],
};

function cargo(parts: Parts, kind: SurfaceKind) {
  const [body, trim] = finishes[kind];
  if (kind === "water" || kind === "current" || kind === "lantern") {
    parts.sphere(body, [0, 1.08, 0], [1.07, 1.04, 1.07]);
    for (const y of [.35, 1.81]) parts.rod(trim, [0, y - .12, 0], [0, y + .12, 0], .86);
    parts.rod("#24233b", [0, 1.9, 0], [0, 2.13, 0], .51);
  } else if (kind === "ice" || kind === "cloud" || kind === "magma" || kind === "sand") {
    const shard = new OctahedronGeometry();
    parts.add(shard, body, [0, 1.15, 0], [1.05, 1.25, .94], [.1, .85, .14]);
    for (const s of [-1, 1]) parts.add(shard, trim, [.71 * s, .85, 0], [.54, .91, .64], [0, .25, -.39 * s]);
  } else {
    parts.box(body, [0, 1, 0], [2, 1.73, 1.64]);
    for (const s of [-1, 1]) {
      parts.box(trim, [.83 * s, 1, 0], [.17, 1.78, 1.68]);
      parts.box(trim, [0, 1 + .79 * s, 0], [2.08, .19, 1.72]);
      parts.box(trim, [0, 1, .84], [2.23, .15, .07], [0, 0, s * .74]);
    }
  }
}

// Keep the symbol and collision footprint consistent across the themed shells.
function obstacle(kind: SurfaceKind, moving: boolean) {
  const parts = new Parts(new MeshLambertMaterial({ vertexColors: true }), true);
  const light = new MeshBasicMaterial({ vertexColors: true });
  const rim = moving ? "#ff3d43" : "#26ffe1";
  const dark = "#181b34";
  cargo(parts, kind);
  parts.rod(dark, [0, .03, 0], [0, .24, 0], 1.14);
  parts.rod(rim, [0, .08, 0], [0, .17, 0], 1.17, light);
  const tilt: [number, number, number] = [0, 0, Math.PI / 4];
  parts.box(rim, [0, 1.24, 1.01], [1.45, 1.45, .14], tilt, light);
  parts.box(dark, [0, 1.24, 1.09], [1.21, 1.21, .08], tilt, light);
  if (moving) {
    parts.box("#ffd358", [0, 1.42, 1.15], [.26, .66, .05], undefined, light);
    parts.box("#ffd358", [0, .9, 1.15], [.23, .2, .05], undefined, light);
    for (const side of [-1, 1]) {
      parts.box(dark, [side * 1.05, .68, 0], [.58, .46, .78]);
      parts.box(rim, [side * 1.1, .68, .41], [.4, .2, .08], undefined, light);
    }
  } else {
    for (const s of [-1, 1]) parts.box("#f0ffff", [.21 * s, 1.27, 1.15], [.57, .24, .05], [0, 0, -s * .72], light);
  }
  const root = new Group();
  parts.finish(root, false, false);
  return root;
}

export function createRoadProps(actors: Group, track: Track) {
  const { kind } = courseThemes[track.circuit.id];
  const reward = obstacle(kind, false);
  const danger = obstacle(kind, true);
  const pieces = challengesFor(track).props.map(prop => {
    const anchor = new Group();
    anchor.applyMatrix4(align(track.at(prop.at)));
    const model = (prop.moving ? danger : reward).clone();
    anchor.add(model);
    actors.add(anchor);
    return { anchor, prop, model };
  });
  return (player: Driver, time: number, detail: number) => {
    const lap = player.laps.length;
    const at = player.distance - lap * track.length;
    for (const { anchor, prop, model } of pieces) {
      const ahead = prop.at - at;
      anchor.visible = lap === prop.lap && ahead >= -24 && ahead <= 110 + 75 * detail && player.pickupLap[prop.id] !== lap;
      if (anchor.visible) model.position.x = propOffset(prop, time);
    }
  };
}
