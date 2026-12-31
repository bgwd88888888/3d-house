import { LatheGeometry, RingGeometry, Vector2 } from "three";
import type { Parts, surfaces } from "./geometry";
import { forgedAxle } from "./forgedWheel";

const slick = new LatheGeometry([
  [0.23, -0.21], [0.378, -0.21], [0.398, -0.16], [0.398, 0.16], [0.378, 0.21], [0.23, 0.21],
].map(p => new Vector2(...p)), 16);

export function wheelPair(m: ReturnType<typeof surfaces>, paint: string, body: Parts, model: number) {
  const spokes = [5, 9, 6][model];
  const sweep = [0.326, 0.49, 0.062][model];
  const alloy = model === 2 ? "#ffbe54" : "#c7d6f8";
  if (!body.lowDetail) return forgedAxle(body, m, { spokes, sweep, alloy, accent: paint, light: paint, offset: 0.975 });
  const wheels = body.subassembly(m.rubber);
  for (const sign of [-1, 1]) {
    const x = sign * 0.975;
    wheels.add(slick, "#181a24", [x, 0, 0], undefined, [0, 0, Math.PI / 2]);
    const outer = x + sign * 0.22;
    wheels.rod("#292d39", [x - 0.2, 0, 0], [x + 0.2, 0, 0], 0.244, m.metal, 32);
    wheels.add(new RingGeometry(0.245, 0.27, 16), paint, [outer, 0, 0], undefined, [0, Math.PI / 2, 0], m.bright);
    for (let i = 0; i < spokes; i++) {
      const a = i * Math.PI * 2 / spokes;
      wheels.box(alloy, [outer, 0.14 * Math.cos(a), 0.14 * Math.sin(a)],
        [0.036, 0.204, model === 1 ? 0.03 : 0.056], [a + sweep * sign, 0, 0], m.metal);
    }
    wheels.rod("#171928", [outer - 0.024 * sign, 0, 0], [outer + 0.025 * sign, 0, 0], 0.082, m.metal);
    wheels.rod(paint, [outer + 0.026 * sign, 0, 0], [outer + 0.036 * sign, 0, 0], 0.055, m.enamel, 6);
  }
  return wheels.group();
}
