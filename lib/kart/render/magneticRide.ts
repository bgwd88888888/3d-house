import {
  BufferGeometry, Color, DoubleSide, Float32BufferAttribute, Matrix4, Mesh, ShaderMaterial, Vector3,
  type Group, type Object3D,
} from "three";
import { HELIX_END, HELIX_START, helixAngle } from "../helix";
import { clamp, type Track } from "../track";
import { align } from "./road";
import { trimRoadBatch } from "./roadVisibility";

const span = HELIX_END - HELIX_START;
const radius = 7;
const lift = 19;

// Sweep a banked cross-section around the bridge axis. Both ends meet
// the original deck with zero angular velocity and zero vertical speed.
export function magneticFrame(track: Track, at: number, flat: boolean) {
  const t = clamp((at - HELIX_START) / span, 0, 1);
  const angle = flat ? 0 : helixAngle(at);
  const envelope = flat ? 0 : Math.sin(t * Math.PI) ** 2;
  // Lift before moving sideways to clear the original deck's guardrails.
  const x = radius * Math.sin(angle) * envelope;
  const y = lift * envelope + radius * (1 - Math.cos(angle));
  return align(track.at(at))
    .multiply(new Matrix4().makeTranslation(x, y, 0))
    .multiply(new Matrix4().makeRotationZ(angle));
}

// Project the arrows in track coordinates. Moving the vertices backwards in
// a tilted frame would displace the driving surface by up to a metre.
function magneticPaint() {
  return new ShaderMaterial({
    vertexColors: true, side: DoubleSide,
    vertexShader: `
      varying vec2 lane;
      varying vec3 base;
      void main() {
        lane = uv;
        base = color;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.);
      }`,
    fragmentShader: `
      varying vec2 lane;
      varying vec3 base;
      void main() {
        float side = abs(lane.x);
        float stripe = abs(fract(lane.y + .33*side) - .5);
        float width = max(.002, fwidth(stripe) * .5);
        float mask = (1. - smoothstep(.075 - width, .075 + width, stripe)) * (1. - smoothstep(.74, .83, side));
        vec3 neon = mix(vec3(.06, .78, 1.), vec3(.71, 1., 1.), smoothstep(.04, .075, stripe));
        gl_FragColor = vec4(mix(base, neon, mask), 1.);
        #include <colorspace_fragment>
      }`,
  });
}

function ribbon(track: Track, flat: boolean) {
  const vertices: number[] = [], colors: number[] = [], uv: number[] = [], indices: number[] = [];
  const segments = flat ? 144 : 216;
  const bands = [
    [-1, .97, "#87faff"], [-.999, .16, "#0d2352"], [-.98, .03, "#7ceeff"], [-.94, .03, "#152e59"],
    [-.86, .03, "#413b83"], [-.83, .03, "#101a38"], [-.65, .03, "#20275a"], [-.46, .03, "#2c3174"],
    [-.28, .03, "#433e8c"], [-.264, .03, "#151e41"], [-.13, .03, "#222861"], [0, .03, "#303476"],
    [.13, .03, "#3b3982"], [.264, .03, "#433e8c"], [.28, .03, "#101a38"], [.46, .03, "#20275a"],
    [.65, .03, "#2c3174"], [.83, .03, "#413b83"], [.86, .03, "#152e59"], [.94, .03, "#7ceeff"],
    [.98, .03, "#0d2352"], [.999, .16, "#87faff"], [1, .97, "#87faff"],
  ] as const;
  const color = new Color();
  const point = new Vector3();
  const stride = bands.length;
  for (let i = 0; i <= segments; i++) {
    const at = HELIX_START + span * i / segments;
    const frame = magneticFrame(track, at, flat);
    const width = track.at(at).width;
    // An axle following the spiral sweeps beyond its nominal lane near the
    // outside rail. Taper the shoulder to zero at both bridge joints.
    const shoulder = flat ? 0 : .8 * Math.sin(i / segments * Math.PI) ** 4;
    bands.forEach(([x, y, tint], j) => {
      const edge = Math.abs(x) >= .98 ? shoulder * Math.sign(x) : 0;
      point.set(x * width + edge, y, 0).applyMatrix4(frame);
      vertices.push(point.x, point.y, point.z);
      uv.push(x, (at - HELIX_START) / 12);
      color.set(Math.abs(x) >= .98 && (at - HELIX_START) % 9 < 4.5 ? "#ed99ff" : tint);
      colors.push(color.r, color.g, color.b);
      if (i && j) {
        const k = i * stride + j;
        indices.push(k - 1, k - stride - 1, k, k, k - stride - 1, k - stride);
      }
    });
  }
  const geo = new BufferGeometry();
  geo.setAttribute("position", new Float32BufferAttribute(vertices, 3));
  geo.setAttribute("color", new Float32BufferAttribute(colors, 3));
  geo.setAttribute("uv", new Float32BufferAttribute(uv, 2));
  geo.setIndex(indices);
  const mesh = new Mesh(geo, magneticPaint());
  trimRoadBatch(mesh, 132);
  return mesh;
}

export type Warp = (node: Object3D, distance: number, offset: number) => void;

export function magneticRide(actors: Group, track: Track, flat: boolean): Warp | undefined {
  if (track.circuit.id !== "orbit") return;
  actors.add(ribbon(track, flat));
  if (flat) return;
  const turn = new Matrix4();
  const tilt = new Matrix4();
  const shift = new Matrix4();
  return (node, distance, offset) => {
    const at = distance % track.length;
    if (at <= HELIX_START || at >= HELIX_END) return;
    const t = (at - HELIX_START) / span;
    const angle = helixAngle(at);
    const spin = 12 * Math.PI * t * (1 - t) / span;
    const s = Math.sin(angle), c = Math.cos(angle);
    const slope = Math.PI * Math.sin(t * 2 * Math.PI) / span;
    const dx = radius * (c * spin * Math.sin(t * Math.PI) ** 2 + s * slope);
    const dy = lift * slope + radius * s * spin;
    const across = dx * c + dy * s;
    const rise = offset * spin + dy * c - dx * s;
    // The road normal is perpendicular to the cross-section. Pitch first
    // about that axis, then turn within the plane to follow the lane.
    const transform = magneticFrame(track, at, false)
      .multiply(shift.makeTranslation(offset, 0, 0))
      .multiply(tilt.makeRotationX(Math.atan(rise)))
      .multiply(turn.makeRotationY(-Math.atan2(across, Math.hypot(1, rise))))
      .multiply(shift.makeTranslation(-offset, 0, 0))
      .multiply(align(track.at(at)).invert());
    node.applyMatrix4(transform);
  };
}
