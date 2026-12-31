import assert from "node:assert/strict";
import { test } from "node:test";
import { Group, Mesh, MeshBasicMaterial, ShaderMaterial, Vector3, type BufferGeometry, type Material } from "three";
import { challengesFor } from "../../lib/kart/challenges";
import { CIRCUITS } from "../../lib/kart/circuits";
import { createDriver } from "../../lib/kart/grid";
import { createChallengeArt } from "../../lib/kart/render/challenges";
import { disposeTree } from "../../lib/kart/render/geometry";
import { roadPosition, Track } from "../../lib/kart/track";

const tracks = CIRCUITS.map(c => new Track(c));

function paintedStrip(actors: Group, track: Track, start: number, offset: number, width: number) {
  const from = roadPosition(track.at(start), offset - width / 2);
  const vertex = new Vector3();
  const piece = actors.children.find(node => {
    if (!(node instanceof Mesh && node.material instanceof ShaderMaterial)) return false;
    vertex.fromBufferAttribute(node.geometry.attributes.position, 0);
    return Math.hypot(vertex.x - from.x, vertex.z - from.z) < .002;
  });
  assert.ok(piece instanceof Mesh && piece.material instanceof ShaderMaterial);
  assert.ok(vertex.y > from.y && vertex.y < from.y + .22);
  return piece;
}

test("both laps paint the correct surface and independently collect banked hoops and landing targets", () => {
  const patterns = new Set<string>();
  for (const track of tracks) {
    const actors = new Group();
    const player = createDriver(0, 0, true);
    const draw = createChallengeArt(actors, track, false);
    const { zones, flights } = challengesFor(track);
    for (const zone of zones) {
      const strip = paintedStrip(actors, track, zone.start, zone.offset, zone.width);
      patterns.add(strip.material.fragmentShader);
      player.laps.length = zone.lap;
      player.distance = track.length * zone.lap + zone.start;
      draw(player, 2, 1);
      assert.ok(strip.visible);
      const pos = strip.geometry.attributes.position;
      const end = new Vector3().fromBufferAttribute(pos, pos.count - 1);
      const expected = roadPosition(track.at(zone.end), zone.offset + zone.width / 2);
      assert.ok(Math.hypot(end.x - expected.x, end.z - expected.z) < .002);
    }
    for (const gate of flights) {
      const p = track.at(gate.at);
      const center = roadPosition(p, gate.offset, gate.height);
      const ring = actors.children.find(node => node.position.distanceTo(center) < .001);
      const target = paintedStrip(actors, track, gate.landingStart, gate.landingOffset, gate.landingWidth);
      assert.ok(ring);
      const edge = roadPosition(p, gate.offset + gate.radius, gate.height);
      assert.ok(new Vector3(1, 0, 0).applyMatrix4(ring.matrix).distanceTo(edge) < .001);
      player.laps.length = 1 - gate.lap;
      player.distance = player.laps.length * track.length + gate.at;
      draw(player, 3, 1);
      assert.ok(!ring.visible && !target.visible);
      player.laps.length = gate.lap;
      player.distance = gate.lap * track.length + gate.at;
      draw(player, 4, .56);
      assert.ok(ring.visible && target.visible);
      player.distance += 1;
      draw(player, 4.1, .56);
      assert.ok(!ring.visible && target.visible);
      player.distance -= 1;
      player.pickupLap[gate.id] = gate.lap;
      draw(player, 5, .56);
      assert.ok(!ring.visible && target.visible);
      player.pickupLap[gate.id + 1] = gate.lap;
      draw(player, 6, .56);
      assert.ok(!target.visible);
    }
    disposeTree(actors);
  }
  assert.equal(patterns.size, CIRCUITS.length);
});

test("reduced motion freezes the road flow but the exit lanterns still light for a successful drift", () => {
  const track = tracks.find(t => t.circuit.id === "lantern")!;
  const zone = challengesFor(track).zones[0];
  const player = createDriver(0, 0, true);
  const actors = new Group();
  const draw = createChallengeArt(actors, track, true);
  const strip = paintedStrip(actors, track, zone.start, zone.offset, zone.width);
  player.distance = zone.end;
  const brightness = () => {
    let value = 0;
    actors.traverseVisible(node => {
      if (node instanceof Mesh && node.material instanceof MeshBasicMaterial) value += node.material.color.g;
    });
    return value;
  };
  draw(player, 12, 1);
  assert.equal(strip.material.uniforms.clock.value, 0);
  const before = brightness();
  player.pickupLap[zone.id] = zone.lap;
  draw(player, 13, 1);
  assert.ok(brightness() > before);
  disposeTree(actors);
});

test("distance culling bounds mobile work and shared buffers are released once on a track change", () => {
  for (const track of tracks) {
    const actors = new Group();
    const player = createDriver(0, 0, true);
    const draw = createChallengeArt(actors, track, false);
    const resources = new Set<BufferGeometry | Material>();
    actors.traverse(part => {
      if (!(part instanceof Mesh)) return;
      resources.add(part.geometry);
      resources.add(part.material);
      assert.ok(part.geometry.attributes.position.array.every(Number.isFinite));
    });
    for (let d = 0; d < track.length * 2; d += 35) {
      player.distance = d;
      player.laps.length = Math.floor(d / track.length);
      draw(player, d / 45, .56);
      let meshes = 0, triangles = 0;
      actors.traverseVisible(part => {
        if (!(part instanceof Mesh)) return;
        meshes++;
        triangles += part.geometry.index.count / 3;
      });
      assert.ok(meshes <= 8 && triangles < 5000, track.circuit.id);
    }
    for (const resource of resources) resource.addEventListener("dispose", () => assert.ok(resources.delete(resource)));
    disposeTree(actors);
    assert.equal(resources.size, 0);
  }
});
