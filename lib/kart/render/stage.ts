import { Group, InstancedMesh, Mesh, Scene, Vector3, WebGLRenderer } from "three";
import { FINISH_SECONDS } from "../grid";
import { NO_PET } from "../pets";
import { RACERS } from "../racers";
import { sampleGhost, type Race, type Trace } from "../race";
import type { Quality } from "../settings";
import { angle, type RoadPose, type Track } from "../track";
import { azureBay } from "./bay";
import { boostLens } from "./boostLens";
import { RaceCamera } from "./camera";
import { createChallengeArt } from "./challenges";
import { confetti } from "./confetti";
import { createRoadProps } from "./courseProps";
import { distantScenery } from "./distantScenery";
import { effects } from "./effects";
import type { GarageFrame } from "./garageFrame";
import { disposeTree } from "./geometry";
import { itemEffects } from "./itemEffects";
import { magneticRide } from "./magneticRide";
import { ModelViewer } from "./modelViewer";
import { mountainPass } from "./mountains";
import { driverNames } from "./nameplates";
import { PetFlight } from "./pets/flight";
import { markShortcut } from "./passSigns";
import { emberPass } from "./mesa";
import { neonHeights } from "./metro";
import { CADENCE_WINDOW, garageCadence, lensStrength, raceDetail, raceScale, renderRatio, rivalRange } from "./resolution";
import { buildRoad } from "./road";
import { trimRoadBatch } from "./roadVisibility";
import { scenery } from "./scenery";
import { showroomPass } from "./showroom";
import { lighting } from "./sky";
import { createSpectacle } from "./spectacle";
import { trackside } from "./trackside";
import { buildKart, placeKart, type Vehicle } from "./vehicle";
import { abyss } from "./worlds/abyss";
import { caldera } from "./worlds/caldera";
import { palace } from "./worlds/celestial";
import { orbit } from "./worlds/orbit";
import { ruins } from "./worlds/ruins";
import { grassland } from "./worlds/meadow";
import { VehicleCache } from "./vehicleCache";

const theme = { bayan: grassland, abyss, celestial: palace, caldera, ruins, orbit,
  bay: azureBay, mesa: emberPass, metro: neonHeights, maple: mountainPass, frost: mountainPass, lantern: mountainPass };
const showcase = { bayan: 347, abyss: 382, celestial: 442, caldera: 305, ruins: 294, orbit: 496,
  bay: 314, mesa: 137, metro: 605, maple: 173, frost: 456, lantern: 515 };

function environment(track: Track, renderer: WebGLRenderer, reducedMotion: boolean) {
  const scene = new Scene();
  const light = lighting(scene, renderer, track.circuit.id);
  const road = buildRoad(track);
  const world = scenery(track);
  world.animations.push(time => { road.pool.uniforms.time.value = time; });
  const lamps = trackside(world);
  theme[track.circuit.id](world);
  const gates = track.cut ? markShortcut(world) : undefined;
  distantScenery(world.root, light.sky);
  const warp = magneticRide(road.root, track, reducedMotion);
  distantScenery(road.root, light.sky);
  if (warp) for (const cell of road.cells) warp(cell.node, cell.at, track.features[cell.index].offset);
  for (const mesh of world.root.children) {
    if (mesh instanceof Mesh && !(mesh instanceof InstancedMesh) && mesh.geometry.index?.count > 3600) {
      trimRoadBatch(mesh, 128);
    }
  }
  const actors = new Group();
  scene.add(road.root, world.root, actors);
  return { scene, actors, gates, warp, lamps, light, track, cells: road.cells, animate: world.animate };
}

function rideRamp(kart: Vehicle, track: Track, pose: RoadPose) {
  const ramp = track.takeoff(pose);
  if (ramp?.height) {
    kart.rig.position.y += ramp.height + 0.05;
    kart.rig.rotation.x += ramp.pitch;
    kart.rig.rotation.z += ramp.bank;
  }
  kart.shadow.position.y = ramp?.height ? ramp.height + 0.09 : 0.06;
  if (!pose.shortcut && track.gapAt(pose.distance)) kart.shadow.material.opacity = 0;
}

export class Stage {
  private renderer: WebGLRenderer;
  private readonly touch = matchMedia("(pointer: coarse)").matches;
  private showroom = showroomPass(this.touch);
  private lens = boostLens(this.touch);
  private current?: ReturnType<typeof environment>;
  private readonly cache = new VehicleCache(this.touch);
  private readonly pet = new PetFlight();
  private rivalPets: (PetFlight | undefined)[] = [];
  private names?: ReturnType<typeof driverNames>;
  private spectacle?: ReturnType<typeof createSpectacle>;
  private challenges?: ReturnType<typeof createChallengeArt>;
  private props?: ReturnType<typeof createRoadProps>;
  private cars: Vehicle[] = [];
  private localSlot = 0;
  private detail = 1;
  private trail?: ReturnType<typeof effects>;
  private items?: () => void;
  private ribbons?: (dt: number) => void;
  private ghost?: Vehicle;
  private ghostTrace?: Trace;
  private scale = 1;
  private quality: Quality = "auto";
  private racing = false;
  private width = 0;
  private height = 0;
  private seconds = 0;
  private finishTime = 0;
  private testing = false;
  private preview = 0;
  private alignment = 0;
  private frames = 0;
  private lateFrames = 0;
  private cadence = 0;
  private duration = 0;
  private focus = new Vector3();
  private shadowSection = NaN;
  camera = new RaceCamera();
  readonly viewer = new ModelViewer();
  orbit = 0;
  keyBounds: DOMRect[] = [];
  garageFrame?: GarageFrame;

  constructor(canvas: HTMLCanvasElement) {
    this.renderer = new WebGLRenderer({ canvas, antialias: true, powerPreference: "high-performance", alpha: false });
    this.resize();
  }

  setQuality(quality: Quality) {
    if (quality === this.quality) return false;
    this.quality = quality;
    this.current?.light.setResolution(quality === "ultra");
    this.scale = 1;
    this.frames = this.lateFrames = this.duration = 0;
    return true;
  }

  resize() {
    const canvas = this.renderer.domElement;
    this.width = Math.max(1, canvas.clientWidth);
    this.height = Math.max(1, canvas.clientHeight);
    const ratio = renderRatio(this.width, this.height, devicePixelRatio, this.racing, this.scale, this.quality, this.touch);
    this.renderer.setDrawingBufferSize(this.width, this.height, ratio);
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

  selectPet(id: number, inspect = false) {
    this.pet.select(id, inspect);
    if (this.current) this.pet.attach(this.current.actors, this.racing);
    this.orbit = 0;
  }

  private prepare(track: Track) {
    this.pet.detach();
    // Only the local pet survives a scene change. The actors tree owns the rest.
    this.rivalPets.length = 0;
    this.names = undefined;
    this.spectacle = undefined;
    this.challenges = undefined;
    this.props = undefined;
    this.cars[this.localSlot]?.root.removeFromParent();
    this.localSlot = 0;
    if (this.current?.track !== track) {
      this.clear();
      this.current = environment(track, this.renderer, this.camera.reducedMotion);
      this.current.light.setResolution(this.quality === "ultra");
    } else disposeTree(this.current.actors);
    this.pet.attach(this.current.actors, this.racing);
    this.cars = [];
    this.ghost = undefined;
    this.trail = undefined;
    this.items = undefined;
    this.ribbons = undefined;
    this.ghostTrace = undefined;
    const mode = this.camera.mode;
    this.camera = new RaceCamera();
    this.detail = this.racing ? raceDetail(this.quality, this.touch, this.scale) : 1;
    this.camera.lens.far = this.current.light.viewDistance(this.detail);
    this.camera.mode = mode;
    this.camera.resize(this.width, this.height);
    this.frames = this.lateFrames = this.duration = 0;
    this.finishTime = 0;
    this.shadowSection = NaN;
    this.orbit = 0;
    this.alignment = 0;
    return this.current;
  }

  garage(track: Track, model: number, scheme: number, podium: boolean, racer: number) {
    if (this.racing) {
      this.racing = false;
      this.lens.release();
      this.scale = 1;
      this.resize();
    }
    const world = this.prepare(track);
    const vehicle = this.cache.acquire(model, scheme, racer, false);
    this.cars = [vehicle];
    world.actors.add(vehicle.root);
    this.showroom.prepare(world.scene, vehicle.root);
    const d = showcase[track.circuit.id];
    const p = track.at(d);
    vehicle.reflection?.(track, d, false, 0, false);
    placeKart(vehicle, p, { distance: d, offset: 0, height: 0, yaw: 0, drift: 0 }, 0);
    this.focus.copy(vehicle.root.position);
    if (podium) this.ribbons = confetti(world.actors, this.focus);
    world.lamps.children.forEach(mesh => { if (mesh instanceof Mesh) mesh.material.color.set("#44ff91"); });
    world.cells.forEach(cell => { cell.node.visible = Math.abs(cell.at - d) > 17; });
    this.draw(0);
  }

  testJets(active: boolean) {
    this.testing = active;
    this.alignment = angle(this.orbit + this.alignment);
    this.orbit = 0;
  }

  start(race: Race, ghost: Trace | undefined, racer: number) {
    if (!this.racing) {
      this.racing = true;
      this.showroom.release();
      this.resize();
    }
    this.testing = false;
    this.preview = 0;
    const { actors, scene, warp } = this.prepare(race.track);
    this.spectacle = createSpectacle(actors, race.track, this.camera.reducedMotion);
    this.challenges = createChallengeArt(actors, race.track, this.camera.reducedMotion);
    this.props = createRoadProps(actors, race.track);
    this.localSlot = race.player.id;
    if (race.entrants) this.names = driverNames(actors, race.entrants, this.localSlot);
    race.entrants?.forEach(({ pet }, slot) => {
      if (slot === this.localSlot || pet === undefined || pet === NO_PET) return;
      const flight = new PetFlight(true);
      flight.select(pet, false);
      flight.attach(actors, true);
      this.rivalPets[slot] = flight;
    });
    this.cars = race.cars.map(car => {
      const vehicle = car !== race.player
        ? buildKart(car.model, car.paint, car.id + 10, { racer: race.entrants?.[car.id]?.racer ?? (car.id + 1) % RACERS.length })
        : this.cache.acquire(car.model, race.scheme, racer, true);
      actors.add(vehicle.root);
      return vehicle;
    });
    if (ghost?.length && race.mode === "trial") {
      this.ghost = buildKart(1, "#63ffff", 0, { ghost: true });
      actors.add(this.ghost.root);
      this.ghostTrace = ghost;
    }
    this.trail = effects(actors, this.cars[this.localSlot], race.track, this.camera.reducedMotion);
    this.items = itemEffects(race, this.cars, actors, warp);
    actors.traverse(part => { part.castShadow = false; });
    // Compile hidden skid, debris and jet materials before the first input.
    this.renderer.compile(actors, this.camera.lens, scene);
    this.draw(0, race);
  }

  private adapt(dt: number) {
    if (this.quality !== "auto" && !(this.touch && this.quality === "ultra")) return;
    if (dt <= 0 || dt > 0.15) return;
    this.frames++;
    const slowClock = this.cadence === CADENCE_WINDOW;
    if (dt > (slowClock ? 0.04 : 1 / 45)) this.lateFrames++;
    this.duration += dt;
    const next = raceScale(this.scale, this.frames, this.duration, this.lateFrames, slowClock, this.quality);
    if (next === undefined) return;
    if (Math.abs(next - this.scale) > 1e-6) {
      this.scale = next;
      this.resize();
    }
    this.frames = this.lateFrames = this.duration = 0;
  }

  draw(dt: number, race?: Race, rear = false) {
    if (!this.current) return;
    const { light, scene, track, cells, lamps, animate, gates, warp } = this.current;
    gates?.(race?.player);
    this.seconds += dt;
    const t = this.seconds;
    let blur = 0;
    if (race) {
      // Leave the first half-second of shader and texture uploads out of the sample.
      if (race.time > -2.5) this.adapt(dt);
      const target = raceDetail(this.quality, this.touch, this.scale);
      this.detail += (target - this.detail) * (1 - Math.exp(-dt * 2.5));
      this.camera.lens.far = light.viewDistance(this.detail);
      if (race.player.finish) this.finishTime = Math.min(1, this.finishTime + dt / FINISH_SECONDS);
      // Coast the visible karts past the line without advancing the classified race.
      const progress = 1 - (1 - this.finishTime) ** 2;
      const cars = progress ? race.cars.map(car => ({
        ...car, distance: car.distance + car.speed * 0.32 * progress,
        yaw: car.yaw * (1 - progress), wheel: car.wheel * (1 - progress), slide: car.slide * (1 - progress), drift: 0,
      })) : race.cars;
      const player = cars[this.localSlot];
      this.spectacle?.(player.distance, t, this.detail);
      this.challenges?.(player, t, this.detail);
      this.props?.(player, race.time, this.detail);
      this.cars[this.localSlot].reflection?.(track, player.distance, player.shortcut, dt, true);
      blur = this.camera.follow(track, player, t, dt, rear, progress);
      warp?.(this.camera.lens, player.distance, player.offset);
      const range = rivalRange(this.detail, this.renderer.domElement.height, this.camera.lens.fov);
      cars.forEach((car, i) => {
        const kart = this.cars[i];
        kart.root.visible = !car.finish || i === this.localSlot;
        if (this.rivalPets[i] && (!kart.root.visible || race.entrants?.[i]?.pet === NO_PET)) {
          this.rivalPets[i].dispose();
          this.rivalPets[i] = undefined;
        }
        if (!kart.root.visible) return;
        const road = track.at(car.distance, car.shortcut);
        placeKart(kart, road, car, t, car, this.camera.lens.position, range, this.camera.reducedMotion);
        rideRamp(kart, track, car);
        warp?.(kart.root, car.distance, car.offset);
        this.rivalPets[i]?.follow(kart.root, car, dt, road.width, car.height || kart.rig.position.y,
          this.camera.lens, this.camera.reducedMotion, false, Math.min(36, range));
      });
      if (this.ghost && this.ghostTrace) {
        const pose = sampleGhost(this.ghostTrace, race.time, track);
        this.ghost.root.visible = !!pose && Math.abs(pose.distance - player.distance) > 1.4;
        if (pose) {
          placeKart(this.ghost, track.at(pose.distance, pose.shortcut), pose, t);
          rideRamp(this.ghost, track, pose);
          warp?.(this.ghost.root, pose.distance, pose.offset);
        }
      }
      lamps.children.forEach((lamp, i) => {
        if (lamp instanceof Mesh) lamp.material.color.set(race.time >= 0 ? "#19ff82" : race.time >= i - 3 ? "#ff2424" : "#431829");
      });
      cells.forEach(cell => {
        cell.node.visible = player.pickupLap[cell.index] !== player.laps.length;
      });
      const local = this.cars[this.localSlot];
      const bonnet = this.camera.mode === "nose" && !rear;
      local.root.visible = !bonnet;
      this.names?.(this.cars, this.camera.lens, this.height, this.keyBounds);
      this.pet.follow(local.root, player, dt, track.at(player.distance, player.shortcut).width,
        player.height || local.rig.position.y, this.camera.lens, this.camera.reducedMotion, rear || bonnet);
      this.items?.();
      this.trail?.(player, dt, race.events, this.detail);
    } else {
      this.cadence = garageCadence(this.cadence, dt);
      const car = this.cars[0];
      const remaining = this.testing ? 1 - this.preview : this.preview;
      const step = Math.min(remaining, dt * 1.75);
      if (remaining) this.alignment *= 1 - step / remaining;
      this.preview += this.testing ? step : -step;
      const power = this.preview ** 2 * (3 - 2 * this.preview);
      car.root.visible = true;
      const viewAngle = this.viewer.view
        ? this.viewer.frame(this.camera.lens,car.root)
        : this.camera.garage(car.root, this.orbit + this.alignment, t, power, this.garageFrame);
      car.special.deploy(t, 0.12 + 0.88 * power, 0);
      car.flames.animate(t, undefined, power * 0.565);
      car.head.rotation.y = -Math.sin(viewAngle) * 0.51 + Math.sin(t * 0.86) * 0.058;
      car.head.rotation.x = 0.032 + Math.sin(t * 1.4) * 0.021;
      car.head.position.y = 1.55 + Math.sin(t * 2.5) * 0.009;
      const turn = this.viewer.view === "driver" && !this.camera.reducedMotion ? Math.sin(t*1.51)*0.46 : 0;
      car.animate(t, turn, 0);
      this.pet.display(car.root, this.camera.lens, this.garageFrame, this.orbit, dt, !!this.viewer.view, this.camera.reducedMotion);
      car.root.visible = !this.pet.inspecting;
      this.ribbons?.(dt);
    }
    // Contact shadows travel with the karts. Reuse the sun map between scenery sections.
    const section = race ? Math.round(race.player.distance / 48) : 0;
    if (section !== this.shadowSection) {
      this.shadowSection = section;
      if (race) {
        const p = track.look(race.player, 21);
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
    const camera = this.camera.lens;
    animate(camera, t);
    if (race) {
      const strength = lensStrength(this.detail);
      const warmup = strength && race.time < 0 && !dt && !this.camera.reducedMotion ? this.current.actors : undefined;
      this.lens.draw(this.renderer, scene, camera, this.camera.focus, blur * strength, warmup, t, rear || this.camera.mode === "nose" ? undefined : this.cars[this.localSlot].chassis);
    } else this.showroom.draw(this.renderer, scene, camera, camera.position.distanceTo(this.focus));
  }

  dispose() {
    this.pet.dispose();
    this.rivalPets.length = 0;
    this.cache.dispose();
    this.clear();
    this.showroom.dispose();
    this.lens.dispose();
    this.renderer.dispose();
  }
}
