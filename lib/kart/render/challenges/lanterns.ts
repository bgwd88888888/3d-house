import { DoubleSide, MeshBasicMaterial } from "three";
import type { SurfaceZone } from "../../challenges";
import { roadPosition, type Track } from "../../track";
import { Parts } from "../geometry";
import { sides } from "../scenery";

export function exitLanterns(track: Track, zone: SurfaceZone) {
  const material = new MeshBasicMaterial({ vertexColors: true, side: DoubleSide });
  const parts = new Parts(material, true);
  const p = track.at(zone.end);
  for (const side of sides) {
    const x = zone.offset + side * zone.width / 2;
    parts.root.makeRotationY(-p.heading).setPosition(roadPosition(p, x, 2.44));
    parts.sphere("#ffb432", [0, 0, 0], [.4, .55, .4]);
    for (const s of sides) {
      parts.box("#ff6631", [0, s * .43, 0], [.52, .14, .52]);
      parts.box("#fffada", [0, s * .32, .31], [.34, .04, .044]);
    }
    parts.box("#fff9a6", [0, 0, .4], [.23, .23, .04], [0, 0, .785]);
    parts.box("#ff7652", [0, -.68, 0], [.07, .45, .07]);
  }
  const node = parts.group();
  return {
    node,
    light(active: boolean, time: number) {
      material.color.setRGB(active ? 1.5 : .72, active ? 1.9 : .16, active ? 1 : .21);
      node.position.y = (active ? .32 : 0) + .1 * Math.sin(3 * time);
    },
  };
}
