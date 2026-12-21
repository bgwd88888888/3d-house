import {
  AdditiveBlending, ConeGeometry, Group, Mesh, MeshBasicMaterial, PlaneGeometry, SphereGeometry,
} from "three";
import type { Driver } from "../grid";
import { clamp, roadPosition, type TrackPoint } from "../track";
import { chassis } from "./chassis";
import { canvasMap, Parts, surfaces } from "./geometry";
import { livery } from "./livery";
import { pilot } from "./pilot";
import { wheelPair } from "./wheels";

function contactShadow() {
  const map = canvasMap(128, 128, ctx => {
    const gradient = ctx.createRadialGradient(64, 64, 0, 64, 64, 64);
    gradient.addColorStop(0, "#030515ee");
    gradient.addColorStop(0.46, "#030415cf");
    gradient.addColorStop(0.71, "#0103138a");
    gradient.addColorStop(1, "#01031300");
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, 128, 128);
  });
  const shadow = new Mesh(new PlaneGeometry(4.2, 5.4), new MeshBasicMaterial({ map, transparent: true, depthWrite: false }));
  shadow.rotation.x = -Math.PI / 2;
  shadow.position.y = 0.06;
  return shadow;
}

function distantKart(m: ReturnType<typeof surfaces>, paint: string, wing: number) {
  const parts = new Parts(m.solid);
  const dark = "#141c2e";
  parts.box(dark, [0, 0.27, 0], [1.76, 0.28, 3.1]);
  parts.box(paint, [0, 0.53, 0], [1.63, 0.49, 2.94]);
  parts.box(dark, [0, wing, 1.32], [1.98, 0.13, 0.4]);
  parts.add(new SphereGeometry(0.46, 12, 9), paint, [0, 1.531, 0]);
  parts.box(dark, [0, 1.57, -0.294], [0.73, 0.32, 0.36]);
  parts.box(paint, [0, 0.88, 0], [0.76, 0.57, 0.48]);
  for (const s of [-1, 1]) {
    parts.box(paint, [s * 0.9, 0.75, 1.08], [0.48, 0.22, 0.73]);
    parts.box("#fd362a", [s * 0.9, 0.75, 1.474], [0.38, 0.092, 0.07], undefined, m.bright);
    parts.box(dark, [s * 0.56, wing - 0.28, 1.23], [0.1, 0.59, 0.15]);
    for (const z of [1.02, -0.88]) parts.rod(dark, [s * 0.75, 0.4, z], [s * 1.19, 0.4, z], 0.4);
    parts.rod("#36c9ff", [s * 0.39, 0.52, 1.44], [s * 0.39, 0.52, 1.62], 0.128, m.bright);
  }
  return parts.group();
}

function exhaust() {
  const group = new Group();
  for (const s of [-1, 1]) {
    for (const i of [0, 1]) {
      const mat = new MeshBasicMaterial({
        color: i === 0 ? "#46b8ff" : "#c7ffff", blending: AdditiveBlending, transparent: true, depthWrite: false,
        opacity: i === 0 ? 0.6 : 0.99,
      });
      const jet = new Mesh(new ConeGeometry(i === 0 ? 0.195 : 0.11, i === 0 ? 1.87 : 1.08, 12), mat);
      jet.rotation.x = Math.PI / 2;
      jet.position.set(s * 0.39, 0, i === 0 ? 0.92 : 0.54);
      group.add(jet);
    }
  }
  group.position.set(0, 0.507, 1.7);
  return group;
}

export function buildKart(model: number, paint: string, number: number, options: { trim?: string; ghost?: boolean } = {}) {
  const detailed = !!options.trim;
  const ghost = options.ghost;
  const m = surfaces();
  const root = new Group();
  const rig = new Group();
  const body = new Parts(m.enamel);
  const trim = options.trim ?? "#f8fbff";
  const wing = chassis(body, m, paint, trim, model);
  if (detailed) livery(body, number, wing);
  const head = pilot(body, m, paint, trim);
  const frame = body.group();
  const front = wheelPair(m, paint, detailed);
  const back = front.clone();
  front.position.set(0, 0.397, -0.883);
  back.position.set(0, 0.397, 1.012);
  const shadow = contactShadow();
  const flames = exhaust();
  flames.visible = false;
  frame.add(head, front, back);
  const distant = detailed || ghost ? null : distantKart(m, paint, wing);
  if (distant) rig.add(distant);
  rig.add(frame, flames);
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
  return { root, rig, front, back, head, flames, shadow, detailed, distant, frame };
}

export type Vehicle = ReturnType<typeof buildKart>;
type Pose = Pick<Driver, "distance" | "offset" | "height" | "drift" | "yaw">;

export function placeKart(kart: Vehicle, p: TrackPoint, pose: Pose, time: number, car?: Driver) {
  const { root, rig, front, back, head, shadow, flames } = kart;
  const turn = car?.wheel ?? 0;
  const slide = car ? car.drift * Math.min(car.driftTime * 5, 1) : pose.drift;
  const yaw = -pose.yaw - slide * 0.38 - turn * 0.065;
  const trick = car?.trick ? Math.sin(Math.PI * clamp((car.airTime - 0.15) / 0.7, 0, 1)) : 0;
  root.position.copy(roadPosition(p, pose.offset, 0.031));
  root.rotation.set(Math.asin(p.grade), -p.heading, Math.atan(p.bank), "YXZ");
  rig.position.y = pose.height + (car?.bump ?? 0) * 0.28 + Math.sin(time * 19) * 0.004;
  rig.rotation.set(clamp((car?.vertical ?? 0) * 0.028, -0.22, 0.25) * Math.min(pose.height, 1) + trick * 0.19,
    yaw - trick * 0.52, turn * 0.044 + trick * 0.68, "YXZ");
  shadow.rotation.z = yaw;
  shadow.material.opacity = 1 / (1 + pose.height);
  const spin = -pose.distance / 0.397;
  back.rotation.x = spin;
  if (kart.detailed) {
    front.children.forEach(wheel => wheel.rotation.set(spin, -turn * 0.23 + slide * 0.28, 0, "YXZ"));
  } else front.rotation.x = spin;
  head.rotation.z = -turn * 0.135;
  head.rotation.y = -turn * 0.3 + slide * 0.16;
  head.position.y = 1.531 + Math.sin(time * 9.5) * 0.006;
  flames.visible = Boolean(car && (car.boostTime || car.miniTime));
  if (flames.visible) flames.scale.z = (car?.boostTime ? 1.24 : 0.74) * (1 + 0.21 * Math.sin(time * 51));
}
