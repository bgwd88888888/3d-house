import { Color, DynamicDrawUsage, InstancedMesh, MeshBasicMaterial, Object3D, OctahedronGeometry, type Group } from "three";
import { randomSource } from "./geometry";

const limit = 28;
const prize = [new Color("#26ffe1"), new Color("#e1fffe")];
const warning = [new Color("#ff3d43"), new Color("#ffd358")];

// The last impact owns the whole batch. Obstacles are spaced much further
// apart than a kart travels during the 360 ms burst.
export function propShards(root: Group, rig: Group) {
  const shards = new InstancedMesh(new OctahedronGeometry(), new MeshBasicMaterial(), limit);
  shards.frustumCulled = shards.matrixAutoUpdate = shards.visible = false;
  shards.instanceMatrix.setUsage(DynamicDrawUsage);
  shards.setColorAt(0, prize[0]);
  root.add(shards);
  const random = randomSource(887);
  const chips = Array.from({ length: limit }, (_, i) => ({
    lateral: (i%2 ? 1 : -1) * (4 + 10 * random()), lift: 3.5 + random() * 7.5,
    carry: .49 + random() * .44, spin: 9 + random() * 15, age: .21 + random() * .15,
  }));
  const pose = new Object3D();
  let elapsed = 0, speed = 0;

  return (dt: number, velocity: number, detail: number, hit?: "smash" | "hazard") => {
    if (hit) {
      speed = velocity;
      elapsed = 0;
      // Freeze the impact frame once. Shards inherit forward momentum and
      // the bank at the point of contact, not the steering of the next bend.
      rig.updateWorldMatrix(true, false);
      shards.matrix.copy(rig.matrixWorld);
      shards.matrixWorldNeedsUpdate = true;
      shards.visible = true;
      shards.count = Math.round(limit * Math.min(1, detail));
      const colors = hit === "hazard" ? warning : prize;
      for (let i = 0; i < shards.count; i++) shards.setColorAt(i, colors[i%3 ? 0 : 1]);
      shards.instanceColor!.needsUpdate = true;
    }
    if (!shards.visible) return;
    elapsed += dt;
    if (elapsed >= .36) {
      shards.visible = false;
      return;
    }
    for (let i = 0; i < shards.count; i++) {
      const { lateral, lift, spin, carry, age } = chips[i];
      const w = Math.max(.001, 1 - (elapsed / age) ** 2);
      pose.position.set(lateral * (.055 + elapsed), .77 + (lift - 18 * elapsed) * elapsed, -1.5 - speed * carry * elapsed);
      pose.rotation.set(spin * elapsed, i * 1.73, lateral * elapsed);
      pose.scale.set(.11 * w, .21 * w, .07 * w);
      pose.updateMatrix();
      shards.setMatrixAt(i, pose.matrix);
    }
    shards.instanceMatrix.needsUpdate = true;
  };
}
