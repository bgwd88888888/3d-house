import assert from "node:assert/strict";
import { test } from "node:test";
import { BoxGeometry, Color, Group, InstancedBufferGeometry, InstancedMesh, Matrix4, Mesh, OctahedronGeometry, Vector3 } from "three";
import { challengesFor } from "../../lib/kart/challenges";
import { CIRCUITS } from "../../lib/kart/circuits";
import { courseCrossings, propOffset } from "../../lib/kart/courseDriving";
import type { Cue } from "../../lib/kart/drive";
import { createDriver } from "../../lib/kart/grid";
import { HELIX_END, HELIX_START } from "../../lib/kart/helix";
import { effects } from "../../lib/kart/render/effects";
import { magneticRide } from "../../lib/kart/render/magneticRide";
import { align } from "../../lib/kart/render/road";
import type { Vehicle } from "../../lib/kart/render/vehicle";
import { Track } from "../../lib/kart/track";

const tracks = CIRCUITS.map(circuit => new Track(circuit));

function testRig(track: Track, reduced = false) {
  const actors = new Group(), root = new Group(), rig = new Group();
  root.add(rig);
  const draw = effects(actors, { root, rig } as Vehicle, track, reduced);
  const car = createDriver(0,0,true);
  car.speed = 52;
  const wake = actors.children.find(m => m instanceof Mesh && m.geometry instanceof InstancedBufferGeometry);
  const debris = actors.children.find(m => m instanceof InstancedMesh && m.geometry instanceof OctahedronGeometry);
  return { actors, root, draw, car, wake, debris };
}

test("tyre spray follows each marked surface and fades away once airborne", () => {
  for (const track of tracks) {
    const { car, draw, wake } = testRig(track);
    const zone = challengesFor(track).zones[0];
    assert.ok(zone, track.circuit.name);
    car.distance = (zone.start + zone.end) / 2;
    car.offset = zone.offset;
    draw(car, .1, [], 1);
    assert.ok(wake instanceof Mesh && wake.visible, track.circuit.name);
    assert.ok(wake.geometry.instanceCount >= 3, track.circuit.name);
    car.height = 2;
    for (let i = 0; i < 35; i++) draw(car, 1/60, [], 1);
    assert.ok(!wake.visible);
  }
});

test("rewards and hazards throw different shards once and respect detail and motion preferences", () => {
  const track = tracks[0];
  const { car, draw, debris } = testRig(track);
  assert.ok(debris instanceof InstancedMesh);
  const { props } = challengesFor(track);
  const colors = new Color();
  let fullCount = 0;
  for (const hazard of [false,true]) {
    const prop = props.find(p => p.moving === hazard);
    assert.ok(prop);
    const events: Cue[] = [];
    car.distance = track.length * prop.lap + prop.at + .01;
    const time = car.distance / car.speed;
    car.offset = propOffset(prop, time);
    courseCrossings(track,car,car.distance-.1,false,time,events);
    assert.deepEqual(events,[hazard ? "hazard" : "smash"]);
    draw(car,1/60,events,hazard ? .56 : 1);
    assert.ok(debris.visible && debris.count > 0);
    debris.getColorAt(1,colors);
    assert.equal(colors.getHex(),hazard ? 0xff3d43 : 0x26ffe1);
    if (hazard) assert.ok(debris.count < fullCount);
    else fullCount = debris.count;
    draw(car,.4,[],1);
    assert.ok(!debris.visible);
    const again: Cue[] = [];
    courseCrossings(track,car,car.distance-.1,false,time,again);
    assert.deepEqual(again,[]);
  }
  const reduced = testRig(track, true);
  reduced.draw(car,.02,["smash","hazard"],1);
  assert.ok(!reduced.wake && !reduced.debris);
});

test("magnetic rail tyre spray and collision sparks follow the inverted car on both laps", () => {
  const track = tracks.find(t => t.circuit.id === "orbit")!;
  for (const lap of [0,1]) {
    const { car, actors, root, draw, wake } = testRig(track);
    car.distance = track.length*lap + (HELIX_START+HELIX_END)/2;
    const flat = track.at(car.distance);
    root.applyMatrix4(align(flat));
    magneticRide(actors,track,false)!(root,car.distance,0);
    assert.ok(root.position.y > flat.y + 30);
    draw(car,1/30,["wall"],1);
    assert.ok(wake instanceof Mesh && wake.visible);
    assert.ok(wake.geometry.getAttribute("center").getY(0) > flat.y + 25);
    const sparks = actors.children.find(m => m instanceof InstancedMesh && m.geometry instanceof BoxGeometry);
    assert.ok(sparks instanceof InstancedMesh && sparks.count);
    const matrix = new Matrix4();
    const position = new Vector3();
    for (let i=0; i<sparks.count; i++) {
      sparks.getMatrixAt(i,matrix);
      position.setFromMatrixPosition(matrix);
      assert.ok(position.y > flat.y + 25 && position.y < root.position.y);
    }
  }
});
