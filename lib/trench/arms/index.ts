import { PerspectiveCamera, Scene } from "three";
import { smooth, type Weapon } from "../battle/rules";
import { muzzleFlash } from "./flash";
import { machineGun } from "./machine";
import { Parts } from "./parts";
import { rifle } from "./rifle";
import { createFinish } from "./surface";

export interface ArmState {
  weapon: Weapon;
  time: number;
  dt: number;
  aim: number;
  kick: number;
  reload: number;
  swap: number;
  moving: number;
  ammo: number;
}

export function createArms() {
  const scene = new Scene();
  const camera = new PerspectiveCamera(54, 1, 20, 2000);
  const material = createFinish();
  const models = [machineGun(material), rifle(material, false), rifle(material, true)];
  const glow = muzzleFlash();
  const shell = new Parts();
  shell.drum("brass", 0, 0, 0, 6, 48, "z", 14, 5);
  shell.drum("copper", 0, 0, 26, 6.4, 3, "z", 14);
  shell.drum("black", 0, 0, -24, 3.8, 1, "z", 14);
  const casing = shell.mesh(material);
  casing.visible = glow.visible = false;
  scene.add(casing, glow);
  for (const gun of models) {
    gun.root.visible = false;
    scene.add(gun.root);
  }
  let lastKick = 0, lastWeapon = 0, elapsed = 10, walking = 0;
  function update(state: ArmState) {
    const { weapon, time, dt, aim, kick, reload, swap, moving } = state;
    const gun = models[weapon];
    if (weapon !== lastWeapon) {
      models[lastWeapon].root.visible = false;
      elapsed = 10;
      lastKick = 0;
      lastWeapon = weapon;
    }
    const aspect = Math.min(1, camera.aspect / 1.45);
    camera.fov = 54 + (1 - aspect) * 18;
    camera.updateProjectionMatrix();
    if (kick > lastKick + .06) {
      elapsed = 0;
      glow.material.uniforms.phase.value = time * 105;
    }
    lastKick = kick;
    walking = smooth(walking, moving, dt, 12);
    const relax = 1 - aim;
    const bob = Math.sin(2.7 * time) * 1.5 + Math.sin(13 * time) * walking * 6;
    const sway = Math.cos(1.8 * time) * 1.6 + Math.sin(6.5 * time) * walking * 12;
    const cycle = Math.sin(Math.PI * reload);
    const recoil = kick * (weapon === 0 ? 1 : weapon === 1 ? 1.44 : 2);
    const { root } = gun;
    root.visible = true;
    root.position.set(
      ((weapon === 0 ? 154 : 133) + sway) * aspect * relax - 61 * cycle,
      -gun.sight - 5 + (gun.sight - (weapon === 0 ? 164 : 134) + bob) * relax - swap * 284 - cycle * 22,
      -282 - aim * 12 + recoil * 27 - cycle * 86,
    );
    root.rotation.set(
      .013 * relax + (.004 + .022 * relax) * recoil + cycle * .047 - swap * .48,
      .108 * aspect * relax + cycle * .21,
      -.057 * relax + cycle * .59 + swap * .24 + sway * relax * .0016,
      "YXZ",
    );
    gun.animate(state, elapsed);
    const blaze = Math.max(0, 1 - elapsed / .067);
    material.uniforms.blaze.value = blaze;
    glow.visible = blaze > 0;
    if (glow.visible) {
      glow.position.set(0, 0, -gun.distance - 72).applyQuaternion(root.quaternion).add(root.position);
      glow.material.uniforms.strength.value = blaze * (1.35 - .65 * aim);
    }
    const eject = elapsed - (weapon === 0 ? 0 : weapon === 1 ? .22 : .34);
    casing.visible = eject >= 0 && eject < .36;
    if (casing.visible) {
      casing.position.set(35 + eject * 1820, 5 + eject * (1140 - 5300 * eject), -154 + eject * 228)
        .applyQuaternion(root.quaternion).add(root.position);
      casing.rotation.set(eject * 14, eject * 22, eject * 8);
    }
    elapsed += dt;
  }
  return { scene, camera, update };
}
