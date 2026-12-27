import {
  AdditiveBlending, CircleGeometry, Color, DynamicDrawUsage, Float32BufferAttribute,
  InstancedMesh, MeshBasicMaterial, MeshStandardMaterial, type BufferGeometry,
  type Material, type Matrix4, type Scene,
} from "three";
import { head } from "./head";
import { flash, rifle } from "./rifle";
import { weave } from "./sculpt";
import { boot, shin, sleeve, thigh, torso } from "./uniform";

function contact() {
  const disk = new CircleGeometry(1, 16).rotateX(-Math.PI / 2);
  const colors = new Float32Array(disk.attributes.position.count * 4);
  colors[3] = 0.68;
  disk.setAttribute("color", new Float32BufferAttribute(colors, 4));
  return disk;
}

function batch(scene: Scene, geometry: BufferGeometry, material: Material, capacity: number, cast: boolean) {
  const mesh = new InstancedMesh(geometry, material, capacity);
  mesh.castShadow = cast;
  mesh.receiveShadow = cast;
  // Bounds of a moving squad are not static. Instances are culled by the simulation.
  mesh.frustumCulled = false;
  mesh.instanceMatrix.setUsage(DynamicDrawUsage);
  mesh.setColorAt(0, new Color());
  mesh.instanceColor!.setUsage(DynamicDrawUsage);
  mesh.count = 0;
  scene.add(mesh);
  return mesh;
}

export function createBatches(scene: Scene) {
  const material = new MeshStandardMaterial({ vertexColors: true, map: weave(), roughness: 0.84 });
  const flare = new MeshBasicMaterial({
    vertexColors: true, toneMapped: false, blending: AdditiveBlending, depthWrite: false, transparent: true,
  });
  const shadow = new MeshBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false });
  const meshes: InstancedMesh[] = [];
  const add = (geometry: BufferGeometry, mat: Material = material) => {
    let mesh = batch(scene, geometry, mat, 64, mat === material);
    const index = meshes.push(mesh) - 1;
    return (transform: Matrix4, tint: Color) => {
      if (mesh.count === mesh.instanceMatrix.count) {
        const old = mesh;
        mesh = meshes[index] = batch(scene, geometry, mat, old.count * 2, old.castShadow);
        mesh.count = old.count;
        mesh.instanceMatrix.array.set(old.instanceMatrix.array);
        mesh.instanceColor!.array.set(old.instanceColor!.array);
        scene.remove(old);
        old.dispose();
      }
      mesh.setMatrixAt(mesh.count, transform);
      mesh.setColorAt(mesh.count++, tint);
    };
  };
  const uniform = (ally: boolean) => ({
    head: add(head(ally)), torso: add(torso(ally)),
    arm: add(sleeve(ally, true)), forearm: add(sleeve(ally, false)),
    thigh: add(thigh(ally)), shin: add(shin(ally)),
  });
  return {
    friends: uniform(true), attackers: uniform(false),
    boot: add(boot()), rifle: add(rifle()), flash: add(flash(), flare), shadow: add(contact(), shadow),
    clear() {
      for (const mesh of meshes) mesh.count = 0;
    },
    upload() {
      for (const mesh of meshes) {
        mesh.visible = mesh.count > 0;
        if (!mesh.visible) continue;
        mesh.instanceMatrix.needsUpdate = true;
        mesh.instanceColor!.needsUpdate = true;
      }
    },
  };
}
