import { Color, DoubleSide, Group, Matrix4, MeshBasicMaterial, RingGeometry, TorusGeometry } from "three";
import type { FlightGate } from "../../challenges";
import type { CircuitId } from "../../circuits";
import { roadPosition, type Track } from "../../track";
import { panel } from "../coachwork";
import { Parts, type XYZ } from "../geometry";
import { colors, sides } from "../scenery";
import { paint } from "./markings";

// The same clear opening is framed by swept blades, sun rays, crystal tips
// or orbital segments. Only the trim moves, never the target aperture.
const crowns: Record<CircuitId, [blades: number, reach: number, sweep: number]> = {
  bay: [6, .22, .21], mesa: [12, .16, 0], metro: [4, .15, -.32],
  maple: [9, .22, .08], frost: [6, .31, 0], lantern: [8, .14, -.07],
  bayan: [3, .18, .35], abyss: [10, .17, -.15], celestial: [5, .25, .16],
  caldera: [13, .22, .09], ruins: [4, .24, 0], orbit: [3, .1, -.47],
};

const white = "#fffff3", dark = "#111932";

function portal(id: CircuitId, tint: string, accent: string, material: MeshBasicMaterial) {
  const [count, reach, sweep] = crowns[id];
  const shell = new Parts(material);
  const root = new Group(), rotor = new Group();
  shell.add(new TorusGeometry(1.09, .086, 8, 64), dark);
  shell.add(new RingGeometry(1, 1.17, 64), tint, [0, 0, .071]);
  shell.add(new RingGeometry(1, 1.046, 64), white, [0, 0, .09]);
  const span = Math.PI * 2 / count;
  const rim = new RingGeometry(1.074, 1.148, 12, -.4 * span, .8 * span);
  for (let i = 0; i < count; i++) {
    shell.root.makeRotationZ(i * span);
    shell.add(rim, i % 2 ? accent : tint, [0, 0, .092]);
    const tip: XYZ = [1.15 + reach, sweep, -.06];
    const w = Math.min(.18, span * .34);
    panel(shell, accent, [[1.11, -w, 0], tip, [1.2, 0, .087]]);
    panel(shell, tint, [[1.11, w, 0], tip, [1.2, 0, .087]]);
    shell.box(white, [1.14, 0, .105], [.114, .046, .022]);
  }
  shell.finish(root, false, false);
  const streak = new RingGeometry(1.055, 1.089, 9, 0, .41);
  for (let i = 0; i < 3; i++) {
    shell.root.makeRotationZ(i * Math.PI * 2 / 3);
    shell.add(streak, white, [0, 0, .112]);
    shell.box(white, [1.075, 0, .127], [.09, .09, .038], [0, 0, .785]);
  }
  shell.finish(rotor, false, false);
  root.add(rotor);
  return root;
}

function landingPaint(tint: string, clock: { value: number }) {
  return paint({ clock, tint: { value: new Color(tint) } }, `
    uniform vec3 tint;
    void main() {
      vec2 q = abs(2.*mark - 1.);
      float edge = max(q.x, q.y);
      float radius = length(vec2(q.x, q.y*1.6));
      float corner = max(.87 - edge, .61 - min(q.x, q.y));
      float ring = abs(radius - .64) - .058;
      float center = min(radius - .13, abs(radius - .29) - .036);
      float sights = max(min(q.x, q.y) - .034, abs(radius - .66) - .21);
      float pulse = .5 + .5*cos(16.*edge - 5.*clock);
      vec3 color = mix(vec3(.01, .02, .07), tint, .07 + .28*pulse);
      color = mix(color, tint, inside(min(.942 - edge, ring - .08)));
      float line = inside(min(min(corner, ring), min(center, sights)));
      gl_FragColor = vec4(mix(color, vec3(1.), line), .73 + .27*max(line, inside(.91 - edge)));
      #include <colorspace_fragment>
    }`);
}

// Fit the guiding fins to the actual lip without covering the jump arrows.
function launchWings(track: Track, gate: FlightGate, tint: string, material: MeshBasicMaterial) {
  const fins = new Parts(material);
  for (const sign of sides) {
    const vertex = (back: number, spread: number, lift: number): XYZ => {
      const distance = gate.launch - back;
      const offset = gate.launchOffset + sign * spread;
      const height = track.takeoff({ distance, offset, height: 0, shortcut: false })?.height ?? 0;
      return roadPosition(track.at(distance), offset, height + lift).toArray();
    };
    for (let i = 0; i < 3; i++) {
      const d = .16 + i * 2.53, h = .92 - i * .22;
      const tip = vertex(d, 1.65, .15), shoulder = vertex(d + .85, 2.36, h);
      const tail = vertex(d + 2.04, 2.44, .12);
      panel(fins, tint, [tip, shoulder, tail]);
      panel(fins, dark, [tip, tail, vertex(d, 2.56, .065)]);
      fins.rod(white, tip, shoulder, .074, undefined, 5);
    }
  }
  return fins.group();
}

export function flightStyle(track: Track, lap: number, clock: { value: number }) {
  const id = track.circuit.id;
  const [, primary, secondary] = colors[id];
  const tint = lap ? secondary : primary;
  const material = new MeshBasicMaterial({ vertexColors: true, side: DoubleSide });
  const ring = portal(id, tint, lap ? primary : secondary, material);
  return {
    landing: landingPaint(tint, clock),
    launch: (gate: FlightGate) => launchWings(track, gate, tint, material),
    ring(gate: FlightGate) {
      const p = track.at(gate.at);
      const node = ring.clone();
      node.position.copy(roadPosition(p, gate.offset, gate.height));
      node.rotation.y = -p.heading;
      node.scale.setScalar(gate.radius);
      node.matrixAutoUpdate = false;
      node.updateMatrix();
      // The hit test measures height relative to the bank under the kart.
      node.matrix.multiply(new Matrix4().makeShear(p.bank, 0, 0, 0, 0, 0));
      return { node, rotor: node.children[1] };
    },
  };
}
