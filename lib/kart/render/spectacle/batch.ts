import {
  Color, DoubleSide, DynamicDrawUsage, InstancedMesh, Mesh, MeshBasicMaterial, MeshLambertMaterial, Object3D,
  type Group, type Material,
} from "three";
import { Parts } from "../geometry";
import { ease } from "./timing";

type Frame = { phase: number; time: number; encore: boolean; detail: number };
type Build = (parts: Parts, light: Material) => void;
export type Motion = (pose: Object3D, frame: Frame, index: number) => void;
type Options = { tint?: (index: number) => string; sparse?: boolean; material?: Material };

export function choreography(root: Group) {
  const body = new MeshLambertMaterial({ vertexColors: true, side: DoubleSide });
  const glow = new MeshBasicMaterial({ vertexColors: true, side: DoubleSide });
  const pose = new Object3D();
  const frame: Frame = { phase: 0, time: 0, encore: false, detail: 1 };
  const updates: ((scale: number) => void)[] = [];

  // Each moving model shares one draw per finish. Extra performers join on
  // the last lap. Only unstructured particles thin out on lower settings.
  function batch(count: number, extra: number, build: Build, move: Motion, options: Options = {}) {
    const parts = new Parts(options.material ?? body, true);
    build(parts, glow);
    const meshes: InstancedMesh[] = [];
    for (const part of parts.group().children) {
      if (!(part instanceof Mesh)) continue;
      const mesh = new InstancedMesh(part.geometry, part.material, count + extra);
      mesh.instanceMatrix.setUsage(DynamicDrawUsage);
      mesh.frustumCulled = false;
      mesh.matrixAutoUpdate = false;
      if (options.tint) for (let i = 0; i < count + extra; i++) mesh.setColorAt(i, new Color(options.tint(i)));
      meshes.push(mesh);
      root.add(mesh);
    }
    updates.push(scale => {
      const total = count + (frame.encore ? extra : 0);
      const n = options.sparse ? Math.ceil(total * Math.min(1, frame.detail)) : total;
      for (let i = 0; i < n; i++) {
        pose.position.set(0, 0, 0);
        pose.rotation.set(0, 0, 0, "YXZ");
        pose.scale.setScalar(1);
        move(pose, frame, i);
        pose.scale.multiplyScalar(scale);
        pose.updateMatrix();
        for (const mesh of meshes) mesh.setMatrixAt(i, pose.matrix);
      }
      for (const mesh of meshes) {
        mesh.count = n;
        mesh.instanceMatrix.needsUpdate = true;
      }
    });
  }

  function update(ahead: number, time: number, encore: boolean, detail: number) {
    root.visible = ahead < 200 && ahead > -96;
    if (!root.visible) return;
    frame.phase = (180 - ahead) / 200;
    frame.time = time;
    frame.encore = encore;
    frame.detail = detail;
    const scale = ease((200 - ahead) / 48) * ease((ahead + 96) / 28);
    for (const step of updates) step(scale);
  }
  return { batch, update };
}

export type Batch = ReturnType<typeof choreography>["batch"];
