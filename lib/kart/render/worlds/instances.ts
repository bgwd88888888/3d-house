import {
  DynamicDrawUsage, InstancedMesh, Matrix4, Mesh, Object3D, Sphere, Vector3, type Material,
} from "three";
import { type Track, type TrackPoint } from "../../track";
import { Parts } from "../geometry";
import { type Scenery } from "../scenery";

type Builder = (parts: Parts, neon: Material) => void;
type Motion = (pose: Object3D, time: number, seed: number) => void;

export function beside(p: TrackPoint, offset: number, height = 0) {
  return new Vector3(p.x + Math.cos(p.heading) * offset, p.y + height, p.z + Math.sin(p.heading) * offset);
}

// Do not place an arch across an exit flare or halfway through a landing.
export function crossingClear(track: Track, d: number) {
  for (const cut of track.cuts) {
    if (Math.abs(d-cut.start)<66 || Math.abs(d-cut.end)<66) return false;
  }
  const p = track.at(d);
  return !track.nearBranch(p.x, p.z, 23) && !track.onBridge(d) && !track.nearFlight(d,23);
}

export function placement(pos: Vector3, yaw = 0, size = 1) {
  return new Matrix4().makeRotationY(yaw).scale(new Vector3(size, size, size)).setPosition(pos);
}

// One source mesh per finish, shared across an entire landscape. Compact the
// visible matrices before drawing instead of submitting a forest per frame.
export function instances(world: Scenery, build: Builder, range: number, motion?: Motion, shadow = false,
  material: Material = world.lit, minDistance?: number) {
  const parts = new Parts(material, true);
  build(parts, world.neon);
  const model = parts.group();
  const bounds = new Sphere();
  let horizontal = 0;
  for (const part of model.children) if (part instanceof Mesh) {
    part.geometry.computeBoundingSphere();
    const p = part.geometry.getAttribute("position");
    for (let i=0;i<p.count;i++) horizontal = Math.max(horizontal,p.getX(i)**2+p.getZ(i)**2);
    bounds.union(part.geometry.boundingSphere!);
  }
  const bases: { pose: Matrix4; bounds: Sphere }[] = [];
  const meshes: InstancedMesh[] = [];
  const delta = new Object3D(), matrix = new Matrix4();
  const spin = motion && !matchMedia("(prefers-reduced-motion: reduce)").matches;
  world.batches.push((camera, time) => {
    if (!bases.length) return;
    if (!meshes.length) for (const part of model.children) if (part instanceof Mesh) {
      const mesh = new InstancedMesh(part.geometry, part.material, bases.length);
      mesh.instanceMatrix.setUsage(DynamicDrawUsage);
      mesh.frustumCulled = false;
      mesh.castShadow = shadow && part.castShadow;
      mesh.receiveShadow = shadow;
      meshes.push(mesh);
      world.root.add(mesh);
    }
    const far = Math.min(range, camera.far);
    let count = 0;
    for (let i = 0; i < bases.length; i++) {
      const { bounds: sphere, pose } = bases[i];
      if (camera.position.distanceToSquared(sphere.center) > (far + sphere.radius) ** 2 ||
        !world.view.intersectsSphere(sphere)) continue;
      // Paired levels of detail share their origin but have different bounds.
      // Use the same exclusive upper distance to avoid gaps or double draws.
      if (minDistance !== undefined) {
        const e = pose.elements, eye = camera.position;
        const d2 = (e[12] - eye.x) ** 2 + (e[13] - eye.y) ** 2 + (e[14] - eye.z) ** 2;
        if (d2 < minDistance ** 2 || d2 >= range ** 2) continue;
      }
      if (spin) {
        motion(delta, time, i);
        delta.updateMatrix();
        matrix.multiplyMatrices(pose, delta.matrix);
      }
      for (const mesh of meshes) mesh.setMatrixAt(count, spin ? matrix : pose);
      count++;
    }
    for (const mesh of meshes) {
      mesh.count = count;
      mesh.visible = count > 0;
      if (!count) continue;
      mesh.instanceMatrix.clearUpdateRanges();
      mesh.instanceMatrix.addUpdateRange(0, count * 16);
      mesh.instanceMatrix.needsUpdate = true;
    }
  });
  const place = (pose: Matrix4, travel = 0) => {
    const volume = bounds.clone().applyMatrix4(pose);
    volume.radius += travel;
    bases.push({ pose, bounds: volume });
  };
  // Ground props are authored around an upright local origin. Include the
  // outermost leaf, roof eave or cliff, including placement scale and sway.
  const radius = Math.sqrt(horizontal);
  place.outside = (pose: Matrix4, travel = 0) => {
    const { elements: e } = pose;
    if (!world.clear(e[12], e[14], radius * pose.getMaxScaleOnAxis() + travel)) return false;
    place(pose,travel);
    return true;
  };
  return place;
}
