import { Group, Mesh, Scene, Vector3, WebGLRenderer } from "three";
import { FINISH_SECONDS } from "../grid";
import { colorsFor } from "../paint";
import { sampleGhost, type Race, type Trace } from "../race";
import { clamp, RAMP_GRADE, type Track } from "../track";
import { azureBay } from "./bay";
import { RaceCamera } from "./camera";
import { confetti } from "./confetti";
import { effects } from "./effects";
import { disposeTree } from "./geometry";
import { itemEffects } from "./itemEffects";
import { emberPass } from "./mesa";
import { neonHeights } from "./metro";
import { buildRoad } from "./road";
import { scenery } from "./scenery";
import { showroomPass } from "./showroom";
import { lighting } from "./sky";
import { trackside } from "./trackside";
import { buildKart, placeKart, type Vehicle } from "./vehicle";

const theme = { bay: azureBay, mesa: emberPass, metro: neonHeights };
const showcase = { bay: 283, mesa: 137, metro: 605 };

function environment(track: Track, renderer: WebGLRenderer) {
  const scene = new Scene();
  const light = lighting(scene, renderer, track.circuit.id);
  const road = buildRoad(track);
  const world = scenery(track);
  const lamps = trackside(world);
  theme[track.circuit.id](world);
  const actors = new Group();
  scene.add(road.root, world.root, actors);
  return { scene, actors, lamps, light, track, cells: road.cells, animations: world.animations };
}

export class Stage {
  private renderer: WebGLRenderer;
  private showroom = showroomPass();
  private current?: ReturnType<typeof environment>;
  private cars: Vehicle[] = [];
  private trail?: ReturnType<typeof effects>;
  private items?: () => void;
  private ribbons?: (dt: number) => void;
  private ghost?: Vehicle;
  private ghostTrace?: Trace;
  private scale = 1;
  private width = 0;
  private height = 0;
  private seconds = 0;
  private finishTime = 0;
  private frames = 0;
  private duration = 0;
  private focus = new Vector3();
  private shadowSection = NaN;
  camera = new RaceCamera();
  orbit = 0;

  constructor(canvas: HTMLCanvasElement) {
    this.renderer = new WebGLRenderer({ canvas, antialias: true, powerPreference: "high-performance", alpha: false });
    this.resize();
  }

  resize() {
    const canvas = this.renderer.domElement;
    this.width = Math.max(1, canvas.clientWidth);
    this.height = Math.max(1, canvas.clientHeight);
    const pixelRatio = Math.min(devicePixelRatio, 1.75, Math.sqrt(2300000 / (this.width * this.height)));
    this.renderer.setPixelRatio(pixelRatio * this.scale);
    this.renderer.setSize(this.width, this.height, false);
    this.camera.resize(this.width, this.height);
  }

  private clear() {
    if (!this.current) return;
    const { scene, light } = this.current;
    light.sun.shadow.dispose();
    scene.environment?.dispose();
    disposeTree(scene);
    this.current = undefined;
  }

  private prepare(track: Track) {
    if (this.current?.track !== track) {
      this.clear();
      this.current = environment(track, this.renderer);
    } else disposeTree(this.current.actors);
    this.cars = [];
    this.ghost = undefined;
    this.trail = undefined;
    this.items = undefined;
    this.ribbons = undefined;
    this.ghostTrace = undefined;
    const mode = this.camera.mode;
    this.camera = new RaceCamera();
    this.camera.mode = mode;
    this.camera.resize(this.width, this.height);
    this.frames = this.duration = 0;
    this.finishTime = 0;
    this.shadowSection = NaN;
    this.orbit = 0;
    return this.current;
  }

  garage(track: Track, model: number, scheme: number, podium = false) {
    if (this.scale !== 1) {
      this.scale = 1;
      this.resize();
    }
    const world = this.prepare(track);
    const { paint, trim } = colorsFor(model, scheme);
    const vehicle = buildKart(model, paint, 7, { trim });
    this.cars = [vehicle];
    world.actors.add(vehicle.root);
    const d = showcase[track.circuit.id];
    const p = track.at(d);
    placeKart(vehicle, p, { distance: d, offset: 0, height: 0, yaw: 0, drift: 0 }, 0);
    this.focus.copy(vehicle.root.position);
    if (podium) this.ribbons = confetti(world.actors, this.focus);
    world.lamps.children.forEach(mesh => { if (mesh instanceof Mesh) mesh.material.color.set("#44ff91"); });
    world.cells.forEach(cell => { cell.node.visible = Math.abs(cell.at - d) > 17; });
    this.draw(0);
  }

  start(race: Race, ghost?: Trace) {
    const { actors } = this.prepare(race.track);
    this.cars = race.cars.map(car => {
      const vehicle = buildKart(car.model, car.paint, car.id ? car.id + 10 : 7,
        car.id ? {} : { trim: colorsFor(car.model, race.scheme).trim });
      actors.add(vehicle.root);
      return vehicle;
    });
    if (ghost?.length && race.mode === "trial") {
      this.ghost = buildKart(1, "#63ffff", 0, { ghost: true });
      actors.add(this.ghost.root);
      this.ghostTrace = ghost;
    }
    this.trail = effects(actors);
    this.items = itemEffects(race, this.cars, actors);
    actors.traverse(part => { part.castShadow = false; });
    this.draw(0, race);
  }

  private adapt(dt: number) {
    if (dt <= 0 || dt > 0.15) return;
    this.frames++;
    this.duration += dt;
    if (this.duration < 2.2) return;
    const rate = this.frames / this.duration;
    const next = clamp(this.scale + (rate < 43 ? -0.14 : rate > 57 ? 0.06 : 0), 0.6, 1);
    if (next !== this.scale) {
      this.scale = next;
      this.resize();
    }
    this.duration = this.frames = 0;
  }

  draw(dt: number, race?: Race, rear = false) {
    if (!this.current) return;
    const { light, scene, track, cells, lamps, animations } = this.current;
    this.seconds += dt;
    const t = this.seconds;
    if (race) {
      this.adapt(dt);
      if (race.player.finish) this.finishTime = Math.min(1, this.finishTime + dt / FINISH_SECONDS);
      // Coast the visible karts past the line without advancing the classified race.
      const progress = 1 - (1 - this.finishTime) ** 2;
      const cars = progress ? race.cars.map(car => ({
        ...car, distance: car.distance + car.speed * 0.32 * progress,
        yaw: car.yaw * (1 - progress), wheel: car.wheel * (1 - progress), drift: 0,
      })) : race.cars;
      const player = cars[0];
      this.camera.follow(track, player, t, dt, rear, progress);
      cars.forEach((car, i) => {
        const kart = this.cars[i];
        kart.root.visible = !car.finish || !i;
        if (!kart.root.visible) return;
        placeKart(kart, track.at(car.distance), car, t, car);
        const ramp = track.rampHeight(car.distance, car.offset);
        if (ramp > 0 && !car.height) {
          kart.rig.position.y += ramp + 0.05;
          kart.rig.rotation.x += RAMP_GRADE;
          kart.shadow.position.y = ramp + 0.09;
        } else kart.shadow.position.y = 0.06;
        if (kart.distant) {
          kart.distant.visible = kart.root.position.distanceToSquared(this.camera.lens.position) > 42 ** 2;
          kart.frame.visible = !kart.distant.visible;
        }
      });
      if (this.ghost && this.ghostTrace) {
        const pose = sampleGhost(this.ghostTrace, race.time);
        this.ghost.root.visible = !!pose && Math.abs(pose.distance - player.distance) > 1.4;
        if (pose) placeKart(this.ghost, track.at(pose.distance), pose, t);
      }
      lamps.children.forEach((lamp, i) => {
        if (lamp instanceof Mesh) lamp.material.color.set(race.time >= 0 ? "#19ff82" : race.time >= i - 3 ? "#ff2424" : "#431829");
      });
      cells.forEach(cell => {
        cell.node.visible = player.pickupLap[cell.index] !== player.laps.length;
      });
      this.items?.();
      this.trail?.(this.cars[0], player, dt, race.events);
    } else {
      const car = this.cars[0];
      const heading = -car.root.rotation.y;
      this.camera.garage(this.focus, heading, this.orbit, t);
      car.head.rotation.y = 0.18 + Math.sin(t * 0.86) * 0.18;
      car.head.position.y = 1.53 + Math.sin(t * 2.5) * 0.009;
      this.ribbons?.(dt);
    }
    // Contact shadows travel with the karts. Reuse the sun map between scenery sections.
    const section = race ? Math.round(race.player.distance / 48) : 0;
    if (section !== this.shadowSection) {
      this.shadowSection = section;
      if (race) {
        const p = track.at(section * 48 + 21);
        this.focus.set(p.x, p.y, p.z);
      }
      light.sun.position.copy(this.focus).add(light.direction);
      light.sun.target.position.copy(this.focus);
      light.sun.shadow.autoUpdate = false;
      light.sun.shadow.needsUpdate = true;
    }
    const extent = race ? 78 : 10;
    const cam = light.sun.shadow.camera;
    if (cam.right !== extent) {
      Object.assign(cam, { left: -extent, right: extent, top: extent, bottom: -extent });
      cam.updateProjectionMatrix();
    }
    cells.forEach(({ node }) => { node.rotation.y = t * 2.56; node.rotation.z = t; });
    animations.forEach(fn => fn(t));
    const camera = this.camera.lens;
    if (race) this.renderer.render(scene, camera);
    else this.showroom.draw(this.renderer, scene, camera, camera.position.distanceTo(this.focus));
  }

  dispose() {
    this.clear();
    this.showroom.dispose();
    this.renderer.dispose();
  }
}
