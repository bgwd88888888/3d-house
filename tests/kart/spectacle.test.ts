import assert from "node:assert/strict";
import { test } from "node:test";
import { Group, InstancedMesh, Matrix4, Vector3 } from "three";
import { CIRCUITS } from "../../lib/kart/circuits";
import { createDriver } from "../../lib/kart/grid";
import { RaceCamera } from "../../lib/kart/render/camera";
import { disposeTree } from "../../lib/kart/render/geometry";
import { align } from "../../lib/kart/render/road";
import { createSpectacle } from "../../lib/kart/render/spectacle";
import { spectacleAt } from "../../lib/kart/render/spectacle/timing";
import { Track } from "../../lib/kart/track";

const tracks = CIRCUITS.map(circuit => new Track(circuit));

function vertices(batch: Group, inspect: (point: Vector3) => void) {
  const matrix = new Matrix4(), point = new Vector3();
  batch.updateMatrixWorld(true);
  for (const mesh of batch.children) {
    assert.ok(mesh instanceof InstancedMesh);
    const positions = mesh.geometry.getAttribute("position");
    for (let i = 0; i < mesh.count; i++) {
      mesh.getMatrixAt(i, matrix);
      assert.ok(matrix.elements.every(Number.isFinite));
      if (matrix.getMaxScaleOnAxis() < .05) continue;
      matrix.premultiply(mesh.matrixWorld);
      for (let j = 0; j < positions.count; j++) inspect(point.fromBufferAttribute(positions, j).applyMatrix4(matrix));
    }
  }
}

test("every venue schedules its own fly-by on an open approach with a larger finale", () => {
  for (const track of tracks) {
    const id = track.circuit.id;
    const at = track.length * spectacleAt[id];
    for (let d = at - 100; d <= at; d += 5) {
      assert.ok(!track.inTunnel(d) && !track.onBridge(d) && !track.branchAt(d), id);
    }
    const actors = new Group();
    createSpectacle(actors, track, true)(at - 80, 0, 1);
    assert.equal(actors.children.length, 0);
    const play = createSpectacle(actors, track, false);
    const root = actors.children[0];
    assert.ok(root instanceof Group);
    const count = () => root.children.reduce((n, mesh) => n + (mesh instanceof InstancedMesh ? mesh.count : 0), 0);
    assert.ok(root.children.length <= 8, id);
    play(at - 201, 0, 1);
    assert.ok(!root.visible);
    play(at - 80, 3, 1);
    const firstLap = count();
    assert.ok(root.visible && firstLap > 0, id);
    play(track.length + at - 80, 3, 1);
    assert.ok(count() > firstLap, id);
    play(track.length + at + 100, 5, 1);
    assert.ok(!root.visible);
    disposeTree(actors);
  }
});

test("approach effects enter the chase frame and clear the road before the kart arrives", () => {
  for (const track of tracks) {
    const id = track.circuit.id;
    const at = track.length * spectacleAt[id];
    const actors = new Group(), camera = new RaceCamera(), car = createDriver(0, 0, true);
    const play = createSpectacle(actors, track, false);
    const root = actors.children[0];
    assert.ok(root instanceof Group);
    car.distance = at - 80;
    car.speed = 54;
    play(car.distance, 3, .56);
    for (const [width, height] of [[1280,720], [844,390], [390,844]]) {
      camera.resize(width, height);
      camera.follow(track, car, 3, .3, false);
      camera.lens.updateMatrixWorld();
      let visible = 0;
      vertices(root, point => {
        point.project(camera.lens);
        if (Math.max(Math.abs(point.x), Math.abs(point.y), Math.abs(point.z)) < 1) visible++;
      });
      assert.ok(visible > 20, id + " " + width);
    }
    for (let ahead = 50; ahead >= -48; ahead -= 7) {
      const road = track.at(at - ahead);
      const local = align(road).invert();
      play(track.length + at - ahead, 5 - ahead / car.speed, 1);
      vertices(root, point => {
        point.applyMatrix4(local);
        if (Math.abs(point.z) < 9 && Math.abs(point.x) < road.width) {
          assert.ok(point.y < -1 || point.y > 7, id + " at " + ahead);
        }
      });
    }
    disposeTree(actors);
  }
});
