import { LatheGeometry, RingGeometry, Vector2 } from "three";
import { Parts, type XYZ } from "../geometry";
import { forgedAxle } from "../forgedWheel";
import { wheelPair } from "../wheels";
import { graphite, type Kit } from "./construction";

function radial(x: number, radius: number, a: number): XYZ {
  return [x, radius * Math.cos(a), radius * Math.sin(a)];
}

const rubber = [[0.274,-0.204],[0.352,-0.215],[0.394,-0.183],[0.4,-0.139],[0.4,0.139],[0.394,0.183],[0.352,0.215],[0.274,0.204]];
const tire = (sides: number) => new LatheGeometry(rubber.map(([r, y]) => new Vector2(r, y)), sides);
const distant = tire(16);
const spokeCount = { phoenix: 7, glacier: 5, eclipse: 3, regent: 8 };

export function raceWheels({ body, m, spec, paint, trim }: Kit) {
  if ("chassis" in spec) return wheelPair(m, paint, !body.lowDetail, spec.chassis);
  const spokes = spokeCount[spec.id];
  const sweep = { phoenix: 0.37, glacier: 0.51, eclipse: 0.76, regent: 0.15 }[spec.id];
  if (!body.lowDetail) return forgedAxle(m, { spokes, sweep, alloy: spec.alloy,
    accent: spec.id === "eclipse" ? trim : paint, light: spec.light, offset: 0.99 });
  const parts = new Parts(m.metal, true);
  const faces = 16;
  const turn: XYZ = [0, Math.PI / 2, 0];
  for (const s of [-1, 1]) {
    const x = 0.99 * s, lip = x + s * 0.218;
    parts.add(distant, "#141526", [x, 0, 0], undefined, [0, 0, Math.PI / 2], m.rubber);
    parts.rod(graphite, [x - 0.208, 0, 0], [x + 0.208, 0, 0], 0.285, m.rubber, faces);
    parts.add(new RingGeometry(0.252, 0.294, faces), spec.alloy, [lip, 0, 0], undefined, turn);
    parts.add(new RingGeometry(0.285, 0.299, faces), spec.light, [lip + s * 0.003, 0, 0], undefined, turn, m.bright);
    parts.rod(spec.dark, [x, 0, 0], [lip + 0.032 * s, 0, 0], 0.114, m.enamel, 12);
    parts.rod(spec.light, [lip + 0.033 * s, 0, 0], [lip + 0.045 * s, 0, 0], 0.073, m.bright, 6);
    for (let i = 0; i < spokes; i++) {
      const a = i * Math.PI * 2 / spokes;
      const root = radial(lip + 0.019 * s, 0.082, a);
      const tip = radial(lip, 0.27, a + sweep);
      parts.rod(spec.alloy, root, tip, 0.026, m.metal, 5);
      if (spec.id === "eclipse") {
        parts.add(new RingGeometry(0.208,0.25,12,1,a,1.46), spec.core, [lip+s*0.024,0,0], undefined, turn, m.bright);
      }
    }
  }
  return parts.group();
}
