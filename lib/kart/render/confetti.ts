import { Color, DoubleSide, Group, InstancedMesh, MeshBasicMaterial, Object3D, PlaneGeometry, Vector3 } from "three";
import { randomSource } from "./geometry";

export function confetti(root: Group, center: Vector3) {
  const random = randomSource(795);
  const colors = ["#ffe731", "#ff3430", "#43fbff", "#8a44ff", "#ff44c0", "#fcffff"];
  const mesh = new InstancedMesh(new PlaneGeometry(), new MeshBasicMaterial({ side: DoubleSide }), 198);
  mesh.frustumCulled = false;
  root.add(mesh);
  const ribbons = Array.from({ length: mesh.count }, (_, i) => {
    mesh.setColorAt(i, new Color(colors[i % colors.length]));
    const a = random() * Math.PI * 2;
    const radius = 1.85 + random() * 3.67;
    return {
      x: center.x + Math.cos(a) * radius, z: center.z + Math.sin(a) * radius,
      y: center.y + random() * 3 + 4.7, start: random() * 4, spin: 4 + random() * 8,
    };
  });
  let elapsed = 0;
  const marker = new Object3D();
  return (dt: number) => {
    elapsed += dt;
    ribbons.forEach(({ x, z, y, start, spin }, i) => {
      const t = elapsed - start;
      // Vertical drag approaches a terminal speed, with oscillating sideways lift.
      const drop = 3.46 * (t - (1 - Math.exp(-3.2 * t)) / 3.2);
      const active = t > 0 && t < 2.8 && y - drop > center.y;
      if (active) {
        marker.position.set(x + 0.29 * Math.sin(spin * t), y - drop, z + 0.39 * Math.cos(spin * t));
        marker.rotation.set(t * spin, start + t * 3.5, t * 5 + i);
        marker.scale.set(0.043, 0.105, 1);
      } else marker.scale.setScalar(0);
      marker.updateMatrix();
      mesh.setMatrixAt(i, marker.matrix);
    });
    mesh.instanceMatrix.needsUpdate = true;
    mesh.visible = elapsed < 7;
  };
}
