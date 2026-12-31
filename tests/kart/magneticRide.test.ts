import assert from "node:assert/strict";
import { test } from "node:test";
import { Group, Mesh, Raycaster, Vector3 } from "three";
import { CIRCUITS } from "../../lib/kart/circuits";
import { createDriver } from "../../lib/kart/grid";
import { HELIX_END, HELIX_START } from "../../lib/kart/helix";
import { RaceCamera } from "../../lib/kart/render/camera";
import { disposeTree } from "../../lib/kart/render/geometry";
import { magneticFrame, magneticRide, type Warp } from "../../lib/kart/render/magneticRide";
import { align } from "../../lib/kart/render/road";
import { roadPosition, Track } from "../../lib/kart/track";

const track = new Track(CIRCUITS.find(c => c.id === "orbit")!);
const middle = (HELIX_START + HELIX_END) / 2;

function kartAt(warp: Warp, at: number, offset: number) {
  const p = track.at(at);
  const kart = new Group();
  kart.applyMatrix4(align(p).setPosition(roadPosition(p, offset, .031)));
  warp(kart, at, offset);
  kart.updateMatrix();
  return kart;
}

test("the chevrons follow the deck and both the inverted and reduced motion ribbons clear the original road", () => {
  for (const flat of [true, false]) {
    const actors = new Group();
    const warp = magneticRide(actors, track, flat);
    assert.equal(!!warp, !flat);
    const ribbon = actors.children[0];
    assert.ok(ribbon instanceof Mesh);
    const { position, uv } = ribbon.geometry.attributes;
    const end = uv.getY(uv.count - 1);
    for (let i = 0; i < position.count; i++) {
      const d = HELIX_START + (HELIX_END - HELIX_START) * uv.getY(i) / end;
      const vertex = new Vector3().fromBufferAttribute(position, i);
      assert.ok(vertex.clone().applyMatrix4(align(track.at(d)).invert()).y > .02);
      if (Math.abs(uv.getX(i)) > .95) continue;
      const local = vertex.applyMatrix4(magneticFrame(track, d, flat).invert());
      assert.ok(Math.abs(local.z) < .001 && Math.abs(local.y - .03) < .001);
    }
    const up = new Vector3(0, 1, 0).transformDirection(magneticFrame(track, middle, flat));
    assert.ok(flat ? up.y > .99 : up.y < -.99);
    disposeTree(actors);
  }
});

test("the helix joins smoothly on both laps and holds the four tyres on the twist, including at the rails", () => {
  const actors = new Group();
  const warp = magneticRide(actors, track, false)!;
  const ray = new Raycaster();
  for (const offset of [-8.14, -6, 0, 6, 8.14]) {
    for (const lap of [0, 1]) {
      for (const seam of [HELIX_START, HELIX_END]) {
        const d = seam + lap * track.length;
        const a = kartAt(warp, d - .01, offset), b = kartAt(warp, d + .01, offset);
        assert.ok(a.position.distanceTo(b.position) < .022);
        assert.ok(a.quaternion.angleTo(b.quaternion) < .001);
      }
    }
    for (let d = HELIX_START + 2.3; d < HELIX_END - 2; d += 7.7) {
      const kart = kartAt(warp, d, offset);
      const down = new Vector3(0, -1, 0).applyQuaternion(kart.quaternion);
      for (const x of [-.9, .9]) for (const z of [-1.1, 1.1]) {
        const axle = new Vector3(x, .397, z).applyMatrix4(kart.matrix);
        ray.set(axle, down);
        const hit = ray.intersectObject(actors)[0];
        assert.ok(hit && Math.abs(hit.distance - .397) < .071, `wheel at ${d} / ${offset}`);
      }
    }
  }
  disposeTree(actors);
});

test("the camera keeps a clear line of sight during a boosted roll in both directions", () => {
  const actors = new Group();
  const warp = magneticRide(actors, track, false)!;
  const car = createDriver(0, 0, true);
  car.speed = 78;
  car.boostTime = 2;
  const ray = new Raycaster();
  for (const rear of [false, true]) for (const mode of ["chase", "close", "wide", "low", "nose"] as const) {
    const camera = new RaceCamera();
    camera.mode = mode;
    camera.resize(1280, 720);
    const { lens } = camera;
    for (const offset of [-8.14, 0, 8.14]) for (let d = HELIX_START; d <= HELIX_END; d += 9) {
      car.distance = d;
      car.offset = offset;
      car.slide = Math.sign(offset);
      camera.follow(track, car, d / car.speed, 1 / 60, rear);
      warp(lens, d, offset);
      lens.updateMatrixWorld();
      const target = mode === "nose" && !rear ? new Vector3(0, 0, -5).applyMatrix4(lens.matrixWorld)
        : new Vector3(0, .87, 0).applyMatrix4(kartAt(warp, d, offset).matrix);
      const screen = target.clone().project(lens);
      assert.ok(Math.abs(screen.x) < .9 && Math.abs(screen.y) < .9 && screen.z < 1);
      ray.far = lens.position.distanceTo(target);
      ray.set(lens.position, target.sub(lens.position).normalize());
      assert.equal(ray.intersectObject(actors).length, 0, `${mode} rear=${rear} at ${d} / ${offset}`);
    }
  }
  disposeTree(actors);
});
