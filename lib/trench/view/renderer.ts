import * as T from "three";
import type { Battle } from "../battle/battle";
import type { Cue } from "../battle/rules";
import { createArms } from "../arms";
import { createTerrain } from "../terrain";
import { createTroops } from "../troops";
import { createAircraft } from "./aircraft";
import { battlefieldLight } from "./sky";
import { createEffects } from "./effects";

export type Quality = "auto" | "high" | "low";

export function createWorld(canvas: HTMLCanvasElement) {
  const device = new T.WebGLRenderer({canvas, antialias: true, powerPreference: "high-performance"});
  device.autoClear = false;
  device.shadowMap.enabled = true;
  device.shadowMap.type = T.PCFShadowMap;
  device.toneMapping = T.ACESFilmicToneMapping;
  device.toneMappingExposure = 1.08;
  const scene = new T.Scene();
  const camera = new T.PerspectiveCamera(58, 1, .045, 270);
  const {sun, picture} = battlefieldLight(scene);
  const terrain = createTerrain(scene, picture);
  const troops = createTroops(scene);
  const arms = createArms();
  const aircraft = createAircraft(scene);
  const effects = createEffects(scene);
  let shake = 0, scale = 1, samples = 0, elapsed = 0, quality: Quality = "auto";
  let frame = 0;
  device.shadowMap.autoUpdate = false;

  function resize() {
    camera.aspect = arms.camera.aspect = innerWidth / innerHeight;
    const pixelLimit = quality === "high" ? 4150000 : quality === "low" ? 1050000 : 2400000;
    const ratio = Math.min(devicePixelRatio, Math.sqrt(pixelLimit / (innerWidth * innerHeight))) * scale;
    device.setPixelRatio(ratio);
    device.setSize(innerWidth, innerHeight, false);
    sun.castShadow = quality !== "low";
    device.shadowMap.needsUpdate = true;
  }

  function adapt(delta: number) {
    if (quality !== "auto" || delta > .25 || delta <= 0) return;
    elapsed += delta;
    samples++;
    if (elapsed < 2.4) return;
    const fps = samples / elapsed;
    const next = fps < 38 ? Math.max(.62, scale - .13) : fps > 56 ? Math.min(1, scale + .06) : scale;
    if (next !== scale) { scale = next; resize(); }
    elapsed = samples = 0;
  }

  function draw(game: Battle, dt: number) {
    const { time, eye, yaw, pitch, weapon, kick, aim, reload, moving, ammo, cover } = game;
    shake *= Math.exp(-dt * 7);
    const strength = shake * (1 - .72 * aim);
    const kickback = kick * [.008, .021, .035][weapon] * (1 - aim * .72);
    camera.position.set(eye.x, eye.y, eye.z);
    camera.rotation.set(pitch + kickback + strength * Math.sin(71 * time), -yaw + strength * Math.cos(83 * time),
      strength * .45 * Math.sin(38 * time), "YXZ");
    camera.fov = game.fov;
    camera.updateProjectionMatrix();
    terrain.update(time);
    troops.update([...game.enemies, ...game.allies], time);
    aircraft(game.plane, time);
    effects.render(game, dt);
    const swap = Math.max(game.swap, Math.sin(Math.PI * game.throwTime / .69) * .84, cover * .48);
    arms.update({ weapon, time, dt, aim, kick, reload, swap, moving, ammo });
    device.clear();
    if (frame++ % (quality === "high" ? 1 : scale > .8 ? 2 : 4) === 0) device.shadowMap.needsUpdate = true;
    device.render(scene, camera);
    if (weapon !== 2 || aim < .82) {
      device.clearDepth();
      device.render(arms.scene, arms.camera);
    }
  }

  resize();
  return {
    resize, draw, adapt,
    quality(level: Quality) {
      quality = level;
      samples = elapsed = 0;
      scale = 1;
      resize();
    },
    event(e: Cue) {
      if (e.type === "burst") shake = .023;
      if (e.type === "hurt") shake = .016;
      effects.event(e);
    },
    reset() { shake = frame = 0; effects.reset(); },
  };
}
