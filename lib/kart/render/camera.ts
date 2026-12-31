import { PerspectiveCamera, Vector2, Vector3, type Object3D } from "three";
import type { Driver } from "../grid";
import { angle, clamp, lerp, roadPosition, type Track } from "../track";
import { boostMotion, coast } from "./boostMotion";
import { corridorWeight } from "./cameraRoad";
import { GarageOutline, studioLens, type GarageFrame } from "./garageFrame";

const names = { chase: "追车视角", close: "近景视角", wide: "远景视角", low: "低机位", nose: "车头视角" };
export type CameraMode = keyof typeof names;
const modes = Object.keys(names) as CameraMode[];

const views = {
  chase: [7.34, 4.48, 60],
  close: [5.85, 3.16, 65],
  wide: [9.56, 6.42, 57],
  low: [6.33, 2.19, 64],
  nose: [0, 1.19, 74],
};

export class RaceCamera {
  readonly lens = new PerspectiveCamera(55, 1, 0.09, 620);
  private speed = 0;
  private motion = coast;
  readonly reducedMotion = typeof matchMedia === "function" && matchMedia("(prefers-reduced-motion: reduce)").matches;
  readonly focus = new Vector2(0.5, 0.55);
  private tilt = 0;
  private steer = 0;
  private swing = 0;
  private rise = 0;
  private airtime = 0;
  private recovery = 0;
  private impact = 0;
  private compact = false;
  private narrow = false;
  private outline?: GarageOutline;
  private readonly target = new Vector3();
  mode: CameraMode = "chase";

  cycle() {
    this.mode = modes[(modes.indexOf(this.mode) + 1) % modes.length];
    return names[this.mode];
  }

  private landing(car: Driver, dt: number) {
    if (this.reducedMotion) return 0;
    if (car.height > 0) this.airtime += dt;
    else if (this.airtime) {
      this.impact = clamp(this.airtime - 0.13, 0, 0.85);
      this.airtime = this.recovery = 0;
    }
    this.recovery += dt;
    return this.impact * Math.sin(this.recovery * 20) * Math.exp(-this.recovery * 8.4);
  }

  resize(width: number, height: number) {
    this.compact = width < 680;
    this.narrow = width < 930;
    this.lens.aspect = width / height;
    this.lens.updateProjectionMatrix();
  }

  garage(root: Object3D, orbit: number, time: number, preview = 0, frame?: GarageFrame) {
    const { lens } = this;
    const center = root.position;
    const heading = -root.rotation.y;
    const portrait = lens.aspect < 1.02;
    const offset = portrait ? 0 : this.compact ? 0.226 : this.narrow ? 0.211 : Math.max(0.177, 0.211 / lens.aspect);
    const width = portrait ? 9.67 : this.narrow ? 16.2 : 15.18;
    const depth = portrait ? 11.4 : 8.5;
    const fit = frame ? Math.max(8.95 / (frame.width * lens.aspect), 4.4 / frame.height) : 0;
    const distance = Math.max(depth, width / lens.aspect, fit) + preview * (portrait && !this.compact ? 2.65 : 1.86);
    const { radius, fov } = studioLens(distance, 35);
    const azimuth = heading + lerp(-0.83 + 0.137 * Math.sin(time * 0.36), -Math.PI, preview) + orbit;
    lens.position.copy(center).add(new Vector3(Math.sin(azimuth) * radius, 0.96 + radius * 0.205, -Math.cos(azimuth) * radius));
    this.target.copy(center).y += 0.94;
    lens.lookAt(this.target);
    lens.fov = fov;
    let vertical = portrait ? (this.compact ? 0.169 : 0.183) : 0.061 + preview * 0.051;
    let horizontal = offset;
    let scale = 1;
    if (frame) {
      if (this.outline?.root !== root) this.outline = new GarageOutline(root);
      const shot = this.outline.fit(lens, frame);
      scale = lerp(shot.scale, 1, preview);
      horizontal = 0.5 - frame.x * scale + shot.x * (1 - preview);
      vertical = 0.5 - lerp(frame.y, 0.5 - vertical, preview) * scale - shot.y * (1 - preview);
    }
    // Leave space at the side for the plumes as the user orbits the car.
    horizontal += preview * Math.sin(orbit) * (portrait ? 0.103 : 0.057);
    lens.setViewOffset(lens.aspect, 1, horizontal * lens.aspect, vertical, lens.aspect * scale, scale);
    return azimuth - heading;
  }

  follow(track: Track, car: Driver, time: number, dt: number, rear: boolean, finish = 0) {
    const camera = this.lens;
    if (camera.view?.enabled) camera.clearViewOffset();
    const p = track.at(car.distance, car.shortcut);
    const [length, height, baseFov] = views[this.mode === "nose" && rear ? "chase" : this.mode];
    const settle = this.landing(car, dt);
    const elevation = car.height || track.takeoff(car)?.height || 0;
    const slide = car.slide;
    const drifting = this.reducedMotion || rear ? 0 : slide * clamp(car.speed / 32, 0, 1);
    this.swing = lerp(this.swing, drifting, 1 - Math.exp(-dt * (car.drift ? 10 : 6.5)));
    const arc = Math.abs(this.swing);
    const reach = clamp(car.speed * (0.64 + arc * 0.12), 12, 39 + arc * 5);
    const exit = track.look(car, reach);
    // Fade the preview at splits where the two roads curve in opposite directions.
    const ahead = angle(exit.heading - p.heading) * corridorWeight(track, car.distance, car.shortcut, 0);
    const lead = rear || car.speed < 0 ? 0 : clamp(ahead, -1.45, 1.45) * (this.reducedMotion ? 0.13 : 0.27);
    const grade = (exit.y - p.y) / reach;
    const ease = 1 - Math.exp(-8 * dt);
    this.speed = lerp(this.speed, clamp(car.speed / 54, 0, 1), ease);
    this.motion = boostMotion(this.motion, car, dt, this.reducedMotion);
    const zoom = this.motion.zoom * (1 - finish);
    this.steer = lerp(this.steer, Math.sin(car.yaw) * 0.46 + slide * 0.044 + this.swing * 0.061 + lead, ease);
    this.rise = lerp(this.rise, rear ? 0 : Math.abs(lead) * 1.32 + Math.max(0, -grade) * 2.5 + arc * 0.29, ease);
    this.tilt = lerp(this.tilt, -p.bank * 0.37 + car.wheel * 0.034 + this.swing * 0.036, ease);
    const heading = p.heading + this.steer + (rear ? Math.PI : 0) + (car.offset < 0 ? -1 : 1) * finish * 0.62;
    const shake = this.reducedMotion ? 0 : Math.max(0, car.bump - 0.05) * 0.59 + zoom * 0.019;
    if (this.mode === "nose" && !rear) {
      // Decouple the lens from the stunt rotation. The road tangent survives
      // a shortcut rebase, even when the abridged route changes lateral origin.
      const bounce = Math.sin(time * 93) * shake * 0.23 - settle * 0.17;
      const nose = roadPosition(p, car.offset, height + elevation + bounce);
      camera.position.copy(nose);
      const pitch = clamp(p.grade * 0.65 + grade * 0.35 - 0.082 - elevation * 0.016, -0.51, 0.37);
      this.target.set(nose.x + Math.sin(heading), nose.y + pitch, nose.z - Math.cos(heading));
      camera.lookAt(this.target);
      camera.rotateZ(this.tilt * 0.8);
      camera.fov = baseFov + this.speed * 9 + zoom * 7 + Math.max(0, 1.18 - camera.aspect) * 21;
      camera.updateProjectionMatrix();
      this.focus.set(0.5, 0.54);
      return this.motion.blur * 0.78;
    }
    const pull = length + zoom * 0.52 + arc * 0.33 - finish * 1.12;
    const corridor = corridorWeight(track, car.distance, car.shortcut, pull);
    const center = roadPosition(p, car.offset, elevation * (this.mode === "low" ? 0.79 : 0.657));
    const jitter = Math.sin(time * 134) * shake;
    const travel = rear ? pull : -pull;
    const distance = track.advance(car.distance, travel, car.shortcut);
    const behind = track.at(distance, car.shortcut);
    // Keep the chase lens inside the corridor even on a banked outside line.
    const ceiling = 4.15 + clamp((behind.width - 1.5 - Math.abs(car.offset)) * 0.75, 0, 2.27);
    const deck = Math.min(height + this.rise, ceiling) + behind.y - p.y + (behind.bank - p.bank) * car.offset;
    const tangent = height + this.rise + p.grade * travel;
    const cameraLevel = lerp(tangent, deck, corridor) - finish * (this.mode === "low" ? 0.28 : 1.18)
      - zoom * (this.mode === "low" ? 0.09 : 0.3) - settle * 0.45;
    camera.position.set(center.x - Math.sin(heading) * pull + jitter, center.y + cameraLevel + jitter, center.z + Math.cos(heading) * pull);
    const rx = Math.cos(behind.heading);
    const rz = Math.sin(behind.heading);
    const side = (camera.position.x - behind.x) * rx + (camera.position.z - behind.z) * rz;
    const limit = track.clearance(distance, behind.width, Math.sign(side), car.shortcut) - 2.76;
    const correction = (clamp(side, -limit, limit) - side) * corridor;
    camera.position.x += rx * correction;
    camera.position.z += rz * correction;
    const fov = baseFov + 6.5 * this.speed + 8.7 * zoom + Math.max(0, (1.18 - camera.aspect) * 24) - finish * 5;
    camera.fov = fov;
    // Keep the rear bumper above the two rows of controls on portrait phones.
    const framing = this.mode === "low" ? 0.226 : this.compact && camera.aspect < 1 ? 0.28 : 0.336;
    const pitch = Math.atan2(cameraLevel - 0.95, pull) - Math.atan(Math.tan(fov * Math.PI / 360) * framing);
    const y = camera.position.y - Math.tan(pitch) * pull + (rear ? 0 : (grade - p.grade) * 2.2);
    // Open up the exit while the rear axle swings out. Keep the aim relative
    // to the kart so it cannot jump when the branch changes lateral origin.
    const pan = rear ? 0 : this.swing * Math.min(0.56, camera.aspect * 0.42) * (1 - finish);
    this.target.set(center.x + Math.cos(heading) * pan, y, center.z + Math.sin(heading) * pan);
    camera.lookAt(this.target);
    camera.rotateZ(this.tilt * (rear ? -1 : 1));
    camera.updateProjectionMatrix();
    const blur = this.motion.blur * (1 - finish);
    if (blur > 0.02) {
      camera.updateMatrixWorld();
      const depth = 29;
      const look = track.look(car, rear ? -depth : depth);
      const aim = roadPosition(look, car.offset * 0.5, 1.2).project(camera);
      const weight = corridorWeight(track, car.distance, car.shortcut, depth);
      this.focus.set(lerp(0.5, clamp(0.5 + aim.x * 0.5, 0.29, 0.71), weight),
        lerp(0.55, clamp(0.5 + aim.y * 0.5, 0.4, 0.71), weight));
    }
    return blur;
  }
}
