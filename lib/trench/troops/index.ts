import { Color, Euler, MathUtils, Matrix4, Quaternion, Vector3, type Scene } from "three";
import { createBatches } from "./batches";
import { muzzle } from "./rifle";

export type SoldierPose = {
  id: number;
  ally: boolean;
  x: number;
  y: number;
  z: number;
  yaw: number;
  run: number;
  phase: number;
  fire: number;
  fall: number;
  crouch: number;
};

const sides = [-1, 1];
const up = new Vector3(0, 1, 0);
const white = new Color();
const mix = MathUtils.lerp;

function jointSolver() {
  const axis = new Vector3(), pole = new Vector3(), joint = new Vector3();
  // Intersect two equal-radius spheres. A separate pole chooses which way the limb bends.
  return (base: Vector3, end: Vector3, length: number, x: number, y: number, z: number) => {
    axis.subVectors(end, base);
    const reach = Math.sqrt(Math.max(0, length * length - axis.lengthSq() * 0.25));
    axis.normalize();
    pole.set(x, y, z);
    pole.addScaledVector(axis, -axis.dot(pole)).normalize();
    return joint.lerpVectors(base, end, 0.5).addScaledVector(pole, reach);
  };
}

export function createTroops(scene: Scene) {
  const batches = createBatches(scene);
  const root = new Matrix4(), spine = new Matrix4(), gun = new Matrix4(), matrix = new Matrix4();
  const euler = new Euler(), q = new Quaternion(), tint = new Color(), scale = new Vector3();
  const start = new Vector3(), end = new Vector3(), dir = new Vector3(), pivot = new Vector3();
  const solve = jointSolver();
  function segment(top: Vector3, bottom: Vector3, length: number) {
    dir.subVectors(top, bottom);
    scale.set(1, dir.length() / length, 1);
    q.setFromUnitVectors(up, dir.normalize());
    return matrix.compose(bottom, q, scale).premultiply(root);
  }

  function place(pose: SoldierPose, time: number) {
    const { id, ally, phase } = pose;
    const fall = Math.min(1, pose.fall);
    const parts = ally ? batches.friends : batches.attackers;
    const down = fall * fall * (3 - 2 * fall);
    const fire = pose.fire * (1 - down);
    const run = pose.run * (1 - down), crouch = pose.crouch * (1 - down);
    const side = id % 2 ? 1 : -1;
    const sway = Math.sin(phase) * run;
    const breath = Math.sin(time * 2.9 + id * 9.3);
    const bob = (Math.cos(2 * phase) * 0.026 - 0.061) * run + 0.005 * breath;
    const height = mix(0.895 + bob - crouch * 0.44, 0.151, down);
    const turn = -0.23 + sway * 0.24 + side * down * 0.3;
    const lean = mix(0.05 + run * 0.24 + crouch * 0.123 - fire * 0.045, -1.44, down);
    const roll = -0.037 * sway + side * Math.sin(fall * Math.PI) * 0.62;
    const build = 1 + Math.sin(id * 13.78) * 0.049;
    tint.setScalar(0.97 + Math.sin(id * 5.78) * 0.16);
    root.makeRotationY(pose.yaw).scale(scale.set(build, 1, 1)).setPosition(pose.x, pose.y, pose.z);
    matrix.makeScale(0.48, 1, 0.34 + 0.67 * down).setPosition(0, 0.023, 0).premultiply(root);
    batches.shadow(matrix, white);
    spine.makeRotationFromEuler(euler.set(lean, turn, roll, "ZXY"))
      .setPosition(0.019 * sway, height, -0.113 * crouch);
    parts.torso(matrix.multiplyMatrices(root, spine), tint);
    pivot.set(-0.038 * (1 - run), 0.711, 0.063).applyMatrix4(spine);
    const look = mix(0.052 * Math.sin(id * 18 + time * 2) * (1 - fire), 0.8 * side, down);
    matrix.makeRotationFromEuler(euler.set(lean * 0.77 + fire * 0.06, look, 0.071 + 0.1 * sway, "ZXY"))
      .setPosition(pivot).premultiply(root);
    parts.head(matrix, tint);

    pivot.set(-0.133, 0.609 - run * 0.139, 0.078 - 0.052 * fire).applyMatrix4(spine);
    gun.makeRotationFromEuler(euler.set(
      mix(0.001 + 0.011 * breath + 0.385 * run - fire * 0.061, 0.187, down),
      0.087 + run * 0.818 + sway * 0.14 + 1.347 * down,
      0.052 + 0.129 * sway - down * 1.341, "YXZ",
    )).setPosition(pivot);
    batches.rifle(matrix.multiplyMatrices(root, gun), tint);
    if (fire > 0.49 && !fall) {
      const size = 0.6 + fire * 0.53;
      matrix.makeScale(size, size, size).setPosition(0, 0.045, muzzle).premultiply(gun).premultiply(root);
      batches.flash(matrix, white);
    }

    for (const s of sides) {
      start.set(s * 0.199, 0.478, 0).applyMatrix4(spine);
      if (s < 0) end.set(-0.046, -0.098, 0.257);
      else end.set(0.047, -0.041, 0.509);
      end.applyMatrix4(gun);
      const elbow = solve(start, end, 0.285, s * 0.62, -1, -0.31);
      parts.arm(segment(start, elbow, 0.3), tint);
      parts.forearm(segment(elbow, end, 0.27), tint);

      start.set(0.1 * s + 0.019 * sway, height, -0.113 * crouch);
      const swing = Math.max(0, s * Math.cos(phase)) * run;
      const footZ = mix(s * (0.123 * (1 - run) + sway * 0.322 + crouch * 0.043) - crouch * 0.115, 0.768, down);
      end.set(s * (0.142 + crouch * 0.084 + down * 0.081), 0.099 + swing * 0.226, footZ);
      const knee = solve(start, end, 0.411, s * (0.184 + crouch * 0.32), 0.1, 1);
      parts.thigh(segment(start, knee, 0.42), tint);
      parts.shin(segment(knee, end, 0.408), tint);
      matrix.makeRotationFromEuler(euler.set(0.646 * swing - 0.73 * down, s * (0.132 + 0.52 * down), 0))
        .setPosition(end).premultiply(root);
      batches.boot(matrix, tint);
    }
  }

  return {
    update(poses: SoldierPose[], time: number) {
      batches.clear();
      for (const pose of poses) place(pose, time);
      batches.upload();
    },
  };
}
