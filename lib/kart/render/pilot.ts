import { TorusGeometry } from "three";
import { Parts, type surfaces } from "./geometry";
import { driverRig } from "./driverRig";
import { suitTrim } from "./suitTrim";
import { eyes } from "./eyes";
import { face } from "./face";
import { hairStyle } from "./hair";
import { raceHelmet } from "./helmet";

type Surfaces = ReturnType<typeof surfaces>;

function suit(body: Parts, m: Surfaces, paint: string, trim: string, accent: string) {
  const dark = "#141827";
  body.round(dark, [0, 0.76, 0.37], [0.8, 0.95, 0.29], 0.14, [0.16, 0, 0], m.rubber);
  body.sphere(paint, [0, 0.896, 0.042], [0.408, 0.482, 0.302], undefined, m.rubber);
  body.rod(dark, [0, 1.11, 0.042], [0, 1.34, 0.042], 0.216, m.rubber, 24);
  body.add(new TorusGeometry(0.231, 0.037, body.lowDetail ? 3 : 8, body.lowDetail ? 12 : 32),
    dark, [0, 1.19, 0], undefined, [Math.PI / 2, 0, 0], m.rubber);
  body.rod(dark, [0, 0.987, -0.411], [0, 0.53, -0.78], 0.043, m.metal);
  if (body.lowDetail) body.add(new TorusGeometry(0.233,0.022,5,12),dark,[0,0.91,-0.515],undefined,[0.5,0,0],m.rubber);
  else suitTrim(body,m,trim,accent);
  for (const s of [-1, 1]) {
    if (body.lowDetail) {
      body.rod(dark, [s * 0.21, 1.17, -0.155], [s * 0.107, 0.796, -0.279], 0.059, m.rubber);
      body.box("#ffc34a", [s * 0.158, 0.972, -0.249], [0.09, 0.052, 0.094], [0.25, 0, -s * 0.29], m.metal);
      body.box(dark, [0.235*s,0.932,-0.51], [0.161,0.216,0.181], [0.41,0,-s*0.18], m.rubber);
      body.box(trim, [0.24*s,0.957,-0.575], [0.153,0.092,0.072], [0.41,0,-s*0.18], m.enamel);
    }
    body.round(paint, [s * 0.342, 1.072, -0.025], [0.243, 0.22, 0.332], 0.078, [0.08, 0, -s * 0.34], m.rubber);
    if (body.lowDetail) body.round(trim, [s * 0.379, 1.173, -0.021], [0.203, 0.054, 0.282], 0.024, [0.08, 0, -s * 0.34], m.enamel);
    body.round(dark, [s * 0.355, 1.12, -0.186], [0.21, 0.067, 0.04], 0.019, [0.08, 0, -s * 0.34], m.rubber);
    body.box(accent, [s * 0.358, 1.12, -0.208], [0.147, 0.017, 0.008], [0.08, 0, -s * 0.34], m.bright);
    body.rod(paint, [0.34 * s, 1.054, -0.04], [0.397 * s, 0.83, -0.22], 0.112, m.rubber);
    body.rod(trim, [0.377 * s, 0.975, -0.138], [0.382 * s, 0.947, -0.158], 0.114, m.metal);
    if (body.lowDetail) {
      body.rod(dark, [0.397 * s, 0.83, -0.22], [0.24 * s, 0.93, -0.525], 0.086, m.rubber);
      body.rod(accent, [0.275 * s, 0.91, -0.457], [0.29 * s, 0.9, -0.423], 0.092);
    } else body.sphere(dark,[0.397*s,0.837,-0.218],[0.111,0.111,0.11],undefined,m.rubber);
    body.rod(dark, [s * 0.14, 0.55, 0.04], [s * 0.25, 0.714, -0.61], 0.136, m.rubber);
  }
}

export function pilot(body: Parts, m: Surfaces, paint: string, trim: string, racer: number, light: string) {
  const rig = body.lowDetail ? undefined : driverRig(m,paint,trim,light);
  suit(body, m, paint, trim, light);
  const parts = new Parts(m.enamel, body.lowDetail);
  const open = racer !== 2 && !parts.lowDetail;
  if (open) face(parts, racer);
  const gaze = open ? eyes(racer) : undefined;
  const hair = open ? hairStyle(parts,racer) : undefined;
  const tails = hair?.tails ?? [];
  raceHelmet(parts, m, paint, trim, racer, light);
  const head = parts.group();
  if (gaze) head.add(gaze.mesh);
  if (hair) head.add(hair.fringe);
  for (const tail of tails) head.add(tail);
  head.scale.setScalar(body.lowDetail ? 0.864 : 0.963);
  head.position.set(0, 1.55, 0.058);
  function animate(time: number, turn: number, speed: number) {
    rig?.steer(turn);
    gaze?.animate(time,turn);
    for (const tail of tails) {
      tail.rotation.x = -Math.min(speed / 142, 0.4) + 0.067 * Math.sin(5 * time + tail.position.x);
      tail.rotation.y = turn * 0.31 + 0.05 * Math.sin(time * 7);
    }
  }
  return { head, wheel: rig?.group, animate };
}
