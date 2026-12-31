import {
  AdditiveBlending, BoxGeometry, BufferAttribute, BufferGeometry, Color, DoubleSide, DynamicDrawUsage,
  Group, InstancedMesh, Mesh, MeshBasicMaterial, Object3D, Vector3,
} from "three";
import type { Track } from "../track";
import type { Driver } from "../grid";
import { surfaceAt } from "../courseDriving";
import { inHelix } from "../helix";
import { MINI_CHARGE, SUPER_CHARGE, type Cue } from "../drive";
import { jetPower } from "./boostMotion";
import { randomSource } from "./geometry";
import { propShards } from "./propShards";
import { slipstream } from "./slipstream";
import { tireWake } from "./tireWake";
import { wingTrails } from "./sss/trails";
import type { Vehicle } from "./vehicle";

const SLOTS = 440;
const MAX_SPARKS = 138;

function tireMarks(root: Group) {
  const geometry = new BufferGeometry();
  const position = new BufferAttribute(new Float32Array(SLOTS * 12), 3).setUsage(DynamicDrawUsage);
  geometry.setAttribute("position", position);
  const indices: number[] = [];
  for (let i = 0; i < SLOTS * 4; i += 4) indices.push(i, i + 1, i + 2, i + 1, i + 3, i + 2);
  geometry.setIndex(indices);
  const marks = new Mesh(geometry, new MeshBasicMaterial({
    color: "#111222", transparent: true, depthWrite: false, opacity: 0.48, side: DoubleSide,
  }));
  marks.frustumCulled = marks.visible = false;
  geometry.setDrawRange(0, 0);
  root.add(marks);
  let cursor = 0;
  let previous: Vector3[] | undefined;
  return (kart: Vehicle, enabled: boolean) => {
    if (!enabled) {
      previous = undefined;
      return;
    }
    const wheels = [-1.03, -0.737, 0.737, 1.03].map(x => kart.rig.localToWorld(new Vector3(x, 0.043, kart.back.position.z)));
    if (previous && previous[0].distanceToSquared(wheels[0]) < 0.042) return;
    if (previous && previous[0].distanceToSquared(wheels[0]) < 22) {
      for (const s of [0, 2]) {
        const k = cursor * 4;
        for (let j = 0; j < 2; j++) {
          const v = previous[s + j];
          const w = wheels[s + j];
          position.setXYZ(k + j, v.x, v.y, v.z);
          position.setXYZ(k + j + 2, w.x, w.y, w.z);
        }
        cursor = (cursor + 1) % SLOTS;
      }
      marks.visible = true;
      geometry.setDrawRange(0, Math.min(SLOTS * 6, geometry.drawRange.count + 12));
      position.needsUpdate = true;
    }
    previous = wheels;
  };
}

export function effects(root: Group, kart: Vehicle, track: Track, reduced: boolean) {
  const dust = reduced ? undefined : tireWake(root, kart.rig, track.circuit.id);
  const wind = reduced ? undefined : slipstream(root);
  const shatter = reduced ? undefined : propShards(root, kart.rig);
  const wake = wingTrails(root, kart);
  const random = randomSource(886);
  const sparks = new InstancedMesh(new BoxGeometry(), new MeshBasicMaterial({
    blending: AdditiveBlending, transparent: true, depthWrite: false,
  }), MAX_SPARKS);
  sparks.frustumCulled = false;
  sparks.count = 0;
  sparks.setColorAt(0, new Color());
  sparks.instanceMatrix.setUsage(DynamicDrawUsage);
  root.add(sparks);
  const marks = tireMarks(root);
  const pool = Array.from({ length: MAX_SPARKS }, () => ({
    position: new Vector3(), velocity: new Vector3(), up: new Vector3(), color: new Color(), life: 0,
  }));
  let cursor = 0;
  const particle = new Object3D();
  const target = new Vector3();

  let spray = 0;
  return (car: Driver, dt: number, events: Cue[], detail: number) => {
    wind?.(dt, car.speed, jetPower(car));
    const rail = inHelix(track, car.distance % track.length);
    const surface = rail ? "magnet" : surfaceAt(track, car)?.kind;
    dust?.(car, dt, car.shortcut || (!track.inTunnel(car.distance) && !track.onBridge(car.distance)), detail, surface);
    shatter?.(dt, car.speed, detail, events.includes("hazard") ? "hazard" : events.includes("smash") ? "smash" : undefined);
    const sliding = !!car.drift && !car.height && car.speed > 13;
    marks(kart, sliding && !surface);
    const scrape = events.includes("scrape");
    const hit = scrape || events.includes("wall") || events.includes("bump");
    const chargedDrift = events.includes("superMini");
    const charge = chargedDrift || events.includes("airMini") || events.includes("landingMini") || events.includes("cell") || events.includes("land") ||
      events.includes("double") || events.includes("nitroDouble");
    const streaming = car.boostTime > 0 || car.miniTime > 0;
    wake(dt, streaming && car.speed > 15 && !hit ? jetPower(car) : 0);
    const spec = !hit && !sliding && streaming && kart.special.spec;
    if (sliding || streaming) spray += dt * detail * (sliding ? 55 + 177 * Math.abs(car.slide) : 164);
    const count = scrape ? 13 : hit ? 30 : charge ? 25 : Math.floor(spray);
    spray %= 1;
    for (let i = 0; i < count; i++) {
      const p = pool[cursor];
      cursor = (cursor + 1) % MAX_SPARKS;
      const port = spec && spec.ports[cursor % spec.ports.length];
      const side = port ? Math.sign(port[0]) : hit ? Math.sign(car.offset) : random() < 0.5 ? -1 : 1;
      if (port) p.position.set(port[0], port[1], port[2]);
      else p.position.set(side * (sliding || hit ? 1.07 : 0.39), sliding || hit ? 0.11 : 0.48, hit ? 0 : 1.37);
      (port ? kart.chassis : kart.rig).localToWorld(p.position);
      p.velocity.set(side * (random() * 4 + 0.28), random() * (charge || hit ? 11 : 3.35), random() * 9 + 2);
      p.velocity.applyQuaternion(kart.root.quaternion);
      p.up.set(0, 1, 0);
      if (rail) p.up.applyQuaternion(kart.root.quaternion);
      p.life = 0.13 + random() * 0.29;
      const intense = car.doubleTime > 0 || chargedDrift || sliding && car.driftCharge >= SUPER_CHARGE;
      if (hit) p.color.set(cursor % 3 ? "#ffad39" : "#fff7cb");
      else if (spec) p.color.set(cursor % 3 ? spec.core : spec.plume);
      else p.color.set(intense ? "#ff38c6" : hit || charge || sliding && car.driftCharge < MINI_CHARGE ? "#ff902e" : "#36cfff");
    }
    let visible = 0;
    for (const p of pool) {
      if (p.life <= 0) continue;
      p.life -= dt;
      p.velocity.addScaledVector(p.up, -dt * 12);
      particle.position.copy(p.position.addScaledVector(p.velocity, dt));
      particle.lookAt(target.copy(p.position).add(p.velocity));
      const w = Math.max(0, p.life) * 0.24;
      particle.scale.set(w, w, w * 7.5);
      particle.updateMatrix();
      sparks.setMatrixAt(visible, particle.matrix);
      sparks.setColorAt(visible, p.color);
      visible++;
    }
    sparks.visible = visible > 0;
    sparks.count = visible;
    sparks.instanceMatrix.needsUpdate = true;
    if (sparks.instanceColor) sparks.instanceColor.needsUpdate = true;
  };
}
