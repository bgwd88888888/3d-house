import {
  CylinderGeometry, DynamicDrawUsage, InstancedMesh, MeshStandardMaterial,
  Object3D, RingGeometry, type Material,
} from "three";
import type { Edition, ExhaustPort } from "../../series";
import { machinedNozzle } from "../nozzle";
import { loft } from "../sculpt";
import { graphite, black, type Kit } from "./construction";

function nozzle({ body, m, spec }: Kit, [x, y, z, r]: ExhaustPort) {
  if (!body.lowDetail) return machinedNozzle(body, m, [x,y,z], r, z - 1.48, spec);
  const segments = 10;
  // The annular lips and dark bore are open at the exit. No caps across the flame.
  const sleeve = (far: number, near: number, depth: number, r0: number, color: string, mat: Material = m.metal) => {
    const shape = new CylinderGeometry(near, far, depth, segments, 1, true);
    body.add(shape, color, [x, y, z - r0 - depth * 0.5], [r, 1, r], [Math.PI * 0.5, 0, 0], mat);
  };
  const ring = (a: number, b: number, dz: number, color: string, mat: Material = m.metal) =>
    body.add(new RingGeometry(a * r, b * r, segments), color, [x, y, z - dz], undefined, undefined, mat);
  sleeve(1.07, 1, z - 1.48, 0, "#62697e");
  sleeve(0.63, 0.8, 0.119, 0, graphite, m.rubber);
  ring(0.79, 1, 0, spec.alloy);
  ring(0.88,0.953,-0.002,spec.dark);
  ring(0.02, 0.75, 0.112, black, m.rubber);
  ring(0.56, 0.68, 0.084, spec.light, m.bright);
  ring(0, 0.25, 0.087, spec.core, m.bright);
}

export function turbines(kit: Kit) {
  for (const port of kit.spec.ports) nozzle(kit, port);
}

// All impellers share a single draw call. Opposing banks counter-rotate.
export function impellers({ ports, plume }: Edition) {
  const count = 10;
  const blade = loft([
    [[-0.54,0.3,-0.32],[-0.54,-0.3,0.36],[-0.54,-0.45,0.23],[-0.54,0.17,-0.44]],
    [[0,1.13,-0.18],[0,-0.47,0.69],[0,-0.54,0.54],[0,1.04,-0.31]],
    [[0.55,0.3,0.05],[0.55,-0.86,0.55],[0.55,-0.95,0.42],[0.55,0.21,-0.081]],
  ]);
  const finish = new MeshStandardMaterial({
    color: "#abb5d9", emissive: plume, emissiveIntensity: 0.15, roughness: 0.32, metalness: 0.73,
  });
  const mesh = new InstancedMesh(blade, finish, count * ports.length);
  mesh.instanceMatrix.setUsage(DynamicDrawUsage);
  const vane = new Object3D();
  let phase = 0, last = 0;
  function spin(time: number, power: number) {
    phase += Math.min(0.1, time - last) * (1.65 + power * 13);
    last = time;
    finish.emissiveIntensity = 0.15 + power * 1.42;
    for (const [i, [x, y, z, r]] of ports.entries()) {
      const side = x < 0 ? -1 : 1;
      vane.scale.set(r * 0.36, r * 0.103, 0.033);
      for (let k = 0; k < count; k++) {
        const angle = side * (phase + k * 2 * Math.PI / count);
        vane.position.set(x + r * 0.395 * Math.cos(angle), y + r * 0.395 * Math.sin(angle), z - 0.081);
        vane.rotation.z = angle + 0.54 * side;
        vane.updateMatrix();
        mesh.setMatrixAt(i * count + k, vane.matrix);
      }
    }
    mesh.instanceMatrix.needsUpdate = true;
  }
  return { mesh, spin };
}
