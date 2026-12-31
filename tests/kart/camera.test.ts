import assert from "node:assert/strict";
import { test } from "node:test";
import { Box3, BufferGeometry, Mesh, Vector3 } from "three";
import { CIRCUITS } from "../../lib/kart/circuits";
import { createDriver } from "../../lib/kart/grid";
import { RaceCamera, type CameraMode } from "../../lib/kart/render/camera";
import { ModelViewer } from "../../lib/kart/render/modelViewer";
import type { Shortcut } from "../../lib/kart/shortcut";
import { roadPosition, Track } from "../../lib/kart/track";

test("the mobile garage centers the projected car including its wing after rotation and resize", () => {
  const points = [
    new Vector3(1, 0, -2), new Vector3(-1, 0, -2),
    new Vector3(1.9, 2.3, 2.2), new Vector3(-1.9, 2.3, 2.2),
  ];
  const kart = new Mesh(new BufferGeometry().setFromPoints(points));
  kart.position.set(8, 3, -20);
  kart.rotation.set(0.09, 0.45, -0.12, "YXZ");
  const camera = new RaceCamera();
  for (const [width, height, frame] of [
    [390, 844, { x: 0.5, y: 0.34, width: 1, height: 0.28, drivers: { right: 0.16, bottom: 0.31 } }],
    [844, 390, { x: 0.34, y: 0.55, width: 0.54, height: 0.57 }],
  ] as const) {
    camera.resize(width, height);
    for (const orbit of [0, 1.66, 2.4]) {
      camera.garage(kart, orbit, 0, 0, frame);
      const bounds = new Box3().setFromPoints(points.map(p => kart.localToWorld(p.clone()).project(camera.lens)));
      const center = bounds.getCenter(new Vector3());
      assert.ok(Math.abs((1 + center.x) / 2 - frame.x) < 1e-6);
      assert.ok(Math.abs((1 - center.y) / 2 - frame.y) < 1e-6);
      assert.ok(bounds.max.y - bounds.min.y <= frame.height * 2);
      assert.ok(bounds.max.x - bounds.min.x <= frame.width * 2);
    }
  }
});

test("portrait showroom and gallery framing never back through roadside furniture", () => {
  const camera = new RaceCamera(), viewer = new ModelViewer();
  const car = new Mesh();
  camera.resize(375, 844);
  for (const angle of [-0.76, 0, 1.26, 2.36]) {
    camera.garage(car, angle, 0, 1);
    assert.ok(Math.hypot(camera.lens.position.x, camera.lens.position.z) < 8.5);
  }
  viewer.select("body");
  viewer.adjust(85, 0, 0.7);
  viewer.frame(camera.lens, car);
  assert.ok(Math.hypot(camera.lens.position.x, camera.lens.position.z) < 8.5);
});

test("the lens follows the deck before takeoff without a height cut at the lip", () => {
  for (const circuit of CIRCUITS) {
    const track = new Track(circuit);
    for (const ramp of track.stunts) {
      const car = createDriver(0, 0, true);
      car.speed = 62;
      car.offset = ramp.side * ramp.width * 0.74;
      for (const mode of ["chase", "wide", "close", "low", "nose"] as const) {
        const camera = new RaceCamera();
        camera.mode = mode;
        car.distance = ramp.at - 0.05;
        car.height = 0;
        camera.follow(track, car, 1, 1 / 60, false);
        const before = camera.lens.position.clone();
        car.height = track.takeoff(car)!.height + 0.045;
        car.distance += 0.2;
        camera.follow(track, car, 1.003, 0.003, false);
        assert.ok(Math.abs(before.y - camera.lens.position.y) < 0.19, circuit.id + " " + mode);
      }
    }
  }
});

function crossFork(track: Track, cut: Shortcut, gate: "start" | "end", lane: number, mode: CameraMode, rear: boolean, boost: boolean, slide = 0) {
  const car = createDriver(0, 0, true);
  const camera = new RaceCamera();
  camera.resize(1280, 720);
  camera.mode = mode;
  car.speed = 54;
  car.slide = slide;
  car.drift = Math.sign(slide);
  car.wheel = slide * 0.8;
  car.boostTime = boost ? 1 : 0;
  let previous;
  // Travel in physical metres on lap two, with a short run-up to settle the lens.
  for (let frame = -80; frame <= 55; frame++) {
    const metres = frame * car.speed / 60;
    car.shortcut = gate === "start" ? metres >= 0 : metres < 0;
    car.distance = track.length + cut[gate] + metres / (car.shortcut ? cut.ratio : 1);
    car.offset = lane * cut.side + (car.shortcut ? 0 : cut.shift);
    camera.follow(track, car, frame / 60, 1 / 60, rear);
    const center = roadPosition(track.at(car.distance, car.shortcut), car.offset);
    const relative = camera.lens.position.clone().sub(center);
    const direction = camera.lens.getWorldDirection(new Vector3());
    if (previous && frame >= -55) {
      const point = [track.circuit.id, gate, mode, rear, boost, lane, metres].join(" ");
      assert.ok(relative.distanceTo(previous.relative) < 0.45, "camera jumped at " + point);
      assert.ok(direction.angleTo(previous.direction) < 0.055, "camera snapped at " + point);
      assert.ok(camera.focus.distanceTo(previous.focus) < 0.035, "boost focus jumped at " + point);
    }
    previous = { relative, direction, focus: camera.focus.clone() };
  }
}

for (const circuit of CIRCUITS) {
  const track = new Track(circuit);
  for (const cut of track.cuts) for (const gate of ["start", "end"] as const) {
    test(circuit.id + " keeps the camera and boost focus continuous at " + cut.name + " " + gate, () => {
      for (const mode of ["chase", "wide", "close", "low", "nose"] as const) {
        for (const lane of [-2.9, 0, 2.9]) {
          for (const rear of [false, true]) {
            for (const boost of [false, true]) crossFork(track, cut, gate, lane, mode, rear, boost);
            for (const slide of [-0.85, 0.85]) crossFork(track, cut, gate, lane, mode, rear, true, slide);
          }
        }
      }
    });
  }
}
