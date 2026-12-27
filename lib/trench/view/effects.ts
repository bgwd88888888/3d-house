import * as T from "three";
import type { Battle } from "../battle/battle";
import { grenadePosition } from "../battle/aim";
import { clamp, type Cue, type Point } from "../battle/rules";
import { groundY } from "../terrain";
import { sprites } from "./sprites";

type Particle = { point: Point; age: number; power: number; body: boolean };
type Tracer = { from: Point; to: Point; age: number; enemy: boolean };

const fires = [[-17, -24, 3.5], [24,-34,3], [-6,-68,4.2], [39,-55,4], [8.7,-10.4,1.3], [-10,-12,.85]];

export function createEffects(scene: T.Scene) {
  const smoke = sprites(scene, false);
  const light = sprites(scene, true, 900);
  const flame = fires.map(([x, z, size]) => ({ x, z, size, y: groundY(x, z) + .26 }));
  let particles: Particle[] = [], tracers: Tracer[] = [];
  const flash = new T.PointLight(0xff8322, 0, 13, 1.85);
  const muzzle = new T.PointLight(0xffb966, 0, 4);
  scene.add(flash, muzzle);
  const sparks = Array.from({length: 95}, () => ({
    x: Math.random() * 34 - 17, y: Math.random() * 6, z: -1 - Math.random() * 19, speed: .6 + Math.random(),
  }));
  const trails = new T.InstancedMesh(new T.BoxGeometry(1, 1, 1), new T.MeshBasicMaterial({
    transparent: true, blending: T.AdditiveBlending, depthWrite: false, toneMapped: false,
  }), 50);
  trails.frustumCulled = false;
  const color = new T.Color(), dummy = new T.Object3D();
  const grenade = new T.Group();
  const handle = new T.Mesh(new T.CylinderGeometry(.022, .026, .24, 8), new T.MeshStandardMaterial({color: 0x955e33}));
  const cap = new T.Mesh(new T.CylinderGeometry(.053, .053, .14, 12), new T.MeshStandardMaterial({color: 0x404a2d}));
  cap.position.y = .16;
  grenade.add(handle, cap);
  const grenades = [grenade, grenade.clone()];
  scene.add(trails, ...grenades);

  function event(e: Cue) {
    if (e.type === "burst") {
      flash.position.set(e.point.x, e.point.y + 1.7, e.point.z);
      flash.intensity = 290;
      particles.push({point: e.point, age: 0, power: e.power, body: false});
    }
    if (e.type === "impact") particles.push({point: e.point, age: 0, power: 0, body: e.body});
    if (e.type === "tracer") tracers.push({from: e.from, to: e.to, age: 0, enemy: e.team === "enemy"});
  }

  function drawTracers(dt: number) {
    let index = 0;
    for (const tr of tracers) {
      const {from, to, age} = tr;
      const t = .22 + age * 6;
      dummy.position.set(from.x + t * (to.x - from.x), from.y + t * (to.y - from.y), from.z + t * (to.z - from.z));
      dummy.lookAt(to.x, to.y, to.z);
      const width = (.026 - age * .16) * Math.min(1, Math.abs(dummy.position.z) / 9);
      dummy.scale.set(width, width, Math.min(4.5, .38 * Math.abs(dummy.position.z)));
      dummy.updateMatrix();
      trails.setMatrixAt(index, dummy.matrix);
      trails.setColorAt(index++, color.setHex(tr.enemy ? 0xff7234 : 0xffdf82));
      tr.age += dt;
    }
    trails.count = index;
    trails.instanceMatrix.needsUpdate = true;
    if (trails.instanceColor) trails.instanceColor.needsUpdate = true;
    tracers = tracers.filter(t => t.age < .115);
  }

  function drawBlasts(dt: number) {
    flash.intensity *= Math.exp(-dt * 8);
    for (const p of particles) {
      const {x, y, z} = p.point;
      const t = p.age;
      p.age += dt;
      if (!p.power) {
        smoke.draw(x, y + t, z, .32 + t, .6 + t, t, p.body ? 0xa48663 : 0xc5b092, .89 - t * 1.5);
        light.draw(x, y, z, .24, .19, .35, 0xffc180, .99 - t * 11);
        continue;
      }
      const size = p.power * (.65 + clamp(t * 3));
      light.draw(x, y + 1, z, size * 1.9, size * 1.9, t, 0xff7520, 2.32 - t * 5);
      for (let i = 0; i < 15; i++) {
        const dx = Math.sin(i * 59.3), dz = Math.cos(i * 4.2);
        const speed = 1 + (i % 4) * .48;
        const s = size * (.33 + i % 3 * .12);
        const px = x + dx * clamp(t * 3) * size * .28 + t * .44;
        const py = y + .34 + Math.sqrt(t) * speed * 2;
        const pz = z + dz * 2;
        smoke.draw(px, py, pz, s, s * 1.2, dx + t * .7, i % 3 ? 0x3d362f : 0x928476, clamp(1 - t / 3));
        light.draw(px, py, pz, s, s, dx - t, i % 2 ? 0xff5510 : 0xffb02b, 1.02 - t * 2.0);
        light.draw(x + t * dx * 9, y + t * speed * 5 - 8 * t * t, z + dz * t * 5, .13, .49,
          -dx, 0xffab42, 1.5 - t * 1.6);
      }
    }
    particles = particles.filter(p => p.age < (p.power ? 3 : .58));
  }

  function atmosphere(time: number) {
    for (const {x, y, z, size} of flame) {
      for (let i = 0; i < 19; i++) {
        const p = (i / 19 + time * .095) % 1;
        const w = size * (1.44 + p * 3.8);
        const dx = p * p * 4 + .26 * Math.sin(i * 33 + time * .78);
        smoke.draw(x + dx * size, y + size * p * 5, z, w, w, i * 1.3 + p, i % 2 ? 0x292b2c : 0x4b4844, .68 * (1 - p));
        const f = (time * .91 + i * .061) % 1;
        const k = size * (1 - f);
        light.draw(x + Math.cos(i * 4) * size * .39 + f * .18, y + size * f * 1.24, z + Math.sin(i) * .34,
          k * .85, k * 1.68, Math.sin(i + time * 8) * .27, i % 3 ? 0xff3910 : 0xff9816, .74 - f * .66);
      }
    }
    for (const a of sparks) {
      const x = (a.x + time * a.speed + 17) % 34 - 17;
      const y = (a.y + time * .35) % 6 + Math.sin(x * 1.4) * .2;
      light.draw(x, y, a.z, .016, .04, -1.1, 0xff9834, .55 + Math.sin(time + a.x) * .46);
    }
  }

  return {
    event,
    reset() { tracers = []; particles = []; flash.intensity = 0; },
    render(game: Battle, dt: number) {
      muzzle.intensity = game.kick * 3.6;
      muzzle.position.set(game.eye.x + .08, 1.68, -1.38);
      atmosphere(game.time);
      drawTracers(dt);
      drawBlasts(dt);
      for (const grenade of grenades) grenade.visible = false;
      for (const [index, bomb] of game.bombs.entries()) {
        const grenade = grenades[index];
        grenade.visible = true;
        const t = bomb.elapsed / bomb.duration;
        const {x, y, z} = grenadePosition(bomb.start, bomb.target, t);
        grenade.position.set(x, y, z);
        grenade.rotation.set(t * 10, t * 3, t * 5);
        light.draw(x, y, z, .45, .45, 0, 0xffb951, .65);
      }
      if (game.plane && game.plane.elapsed < 2.22) {
        const {x, y, z} = game.plane.target;
        for (let i = 0; i < 9; i++) smoke.draw(x, y + i * .34, z, 1 + i * .22, 1.6, game.time + i, 0xfd3012, 1 - i / 12);
        light.draw(x, y + .7, z, 2, 2, 0, 0xff3322, 1);
      }
      smoke.flush();
      light.flush();
    },
  };
}
