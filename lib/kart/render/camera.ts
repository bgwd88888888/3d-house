import { PerspectiveCamera, Vector3 } from "three";
import type { Driver } from "../grid";
import { angle, clamp, lerp, roadPosition, type Track } from "../track";

export type CameraMode = "chase" | "close" | "wide";

const views = {
  chase: [7.34, 4.48, 60],
  close: [5.85, 3.16, 65],
  wide: [9.56, 6.42, 57],
};

export class RaceCamera {
  readonly lens = new PerspectiveCamera(55, 1, 0.09, 620);
  private speed = 0;
  private boost = 0;
  private tilt = 0;
  private steer = 0;
  private compact = false;
  private readonly target = new Vector3();
  mode: CameraMode = "chase";

  resize(width: number, height: number) {
    this.compact = width < 680;
    this.lens.aspect = width / height;
    this.lens.updateProjectionMatrix();
  }

  garage(center: Vector3, heading: number, orbit: number, time: number) {
    const { lens } = this;
    const portrait = lens.aspect < 1.02;
    const offset = portrait ? 0 : this.compact ? 0.226 : Math.max(0.155, 0.211 / lens.aspect);
    const fov = 35;
    const radius = Math.max(this.compact ? 7.6 : 6.88, (portrait ? 6.92 : 11.44) / lens.aspect);
    const azimuth = heading - 0.83 + 0.137 * Math.sin(time * 0.36) + orbit;
    lens.position.copy(center).add(new Vector3(Math.sin(azimuth) * radius, 0.96 + radius * 0.205, -Math.cos(azimuth) * radius));
    this.target.copy(center).y += 0.94;
    lens.lookAt(this.target);
    lens.fov = fov;
    lens.setViewOffset(lens.aspect * 1000, 1000, offset * lens.aspect * 1000, portrait ? 183 : 61, lens.aspect * 1000, 1000);
  }

  follow(track: Track, car: Driver, time: number, dt: number, rear: boolean, finish = 0) {
    const camera = this.lens;
    if (camera.view?.enabled) camera.clearViewOffset();
    const p = track.at(car.distance);
    const [length, height, baseFov] = views[this.mode];
    const slide = car.drift * Math.min(1, car.driftTime * 3);
    const ahead = angle(track.at(car.distance + 15).heading - p.heading);
    const power = car.boostTime ? 1 : car.miniTime ? 0.57 : 0;
    const ease = 1 - Math.exp(-8 * dt);
    this.speed = lerp(this.speed, clamp(car.speed / 54, 0, 1), ease);
    this.boost = lerp(this.boost, power, ease);
    this.steer = lerp(this.steer, car.yaw * 0.52 + slide * 0.117 + ahead * 0.15, ease);
    this.tilt = lerp(this.tilt, -p.bank * 0.37 + car.wheel * 0.034 + slide * 0.025, ease);
    const heading = p.heading + this.steer + (rear ? Math.PI : 0) + (car.offset < 0 ? -1 : 1) * finish * 0.62;
    const shake = Math.max(0, car.bump - 0.05) * 0.59 + this.boost * 0.023;
    const pull = length + this.boost * 0.48 - finish * 1.12;
    const center = roadPosition(p, car.offset, car.height * 0.63);
    const jitter = Math.sin(time * 134) * shake;
    const behind = track.at(car.distance + (rear ? pull : -pull));
    // Keep the chase lens inside the corridor even on a banked outside line.
    const ceiling = 4.15 + clamp((behind.width - 1.5 - Math.abs(car.offset)) * 0.75, 0, 2.27);
    const cameraLevel = Math.min(height, ceiling) + behind.y - p.y + (behind.bank - p.bank) * car.offset - finish * 1.18;
    camera.position.set(center.x - Math.sin(heading) * pull + jitter, center.y + cameraLevel + jitter, center.z + Math.cos(heading) * pull);
    const rx = Math.cos(behind.heading);
    const rz = Math.sin(behind.heading);
    const side = (camera.position.x - behind.x) * rx + (camera.position.z - behind.z) * rz;
    const limit = behind.width - 2.76;
    const correction = clamp(side, -limit, limit) - side;
    camera.position.x += rx * correction;
    camera.position.z += rz * correction;
    const fov = baseFov + 6.5 * this.speed + 7 * this.boost + Math.max(0, (1.18 - camera.aspect) * 24) - finish * 5;
    camera.fov = fov;
    const pitch = Math.atan2(cameraLevel - 0.95, pull) - Math.atan(Math.tan(fov * Math.PI / 360) * 0.408);
    const y = camera.position.y - Math.tan(pitch) * pull;
    this.target.set(center.x, y, center.z);
    camera.lookAt(this.target);
    camera.rotateZ(this.tilt * (rear ? -1 : 1));
    camera.updateProjectionMatrix();
  }
}
