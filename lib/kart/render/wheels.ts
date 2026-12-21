import { Group, LatheGeometry, MeshBasicMaterial, RingGeometry, TorusGeometry, Vector2 } from "three";
import { canvasMap, Parts, type surfaces } from "./geometry";

const tire = new LatheGeometry([
  [0.235, -0.21], [0.3, -0.22], [0.368, -0.207], [0.391, -0.174], [0.397, -0.135],
  [0.398, -0.077], [0.39, -0.07], [0.398, -0.063], [0.398, 0.063], [0.39, 0.07],
  [0.398, 0.077], [0.397, 0.135], [0.391, 0.174], [0.368, 0.207], [0.3, 0.22], [0.235, 0.21],
].map(p => new Vector2(...p)), 40);

function lettering() {
  const map = canvasMap(256, 256, ctx => {
    ctx.fillStyle = "#171922";
    ctx.fillRect(0, 0, 256, 256);
    ctx.translate(128, 128);
    ctx.font = "italic 900 16px Arial";
    ctx.textAlign = "center";
    for (let j = 0; j < 2; j++) {
      ctx.save();
      ctx.rotate(-0.59);
      for (const ch of "VOLT • SPORT") {
        ctx.fillStyle = "#f4f7ed";
        ctx.fillText(ch, 0, -97);
        ctx.rotate(0.11);
      }
      ctx.restore();
      ctx.fillStyle = "#ffc11d";
      for (let i = 0; i < 3; i++) ctx.fillRect(94, -5 + i * 8, 13, 5);
      ctx.rotate(Math.PI);
    }
  });
  return new MeshBasicMaterial({ map, vertexColors: true });
}

export function wheelPair(m: ReturnType<typeof surfaces>, paint: string, detailed: boolean) {
  const wheels = new Parts(m.rubber);
  const text = detailed ? lettering() : null;
  const axle = new Group();
  for (const sign of [-1, 1]) {
    const x = sign * 0.975;
    wheels.add(tire, "#181a24", [x, 0, 0], undefined, [0, 0, Math.PI / 2]);
    const outer = x + sign * 0.22;
    const disc = x + sign * 0.147;
    wheels.rod("#292d39", [x - 0.2, 0, 0], [x + 0.2, 0, 0], 0.244, m.metal, 32);
    wheels.add(new TorusGeometry(0.238, 0.018, 6, 40), "#cad3df", [outer, 0, 0], undefined, [0, Math.PI / 2, 0], m.metal);
    wheels.add(new TorusGeometry(0.258, 0.009, 5, 40), paint, [outer, 0, 0], undefined, [0, Math.PI / 2, 0], m.bright);
    if (text) {
      const ring = new RingGeometry(0.273, 0.354, 40);
      const uv = ring.attributes.uv;
      for (let i = 0; i < uv.count; i++) uv.setXY(i, (uv.getX(i) - 0.5) / 1.085 + 0.5, (uv.getY(i) - 0.5) / 1.085 + 0.5);
      wheels.add(ring, "white", [outer + 0.002 * sign, 0, 0], undefined, [0, sign * Math.PI / 2, 0], text);
      wheels.rod("#566170", [disc, 0, 0], [disc + 0.058 * sign, 0, 0], 0.182, m.metal, 24);
    }
    for (let i = 0; i < 7; i++) {
      const a = i * Math.PI * 2 / 7;
      const sin = Math.sin(a);
      const cos = Math.cos(a);
      wheels.box("#a9b7ce", [outer, 0.14 * cos, 0.14 * sin], [0.036, 0.204, 0.041], [a + 0.18 * sign, 0, 0], m.metal);
      if (detailed) wheels.box("#242634", [outer + 0.016 * sign, 0.164 * cos, 0.164 * sin], [0.01, 0.116, 0.02], [a + 0.18 * sign, 0, 0]);
    }
    wheels.rod("#171928", [outer - 0.024 * sign, 0, 0], [outer + 0.025 * sign, 0, 0], 0.082, m.metal);
    wheels.rod(paint, [outer + 0.026 * sign, 0, 0], [outer + 0.036 * sign, 0, 0], 0.055, m.enamel, 6);
    if (detailed) {
      const wheel = wheels.group();
      wheel.position.x = x;
      wheel.children.forEach(part => { part.position.x = -x; });
      axle.add(wheel);
    }
  }
  return detailed ? axle : wheels.group();
}
