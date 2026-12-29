import assert from "node:assert/strict";
import { test } from "node:test";
import { CIRCUITS } from "../../lib/kart/circuits";
import { drive, DT, type Cue } from "../../lib/kart/drive";
import { createDriver, NEUTRAL } from "../../lib/kart/grid";
import { Race, sampleGhost } from "../../lib/kart/race";
import { draft, raceLine, resolveContacts } from "../../lib/kart/rivals";
import { telemetry } from "../../lib/kart/telemetry";
import { angle, roadPosition, Track } from "../../lib/kart/track";

const tracks = CIRCUITS.filter(c => c.cut).map(c => new Track(c));
const gas = { ...NEUTRAL, gas: true };

test("nine distinct shortcuts have tangent joins and physically shorter two-way roads", () => {
  assert.equal(tracks.length, 9);
  for (const track of tracks) {
    const cut = track.cut!;
    assert.ok(cut.length > 400 && cut.end - cut.start - cut.length > 140);
    for (const d of [cut.start, cut.end]) {
      const trunk = track.at(d), branch = track.at(d, true);
      const center = roadPosition(trunk, cut.shift);
      assert.ok(center.distanceTo(roadPosition(branch)) < 0.01);
      assert.ok(Math.abs(angle(trunk.heading - branch.heading)) < 0.001);
      assert.ok(Math.abs(trunk.grade - branch.grade) < 0.012);
    }
    for (const [i, p] of cut.samples.entries()) {
      if (!i) continue;
      const prev = cut.samples[i - 1];
      const distance = roadPosition(p).distanceTo(roadPosition(prev));
      assert.ok(distance < 1.51 && distance > 1.47);
      assert.ok(Math.abs(angle(p.heading - prev.heading)) < 0.07);
      assert.ok(Math.abs(p.grade) < 0.28);
    }
  }
});

test("ordinary steering can select each fork on lap two, with continuous motion and correct replay", () => {
  for (const track of tracks) {
    const cut = track.cut!;
    const race = new Race({ track, kart: 3, level: 1, mode: "trial" });
    while (race.time < 0) race.step(NEUTRAL);
    const car = race.player;
    car.laps.push(110);
    car.distance = track.length + cut.start - 80;
    car.speed = 55;
    assert.equal(telemetry(race, "").fork?.side, cut.side);
    let previous = roadPosition(track.at(car.distance), car.offset);
    let entered = false;
    while (car.distance < track.length + cut.end + 95 && race.time < 32) {
      const input = car.distance < track.length + cut.start ?
        { ...gas, steer: car.distance < track.length + cut.start - 25 ? cut.side : 0 } :
        raceLine(track, car, race.cars, 1).input;
      race.step(input);
      if (car.shortcut) entered = true;
      const current = roadPosition(track.at(car.distance, car.shortcut), car.offset);
      assert.ok(current.distanceTo(previous) < 1.05, track.circuit.id + " broke continuity");
      previous = current;
    }
    assert.ok(entered && !car.shortcut && race.time < 32 && car.hits === 0);
    assert.equal(car.laps.length, 1);
    assert.equal(race.events.filter(cue => cue === "shortcut").length, 1);
    let onCut = false;
    let last;
    for (let i = 12; i * DT < race.time - 0.12; i++) {
      const sample = sampleGhost(race.trace, i * DT, track)!;
      if (sample.shortcut) onCut = true;
      const pos = roadPosition(track.at(sample.distance, sample.shortcut), sample.offset);
      if (last) assert.ok(pos.distanceTo(last) < 1.2);
      last = pos;
    }
    assert.ok(onCut);
  }
});

test("the central line stays on the main pass and the alternate route saves timed driving distance", () => {
  for (const track of tracks) {
    const cut = track.cut!;
    const times = [false, true].map(take => {
      const car = createDriver(0, 3, true);
      car.distance = cut.start - 0.25;
      car.speed = 57;
      car.offset = take ? cut.shift : 0;
      const events: Cue[] = [];
      drive(track, car, gas, 1, events);
      assert.equal(car.shortcut, take);
      let elapsed = DT;
      while (car.distance < cut.end && elapsed < 30) {
        drive(track, car, raceLine(track, car, [car], 1).input, 1, events);
        elapsed += DT;
      }
      assert.ok(elapsed < 30);
      return elapsed;
    });
    assert.ok(times[1] + 0.65 < times[0], track.circuit.id + " " + times.join("/"));
  }
});

test("reversing out and resetting on a shortcut do not skip parts of the course", () => {
  for (const track of tracks) {
    const cut = track.cut!;
    const race = new Race({ track, kart: 0, level: 1, mode: "trial" });
    while (race.time < 0) race.step(NEUTRAL);
    const car = race.player;
    car.shortcut = true;
    car.distance = cut.start + 0.03;
    race.resetCar();
    assert.ok(car.shortcut && car.distance === cut.start + 0.03);
    car.speed = -8;
    race.step({ ...NEUTRAL, brake: true });
    assert.ok(!car.shortcut && car.distance < cut.start && Math.abs(car.offset - cut.shift) < 0.01);
  }
});

test("separate roads isolate contact, drafting, pickups, pulse and missiles", () => {
  const track = tracks[0];
  const race = new Race({ track, kart: 0, level: 2, mode: "items" });
  const battle = race.battle!;
  const [a, b] = race.cars;
  const cut = track.cut!;
  a.shortcut = true;
  a.speed = 44;
  a.offset = b.offset = 0;
  a.distance = battle.stations.find(d => d > cut.start && d < cut.end)!;
  b.distance = a.distance + 1;
  resolveContacts([a, b], race.events);
  assert.deepEqual(race.events, []);
  b.distance += 7;
  draft(a, [a, b]);
  assert.equal(a.slipstream, 0);
  battle.step(4, false);
  assert.equal(battle.slots[0].item, undefined);
  battle.slots[0].item = "seeker";
  battle.step(4.1, true);
  assert.equal(battle.slots[0].missile, undefined);
  battle.step(4.2, false);
  battle.slots[0].item = "pulse";
  battle.step(4.3, true);
  assert.equal(battle.slots[0].strikes, 0);
});
