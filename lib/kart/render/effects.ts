import {
  AdditiveBlending, BoxGeometry, BufferAttribute, BufferGeometry, Color, DoubleSide, DynamicDrawUsage,
  Group, InstancedMesh, Mesh, MeshBasicMaterial, Object3D, Vector3,
} from "three";
import type { Driver } from "../grid";
import { MINI_CHARGE, SUPER_CHARGE, type Cue } from "../drive";
import { randomSource } from "./geometry";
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
  marks.frustumCulled = false;
  root.add(marks);
  let cursor = 0;
  let previous: Vector3[] | undefined;
  return (kart: Vehicle, enabled: boolean) => {
    if (!enabled) {
      previous = undefined;
      return;
    }
    const wheels = [-1.122, -0.802, 0.802, 1.122].map(x => kart.rig.localToWorld(new Vector3(x, 0.043, 1.05)));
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
      position.needsUpdate = true;
    }
    previous = wheels;
  };
}

export function effects(root: Group) {
  const random = randomSource(886);
  const sparks = new InstancedMesh(new BoxGeometry(), new MeshBasicMaterial({
    blending: AdditiveBlending, transparent: true, depthWrite: false,
  }), MAX_SPARKS);
  sparks.frustumCulled = false;
  sparks.count = 0;
  sparks.instanceMatrix.setUsage(DynamicDrawUsage);
  root.add(sparks);
  const marks = tireMarks(root);
  const pool = Array.from({ length: MAX_SPARKS }, () => ({
    position: new Vector3(), velocity: new Vector3(), color: new Color(), life: 0,
  }));
  let cursor = 0;
  const particle = new Object3D();
  const target = new Vector3();

  return (kart: Vehicle, car: Driver, dt: number, events: Cue[]) => {
    const sliding = !!car.drift && !car.height && car.speed > 13;
    marks(kart, sliding);
    const hit = events.includes("wall") || events.includes("bump");
    const chargedDrift = events.includes("superMini");
    const charge = chargedDrift || events.includes("cell") || events.includes("land");
    const streaming = car.boostTime > 0 || car.miniTime > 0;
    const count = hit ? 30 : charge ? 25 : sliding || streaming ? Math.ceil(dt * 185) : 0;
    for (let i = 0; i < count; i++) {
      const p = pool[cursor];
      cursor = (cursor + 1) % MAX_SPARKS;
      const side = hit ? Math.sign(car.offset) : random() < 0.5 ? -1 : 1;
      p.position.set(side * (sliding || hit ? 1.07 : 0.39), sliding || hit ? 0.11 : 0.48, hit ? 0 : 1.37);
      kart.rig.localToWorld(p.position);
      p.velocity.set(side * (random() * 4 + 0.28), random() * (charge || hit ? 11 : 3.35), random() * 9 + 2);
      p.velocity.applyQuaternion(kart.root.quaternion);
      p.life = 0.13 + random() * 0.29;
      const intense = chargedDrift || sliding && car.driftCharge >= SUPER_CHARGE;
      p.color.set(intense ? "#ff38c6" : hit || charge || sliding && car.driftCharge < MINI_CHARGE ? "#ff902e" : "#36cfff");
    }
    let visible = 0;
    for (const p of pool) {
      if (p.life <= 0) continue;
      p.life -= dt;
      p.velocity.y -= dt * 12;
      particle.position.copy(p.position.addScaledVector(p.velocity, dt));
      particle.lookAt(target.copy(p.position).add(p.velocity));
      const w = Math.max(0, p.life) * 0.24;
      particle.scale.set(w, w, w * 7.5);
      particle.updateMatrix();
      sparks.setMatrixAt(visible, particle.matrix);
      sparks.setColorAt(visible, p.color);
      visible++;
    }
    sparks.count = visible;
    sparks.instanceMatrix.needsUpdate = true;
    if (sparks.instanceColor) sparks.instanceColor.needsUpdate = true;
  };
}
