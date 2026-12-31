import {
  Group, Mesh, MeshBasicMaterial, PlaneGeometry, SphereGeometry, Vector3,
} from "three";
import { KARTS, type Driver } from "../grid";
import { RACERS } from "../racers";
import type { Edition } from "../series";
import { trickAngle } from "../stunts";
import { clamp, roadPosition, type TrackPoint } from "../track";
import { rollAxle } from "./forgedWheel";
import { canvasMap, Parts, surfaces } from "./geometry";
import { paintLight } from "./paintLight";
import { pilot } from "./pilot";
import { buildSpecial } from "./sss/assembly";
import { flameBank } from "./sss/jets";
import { rest, suspension, wingLoad } from "./suspension";

function contactShadow(light?: string) {
  const map = canvasMap(128, 128, ctx => {
    const gradient = ctx.createRadialGradient(64, 64, 0, 64, 64, 64);
    gradient.addColorStop(0, "#030515ee");
    gradient.addColorStop(0.46, "#030415cf");
    gradient.addColorStop(0.71, "#0103138a");
    gradient.addColorStop(1, "#01031300");
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, 128, 128);
    for (const x of [34, 94]) for (const y of [42, 88]) {
      const patch = ctx.createRadialGradient(x, y, 0, x, y, 14);
      patch.addColorStop(0, "#020511ed");
      patch.addColorStop(0.46, "#04051699");
      patch.addColorStop(1, "#04051600");
      ctx.fillStyle = patch;
      ctx.fillRect(x - 14, y - 14, 28, 28);
    }
    if (light) {
      for (const [x,y,r] of [[24,66,17],[104,66,17],[48,108,19],[80,108,19]]) {
        const pool = ctx.createRadialGradient(x,y,0,x,y,r);
        pool.addColorStop(0, light + "96");
        pool.addColorStop(0.48, light + "3b");
        pool.addColorStop(1, light + "00");
        ctx.fillStyle = pool;
        ctx.fillRect(x-r,y-r,r*2,r*2);
      }
    }
  });
  const shadow = new Mesh(new PlaneGeometry(4.05, 6.27), new MeshBasicMaterial({ map, transparent: true, depthWrite: false }));
  shadow.rotation.x = -Math.PI / 2;
  shadow.position.y = 0.06;
  return shadow;
}

function distantKart(m: ReturnType<typeof surfaces>, paint: string, aero: ReturnType<typeof buildSpecial>, racer: number, spec: Edition) {
  const parts = new Parts(m.solid, true);
  const dark = "#141c2e";
  const crown = paint;
  parts.box(dark, [0, 0.27, 0], [1.76, 0.28, 3.1]);
  parts.box(paint, [0, 0.53, 0], [1.63, 0.49, 2.94]);
  for (const [x, y, z, radius] of spec.ports) {
    parts.rod(dark, [x, y, 1.41], [x, y, z], radius);
    parts.rod(spec.light, [x, y, z], [x, y, z + 0.01], radius * 0.67, m.bright);
  }
  parts.add(new SphereGeometry(0.316, 12, 9), crown, [0, 1.293, 0.107], [1, 1, 0.76]);
  parts.box(dark, [0, 1.293, -0.05], [0.497, 0.188, 0.206]);
  parts.box(paint, [0, 0.88, 0], [0.79, 0.57, 0.64]);
  parts.box(dark, [0, 1.01, -0.43], [1.12, 0.54, 0.14], [-0.8, 0, 0]);
  for (const s of [-1, 1]) {
    parts.box(RACERS[racer].color, [s * 0.064, 1.354, 0.335], [0.077, 0.107, 0.047], undefined, m.bright);
    parts.box(paint, [s * 0.88, 0.793, 0.105], [0.60, 0.25, 2.83]);
    parts.box("#fd362a", [s * 0.9, 0.75, 1.474], [0.38, 0.092, 0.07], undefined, m.bright);
    parts.box(dark, [s * 0.56, aero.wing.position.y - 0.28, 1.23], [0.1, 0.59, 0.15]);
    for (const z of [1.02, -0.88]) parts.rod(dark, [s * 0.75, 0.4, z], [s * 1.19, 0.4, z], 0.4);
  }
  // Bake the actual wing, including the model's individual light strips,
  // into the same two material batches as the distant body.
  aero.deploy(0, 0.44, 0);
  aero.wing.updateMatrixWorld();
  aero.wing.traverse(part => {
    if (!(part instanceof Mesh)) return;
    parts.root.copy(part.matrixWorld);
    parts.add(part.geometry, part.geometry.attributes.color, undefined, undefined, undefined, part.material);
  });
  aero.reset();
  return parts.group();
}

export function buildKart(model: number, paint: string, number: number, options: { trim?: string; ghost?: boolean; racer?: number; mobileRace?: boolean } = {}) {
  const detailed = !!options.trim;
  const ghost = options.ghost;
  const m = surfaces(detailed);
  const root = new Group();
  const rig = new Group();
  const body = new Parts(m.enamel, !detailed, detailed && options.mobileRace);
  const spec = KARTS[model];
  const trim = options.trim ?? spec.trim;
  const special = buildSpecial({ spec, paint, trim, body, m }, number);
  const { wing, axle: front } = special;
  const racer = options.racer ?? 2;
  // Lower the seat inside the monocoque. The steering linkage, gaze and
  // helmet move in a single uniform space, independent of the wheelbase.
  const seat = new Group();
  seat.scale.set(0.711, 0.728, 0.546);
  seat.position.set(0, 0.162, 0.075);
  seat.updateMatrix();
  body.root.copy(seat.matrix);
  const { head, wheel, animate } = pilot(body, m, paint, trim, racer, spec.light);
  seat.add(head);
  if (wheel) seat.add(wheel);
  const frame = body.group();
  const back = front.clone();
  const length = "chassis" in spec ? 1.232 : 1.186;
  for (const axle of [front, back]) {
    axle.scale.x = 0.92;
    axle.position.set(0, 0.397, (axle === front ? -0.883 : 1.012) * length);
  }
  const shadow = contactShadow(detailed ? spec.core : undefined);
  const flames = flameBank(spec, detailed);
  frame.add(seat);
  const chassis = new Group();
  chassis.scale.set(0.92, 0.901, length);
  if (special.lamps) frame.add(special.lamps.mesh);
  const distant = detailed || ghost ? null : distantKart(m, paint, special, racer, spec);
  if (distant) {
    distant.scale.copy(chassis.scale);
    rig.add(distant);
  }
  rig.add(front, back);
  chassis.add(frame, wing, flames.mesh);
  rig.add(chassis);
  if (flames.spill) {
    flames.spill.position.z *= length;
    rig.add(flames.spill);
  }
  root.add(rig, shadow);
  if (ghost) {
    rig.traverse(child => {
      if (child instanceof Mesh) {
        child.material.transparent = true;
        child.material.opacity = 0.31;
        child.material.depthWrite = false;
        child.castShadow = false;
      }
    });
    shadow.visible = false;
  }
  return { root, rig, front, back, head, animate, wing, flames, shadow, detailed, distant, frame, special,
    chassis, load: rest, lastTime: 0, reflection: paintLight(m.enamel) };
}

export type Vehicle = ReturnType<typeof buildKart>;
type Pose = Pick<Driver, "distance" | "offset" | "height" | "drift" | "yaw">;

const pivot = new Vector3();

export function placeKart(kart: Vehicle, p: TrackPoint, pose: Pose, time: number, car?: Driver, eye?: Vector3, range = 42, reduced = false) {
  const { root, rig, front, back, head, shadow, flames, chassis, distant } = kart;
  const turn = car?.wheel ?? 0;
  const slide = car?.slide ?? pose.drift;
  const yaw = -pose.yaw - slide * 0.565 - turn * 0.06;
  const rotation = car?.trick && !reduced ? trickAngle(car.trickPhase) : 0;
  root.position.copy(roadPosition(p, pose.offset, 0.031));
  root.rotation.set(Math.asin(p.grade), -p.heading, Math.atan(p.bank), "YXZ");
  rig.position.set(0, pose.height + (car?.bump ?? 0) * (kart.detailed ? 0 : 0.28), 0);
  const pitch = clamp((car?.vertical ?? 0) * 0.025, -0.22, 0.25) * Math.min(pose.height, 1);
  rig.rotation.set(pitch - (car?.roll ? 0 : rotation), yaw, (kart.detailed ? 0 : turn * 0.044) + rotation * (car?.roll ?? 0), "YXZ");
  if (rotation) {
    // Rotate about the chassis centre, keeping its centre of mass on the flight arc.
    rig.position.y += 0.76;
    rig.position.sub(pivot.set(0, 0.76, 0).applyQuaternion(rig.quaternion));
  }
  shadow.rotation.z = yaw;
  shadow.material.opacity = 1 / (1 + pose.height);
  if (distant && eye) {
    const distance = root.position.distanceToSquared(eye);
    const threshold = range * (distant.visible ? 0.94 : 1.06);
    distant.visible = distance > threshold ** 2;
    kart.wing.visible = kart.frame.visible = front.visible = back.visible = !distant.visible;
    if (distant.visible) {
      const far = distance > (range * 2.4) ** 2;
      shadow.visible = !far;
      if (!far && (car?.boostTime || car?.miniTime)) flames.animate(time, car);
      else flames.mesh.visible = false;
      return;
    }
    shadow.visible = true;
  }
  const spin = -pose.distance / 0.397;
  if (kart.detailed) {
    kart.load = car ? suspension(kart.load, car, time - kart.lastTime) : rest;
    kart.lastTime = time;
    chassis.position.y = -kart.load.compression;
    chassis.rotation.set(kart.load.pitch, 0, kart.load.roll);
    rollAxle(front, spin, -turn * 0.23 + slide * 0.28);
    rollAxle(back, spin);
  } else front.rotation.x = back.rotation.x = spin;
  head.rotation.z = -turn * 0.135;
  head.rotation.y = -turn * 0.3 + slide * 0.16;
  head.position.y = 1.55 + Math.sin(time * 9.5) * 0.006;
  kart.animate(time, turn, car?.speed ?? 0);
  const load = wingLoad(car?.speed ?? 0, slide, car?.boostTime ? 1 : car?.miniTime ? 0.75 : 0, kart.load.brake);
  kart.special.deploy(time, load, turn + slide * 0.34, kart.load.brake);
  flames.animate(time, car);
}
