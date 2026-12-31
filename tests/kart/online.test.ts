import assert from "node:assert/strict";
import { test } from "node:test";
import { challengesFor } from "../../lib/kart/challenges";
import { propOffset } from "../../lib/kart/courseDriving";
import { DT } from "../../lib/kart/drive";
import { NEUTRAL } from "../../lib/kart/grid";
import { invitation, readInvitation } from "../../lib/kart/online/invite";
import { LiveDrive } from "../../lib/kart/online/liveDrive";
import type { Command, Update } from "../../lib/kart/online/protocol";
import { Race } from "../../lib/kart/race";
import { telemetry } from "../../lib/kart/telemetry";
import { parseCommand } from "../../scripts/kart-server/commands";
import { Match } from "../../scripts/kart-server/match";
import { KartRoom, type Peer } from "../../scripts/kart-server/room";

const course = { track: 0, level: 1 };
const entrants = [
  { name: "春", kart: 0, racer: 1, scheme: 2 },
  { name: "夏", kart: 2, racer: 0, scheme: 1 },
];
const gas = { ...NEUTRAL, gas: true };

function peer() {
  const messages: Update[] = [];
  let error = "";
  const client: Peer = { send: message => messages.push(structuredClone(message)), reject: message => { error = message; } };
  return { client, messages, last: () => messages.at(-1), error: () => error };
}

test("invites use the current tunnel or an explicitly supplied game site, keeping the room secret in the fragment", () => {
  const key = "aB_1".repeat(8);
  const origin = "https://jade-kart-test.trycloudflare.com";
  for (const site of [undefined, "https://kart.example.com/"]) {
    const link = invitation(origin, key, site);
    assert.equal(new URL(link).origin, site ? new URL(site).origin : origin);
    assert.equal(new URL(link).search.includes(key), false);
    const parsed = readInvitation(link);
    assert.equal(parsed?.socket, "wss://jade-kart-test.trycloudflare.com/room");
    assert.equal(parsed?.protocol, "kart." + key);
  }
  const local = invitation("http://127.0.0.1:8787", key);
  assert.equal(readInvitation(local)?.socket, "ws://127.0.0.1:8787/room");
  for (const host of ["localhost", "127.0.0.1", "fake.trycloudflare.com.evil.test", "example.com/path", "bad@a.trycloudflare.com"]) {
    assert.equal(readInvitation("https://kart.example.com/?server=" + host + "#room=" + key), undefined);
  }
  assert.equal(readInvitation(origin), undefined);
});

test("untrusted input can only control driving, not set speed or finish time", () => {
  const command = { type: "input", seq: 1, controls: { ...gas, speed: 10000, finish: 1 } };
  const parsed = parseCommand(JSON.stringify(command));
  assert.ok(parsed?.type === "input");
  assert.ok(!("speed" in parsed.controls) && !("finish" in parsed.controls));
  for (const controls of [{ ...gas, steer: 1.2 }, { ...gas, assist: 0 }, { ...gas, sensitivity: "1" }, null]) {
    assert.equal(parseCommand(JSON.stringify({ ...command, controls })), undefined);
  }
  assert.equal(parseCommand("invalid"), undefined);
  assert.equal(parseCommand(JSON.stringify({ type: "course", course: { track: 12, level: 1 } })), undefined);
  assert.equal(parseCommand(JSON.stringify({ type: "join", driver: { ...entrants[0], kart: -1 } })), undefined);
});

test("lobby enforces eight seats, distinct names, host changes and readiness", () => {
  const room = new KartRoom();
  const people = Array.from({ length: 9 }, peer);
  function send(index: number, command: Command) { room.receive(people[index].client, command, 0); }
  for (const [i] of people.entries()) send(i, { type: "join", driver: { ...entrants[0], name: "R" + i } });
  assert.match(people[8].error(), /已满/);
  const count = people[0].messages.length;
  send(2, { type: "start" });
  send(2, { type: "course", course: { track: 5, level: 0 } });
  send(0, { type: "start" });
  assert.equal(people[0].messages.length, count);
  room.leave(people[0].client);
  const host = people[1].last();
  assert.ok(host?.type === "lobby" && host.slot === 0 && host.members.length === 7);
  send(8, { type: "join", driver: { ...entrants[0], name: "R2" } });
  assert.match(people[8].error(), /昵称/);
  send(2, { type: "ready", ready: true });
  send(1, { type: "course", course: { track: 5, level: 0 } });
  const update = people[2].last();
  assert.ok(update?.type === "lobby" && update.track === 5 && !update.members[1].ready);
});

test("load barrier, timeout, shared grid, AI takeover, results and rematch", () => {
  const room = new KartRoom();
  const people = [peer(), peer()];
  let now = 0;
  function send(index: number, command: Command) { room.receive(people[index].client, command, now); }
  entrants.forEach((driver, index) => send(index, { type: "join", driver }));
  function start() {
    send(1, { type: "ready", ready: true });
    send(0, { type: "start" });
    send(0, { type: "loaded" });
  }
  start();
  room.tick(now += 5000);
  assert.equal(people[0].last()?.type, "load");
  room.tick(now += 26000);
  assert.equal(people[1].last()?.type, "lobby");
  start();
  send(1, { type: "loaded" });
  for (let seq = 1; seq <= 40; seq++) {
    send(1, { type: "input", seq, controls: gas });
    room.tick(now += 100);
  }
  const [a, b] = people.map(p => p.last());
  assert.ok(a?.type === "frame" && b?.type === "frame");
  assert.equal(a.time, b.time);
  assert.deepEqual(a.cars, b.cars);
  assert.equal(b.player.id, 1);
  assert.ok(b.player.distance > a.player.distance);
  assert.equal(b.ack, 40);
  assert.equal(b.cars.length, 8);
  for (let i = 0; i < 1900 && people[0].last()?.type === "frame"; i++) room.tick(now += 200);
  const result = people[0].last();
  assert.ok(result?.type === "lobby" && result.results?.length === 8);
  assert.deepEqual(result.results, (people[1].last() as typeof result).results);
  start();
  send(1, { type: "loaded" });
  room.leave(people[0].client);
  for (let i = 0; i < 25; i++) room.tick(now += 200);
  const takenOver = people[1].last();
  assert.ok(takenOver?.type === "frame" && takenOver.cars[0].speed > 0 && takenOver.player.id === 1);
});

test("latency replay follows the host's moving obstacle clock and confirms the hit only once", () => {
  const match = new Match(course, entrants);
  while (match.race.time < 0) match.step();
  const { track, cars } = match.race;
  const local = new Race({ ...course, track, kart: entrants[1].kart, mode: "race", entrants, slot: 1 });
  const live = new LiveDrive(message => {
    if (message.type === "input") match.input(1, message);
  });
  const obstacle = challengesFor(track).props.find(p => p.moving)!;
  cars[1].laps = [1];
  cars[1].distance = track.length + obstacle.at - 1.5;
  cars[1].offset = propOffset(obstacle, DT * 5);
  cars[1].speed = 40;
  const receive = (now: number) => {
    live.receive(JSON.parse(JSON.stringify(match.frames()[1])));
    live.update(local, gas, 0, now);
  };
  receive(0);
  match.step();
  receive(180);
  assert.equal(local.player.pickupLap[obstacle.id], 1);
  assert.ok(!local.events.includes("hazard"));
  for (let tick = 0; tick < 4; tick++) match.step();
  assert.ok(Math.abs(local.time - match.race.time) < 1e-8);
  assert.equal(cars[1].pickupLap[obstacle.id], 1);
  assert.equal(local.player.speed, cars[1].speed);
  receive(215);
  match.step();
  receive(224);
  assert.equal(local.events.filter(cue => cue === "hazard").length, 1);
});

test("a non-host keeps their own car, controls and HUD and can finish after the host", () => {
  const match = new Match(course, entrants);
  const race = new Race({ ...course, track: match.race.track, kart: entrants[1].kart, mode: "race", entrants, slot: 1 });
  const live = new LiveDrive(message => {
    if (message.type === "input") match.input(1, message);
  });
  for (let n = 0; n < 270; n++) {
    match.step();
    match.step();
    if (n % 3 === 0) live.receive(JSON.parse(JSON.stringify(match.frames()[1])));
    live.update(race, gas, 1 / 60, n * 1000 / 60);
  }
  const hud = telemetry(race, "");
  assert.ok(race.player.speed > 0);
  assert.equal(race.player.model, entrants[1].kart);
  assert.equal(hud.order.find(driver => driver.self)?.name, entrants[1].name);
  assert.equal(hud.order.find(driver => driver.id === 0)?.name, entrants[0].name);
  const [first, second] = match.race.cars;
  for (const car of [first, second]) {
    car.laps = [1];
    car.distance = match.race.track.length * 2 - (car === first ? 0.01 : 0.6);
    car.speed = 40;
  }
  assert.equal(match.step(), false);
  assert.ok(first.finish && !second.finish);
  assert.equal(match.step(), true);
  assert.ok(second.finish > first.finish);
  assert.deepEqual(match.scores().slice(0, 2).map(s => s.name), entrants.map(p => p.name));
});
