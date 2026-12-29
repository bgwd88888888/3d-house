import assert from "node:assert/strict";
import { test } from "node:test";
import { Group, InstancedMesh, Mesh, PerspectiveCamera } from "three";
import { createDriver, NEUTRAL } from "../../lib/kart/grid";
import { LiveDrive } from "../../lib/kart/online/liveDrive";
import type { Lineup, Lobby } from "../../lib/kart/online/protocol";
import { NO_PET, PETS } from "../../lib/kart/pets";
import { Race } from "../../lib/kart/race";
import { PetFlight } from "../../lib/kart/render/pets/flight";
import { trackAt } from "../../lib/kart/tracks";
import { parseCommand } from "../../scripts/kart-server/commands";
import { KartRoom, type Peer } from "../../scripts/kart-server/room";

const driver = { name: "青", kart: 1, scheme: 2, racer: 0 };

test("join accepts six companions, explicit opt-out and older clients only", () => {
  const join = (pet?: unknown) => parseCommand(JSON.stringify({ type: "join", driver: { ...driver, pet } }));
  for (const pet of [undefined, NO_PET, ...PETS.keys()]) {
    assert.deepEqual(join(pet), { type: "join", driver: { ...driver, pet: pet ?? NO_PET } });
  }
  for (const pet of [-1, NO_PET + 1, 0.1, "0", null, true, {}, []]) assert.equal(join(pet), undefined);
});

test("a takeover only removes the departed driver's pet and nameplate, preserving the original lineup", () => {
  const room = new KartRoom();
  const picks = [2, NO_PET, 0];
  let lobby: Lobby | undefined;
  let lineup: Lineup | undefined;
  const peers: Peer[] = picks.map(() => ({
    send(update) {
      if (update.type === "lobby") lobby = update;
      if (update.type === "load") lineup = update;
    },
    reject: message => assert.fail(message),
  }));
  peers.forEach((peer, i) => {
    room.receive(peer, { type: "join", driver: { ...driver, name: "车手" + i, pet: picks[i] } }, 0);
    if (i) room.receive(peer, { type: "ready", ready: true }, 0);
  });
  assert.deepEqual(lobby?.members.map(m => m.pet), picks);
  room.receive(peers[0], { type: "start" }, 0);
  assert.ok(lineup);
  assert.deepEqual(lineup.entrants.map(e => e.pet), picks);
  const race = new Race({ ...lineup, track: trackAt(0), mode: "race", kart: driver.kart });
  const live = new LiveDrive(() => {});
  live.takeOver(0);
  live.update(race, NEUTRAL, 1 / 60, 0);
  assert.deepEqual(race.entrants?.map(e => e.pet), [NO_PET, NO_PET, 0]);
  assert.deepEqual(race.entrants?.map(e => !!e.ai), [true, false, false]);
  assert.ok(lineup.entrants.every(entry => !("ai" in entry)));
  assert.deepEqual(lineup.entrants.map(e => e.pet), picks);
  assert.equal(race.player.id, 2);
});

test("remote companions animate in world space, leave the view and free their models", () => {
  const group = new Group(), road = new Group(), camera = new PerspectiveCamera(62, 2, 0.1, 100);
  const rival = createDriver(1, 0, false);
  const flight = new PetFlight(true);
  for (const pet of PETS.keys()) {
    flight.select(pet, false);
    flight.attach(group, true);
    const root = group.children[0];
    let triangles = 0;
    root.traverse(part => {
      assert.ok(!(part instanceof InstancedMesh));
      if (part instanceof Mesh) triangles += part.geometry.index.count / 3;
    });
    assert.ok(triangles > 0 && triangles < 9000);
    const follow = () => flight.follow(road, rival, 1 / 60, 9, 1, camera, false, false, 30);
    road.position.set(0, 0, -12);
    follow();
    assert.ok(root.visible);
    const pose = root.children.map(node => node.quaternion.toArray());
    road.position.x = 16;
    follow();
    assert.ok(root.position.x > 13, "a passing companion must not snap to the viewer's screen edge");
    assert.notDeepEqual(root.children.map(node => node.quaternion.toArray()), pose);
    for (const z of [1, -2, -40]) {
      road.position.set(0, 0, z);
      follow();
      assert.equal(root.visible, false);
    }
    flight.dispose();
    assert.equal(group.children.length, 0);
    assert.equal(root.children.length, 0);
  }
});
