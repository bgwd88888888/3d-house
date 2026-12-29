import { Color, InstancedMesh, MeshBasicMaterial, Object3D, OctahedronGeometry, Vector3, type Group, type PerspectiveCamera } from "three";
import type { Driver } from "../../grid";
import { NO_PET, PETS } from "../../pets";
import { clamp, lerp } from "../../track";
import type { GarageFrame } from "../garageFrame";
import { disposeTree } from "../geometry";
import { petModel } from "./model";

function stardust(id: number) {
  const motes = new InstancedMesh(new OctahedronGeometry(1), new MeshBasicMaterial(), 12);
  const point = new Object3D();
  motes.frustumCulled = false;
  for (let i = 0; i < motes.count; i++) motes.setColorAt(i, new Color(i % 3 ? PETS[id].color : "#fffbe3"));
  return {
    motes,
    fly(t: number, power: number) {
      for (let i = 0; i < motes.count; i++) {
        const k = (t * 1.34 + i / motes.count) % 1;
        const size = (0.021 + power * 0.016) * Math.sin(k * Math.PI);
        point.position.set(Math.sin(i * 14) * (0.24 + k * 0.41), Math.sin(i * 27) * 0.34, 0.31 + k * (0.9 + power * 1.48));
        point.scale.set(size, size, size * (1.5 + power * 5.4));
        point.updateMatrix();
        motes.setMatrixAt(i, point.matrix);
      }
      motes.instanceMatrix.needsUpdate = true;
    },
  };
}

// Reserve a wing span inside the view at the companion's actual depth,
// including close cameras and the brief pull towards the lens under boost.
function frameCompanion(root: Group, camera: PerspectiveCamera, view: Vector3) {
  camera.updateMatrixWorld();
  view.copy(root.position).applyMatrix4(camera.matrixWorldInverse);
  const halfWidth = Math.max(0.1, -view.z / camera.projectionMatrix.elements[0]);
  const size = Math.min(0.882, halfWidth * 0.207);
  const limit = halfWidth - 1.43 * size;
  const x = clamp(view.x, -limit, limit);
  view.y += Math.min(0.52, Math.abs(view.x - x) * 0.47);
  view.x = x;
  root.position.copy(view).applyMatrix4(camera.matrixWorld);
  root.scale.setScalar(size);
}

// Keep other drivers' pets in world space. Ease them out near the lens
// during overtakes, and before they become sub-pixel details in the distance.
function frameRival(root: Group, camera: PerspectiveCamera, axis: Vector3, range: number) {
  axis.set(0, 0, -1).applyQuaternion(camera.quaternion);
  const depth = axis.dot(root.position) - axis.dot(camera.position);
  const scale = Math.min(1, (depth - 2.6) / 3, (range - depth) / 6);
  root.visible = scale > 0;
  if (root.visible) root.scale.setScalar(0.71 * scale);
}

export class PetFlight {
  private id: number = NO_PET;
  private model?: ReturnType<typeof petModel>;
  private dust?: ReturnType<typeof stardust>;
  private target = new Vector3();
  private side = -2.176;
  private bank = 0;
  private power = 0;
  private clock = 0;
  inspecting = false;

  constructor(private readonly rival = false) {}

  select(id: number, inspect: boolean) {
    this.inspecting = inspect;
    if (id === this.id) return;
    this.dispose();
    if (!PETS[id]) return;
    this.id = id;
    this.model = petModel(PETS[id].id, this.rival);
    if (this.rival) return;
    this.dust = stardust(id);
    this.model.root.add(this.dust.motes);
  }

  attach(actors: Group, racing: boolean) {
    const root = this.model?.root;
    if (!root) return;
    root.traverse(node => node.layers.set(racing ? 0 : 1));
    actors.add(root);
    this.side = -2.176;
    this.bank = this.power = 0;
  }

  detach() {
    this.model?.root.removeFromParent();
  }

  dispose() {
    this.detach();
    if (this.model) disposeTree(this.model.root);
    this.model = this.dust = undefined;
    this.id = NO_PET;
  }

  display(car: Group, camera: PerspectiveCamera, frame: GarageFrame | undefined, orbit: number, dt: number, detail: boolean, reduced: boolean) {
    if (!this.model || !this.dust) return;
    const { root, animate } = this.model;
    root.visible = !detail;
    if (detail) return;
    this.clock += dt * (reduced ? 0.55 : 1);
    const t = this.clock;
    const forward = camera.getWorldDirection(this.target);
    const facing = Math.atan2(forward.x, -forward.z) - Math.PI;
    const hover = Math.sin(t * 2.46) * (reduced ? 0.025 : 0.073);
    if (this.inspecting) {
      const distance = camera.position.distanceTo(car.position);
      const scale = camera.view?.enabled ? camera.view.height : 1;
      const fit = frame ? Math.min(frame.height, frame.width * camera.aspect) * scale : Math.min(0.41, 0.37 * camera.aspect);
      const viewHeight = 2 * distance * Math.tan(camera.fov * Math.PI / 360);
      const size = Math.min(2.56, fit * viewHeight * 0.588);
      root.position.copy(car.position);
      root.position.y += 0.94 + hover - size * 0.105;
      root.scale.setScalar(size);
      root.rotation.set(0.06, -facing + orbit + 0.226 * Math.sin(t * 1.27), 0.034 * Math.sin(t * 2.2), "YXZ");
    } else {
      const compact = camera.aspect < 1.02 && frame && frame.height < 0.206;
      root.scale.setScalar(compact ? 0.65 : 0.796);
      const left = compact ? -1.275 : camera.aspect < 1.02 ? -1.086 : -1.608;
      root.position.set(left, 0, 0.18).applyQuaternion(camera.quaternion).add(car.position);
      root.position.y += 1.814 + hover;
      root.rotation.set(0.085, -facing - 0.27 + Math.sin(t * 1.71) * 0.144, -0.071 * Math.sin(t * 2.3), "YXZ");
    }
    this.dust.motes.visible = false;
    animate(t, 0);
  }

  follow(anchor: Group, car: Driver, dt: number, width: number, above: number, camera: PerspectiveCamera, reduced: boolean, hidden: boolean, range = 32) {
    if (!this.model) return;
    const { root, animate } = this.model;
    root.visible = !hidden;
    if (hidden) return;
    const ease = 1 - Math.exp(-dt * 6.7);
    const speed = clamp(car.speed / 61, 0, 1);
    this.bank = lerp(this.bank, car.slide * 0.56 + car.wheel * 0.44, ease);
    this.power = lerp(this.power, car.boostTime ? 1 : car.miniTime ? 0.65 : 0, ease);
    this.clock += dt * (reduced ? 0.68 : 1 + this.power * 0.5);
    const t = this.clock + (this.rival ? car.id * 1.93 : 0);
    const height = Math.max(0, above);
    // Filter in the road frame. A world-space lag would cut straight through
    // the divider at a fork or whip the companion around during a barrel roll.
    const turn = (reduced ? 0 : this.bank * 0.31 + Math.sin(t * 1.63) * 0.102);
    const left = -width - car.offset + 0.736;
    this.side = Math.max(left, lerp(this.side, -2.176 - turn, ease));
    const rise = Math.max(0, 1.66 + this.side) * 0.556;
    const y = height * 0.957 + 1.813 + rise + Math.sin(t * 2.6) * (reduced ? 0.025 : 0.119);
    root.position.set(this.side, y, 0.224 + speed * 0.424 + this.power * 0.485).applyQuaternion(anchor.quaternion).add(anchor.position);
    root.rotation.set(-0.041 - speed * 0.154 + clamp(car.vertical * 0.019, -0.31, 0.29) + anchor.rotation.x,
      anchor.rotation.y + 0.291 - this.bank * 0.54 + Math.sin(t * 1.27) * 0.161,
      anchor.rotation.z - this.bank * 0.433 + Math.cos(t * 2.6) * 0.066, "YXZ");
    if (this.rival) frameRival(root, camera, this.target, range);
    else frameCompanion(root, camera, this.target);
    if (!root.visible) return;
    animate(t, this.power);
    if (!this.dust) return;
    this.dust.motes.visible = !reduced && (this.power > 0.04 || height > 0.5);
    if (this.dust.motes.visible) this.dust.fly(t, this.power);
  }
}
