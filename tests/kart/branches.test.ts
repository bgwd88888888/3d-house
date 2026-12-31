import assert from "node:assert/strict";
import { test } from "node:test";
import { CIRCUITS } from "../../lib/kart/circuits";
import { drive, DT, type Cue } from "../../lib/kart/drive";
import { createDriver, NEUTRAL } from "../../lib/kart/grid";
import { Race, sampleGhost } from "../../lib/kart/race";
import { raceLine } from "../../lib/kart/rivals";
import { canEnter } from "../../lib/kart/shortcut";
import { telemetry } from "../../lib/kart/telemetry";
import { angle, roadPosition, Track } from "../../lib/kart/track";

const tracks = CIRCUITS.map(circuit => new Track(circuit));

test("each circuit has a distinct extra branch with continuous banked joins and no ambiguous route bits", () => {
  const names = new Set<string>();
  for (const track of tracks) {
    assert.equal(track.cuts.length, track.circuit.cut ? 2 : 1);
    assert.equal(track.outline.cuts.length, track.cuts.length);
    const cut = track.cuts[track.cuts.length - 1];
    names.add(cut.name);
    assert.ok(cut.end - cut.start - cut.length > 50);
    if (track.circuit.cut) assert.ok(track.cuts[0].end + 200 < cut.gate);
    for (const d of [cut.start, cut.end]) {
      const main = track.at(d), branch = track.at(d, true);
      for (const offset of [-4, 0, 4]) {
        assert.ok(roadPosition(main, cut.shift + offset).distanceTo(roadPosition(branch, offset)) < 0.01);
      }
      assert.ok(Math.abs(angle(main.heading - branch.heading)) < 0.001);
      assert.ok(Math.abs(main.grade - branch.grade) < 0.012);
    }
    for (const p of cut.samples) {
      assert.ok(Math.abs(p.bend) < 0.04 && Math.abs(p.grade) < 0.25, cut.name);
    }
  }
  assert.equal(names.size, tracks.length);
});

test("a rival can enter, traverse and exit every new branch without hitting a wall on lap two", () => {
  for (const track of tracks) {
    const cut = track.cuts[track.cuts.length - 1];
    const car = createDriver(1, 3, true);
    car.model = 3;
    car.laps.push(100);
    car.distance = track.length + cut.start - 117;
    car.speed = 58;
    car.nitro = 1.12;
    const events: Cue[] = [];
    let elapsed = 0;
    while (car.distance < track.length + cut.end + 90 && elapsed < 20) {
      const before = roadPosition(track.at(car.distance, car.shortcut), car.offset);
      const ai = raceLine(track, car, [car], 2);
      drive(track, car, ai.input, ai.pace, events);
      const after = roadPosition(track.at(car.distance, car.shortcut), car.offset);
      assert.ok(after.distanceTo(before) < 1, cut.name);
      elapsed += DT;
    }
    assert.ok(elapsed < 20 && !car.shortcut && !car.hits, cut.name);
    assert.equal(events.filter(event => event === "shortcut").length, 1, cut.name);
  }
});

test("locked entries keep slow or first-lap drivers on the main road without a collision", () => {
  for (const track of tracks) {
    const cut = track.cuts[track.cuts.length - 1];
    if (!cut.speed && !cut.secondLap) continue;
    const race = new Race({ track, kart: 0, mode: "trial", level: 1 });
    const car = race.player;
    car.distance = cut.gate;
    car.speed = 28;
    const fork = telemetry(race, "").fork!;
    assert.equal(fork.name, cut.name);
    assert.ok(!fork.open && fork.requirement);
    const events: Cue[] = [];
    for (let i = 0; i < 900 && car.distance < cut.start; i++) {
      const before = car.offset;
      drive(track, car, { ...NEUTRAL, gas: true, steer: cut.side }, 0.45, events);
      assert.ok(Math.abs(car.offset - before) < 0.4, cut.name);
    }
    assert.ok(car.distance >= cut.start && !car.shortcut && !car.hits, cut.name);
    assert.ok(!events.includes("shortcut"));
  }
});

test("speed gates stay open after a boost expires and reset on the next lap", () => {
  for (const track of tracks) {
    const cut = track.cuts.find(c => c.speed);
    if (!cut) continue;
    const car = createDriver(0, 3, true);
    car.distance = cut.start - 45;
    car.speed = cut.speed / 3.6 + 1;
    drive(track, car, NEUTRAL, 1, []);
    car.speed = 20;
    assert.ok(canEnter(cut, car, track.length));
    car.distance += track.length;
    assert.ok(!canEnter(cut, car, track.length));
  }
});

test("replays use the correct lateral shift on both sides of a second fork", () => {
  for (const track of tracks) {
    const cut = track.cuts[track.cuts.length - 1];
    for (const gate of [cut.start, cut.end]) {
      const trace = [-1, 1].flatMap(offset => {
        const d = gate + offset;
        const branch = d > cut.start && d < cut.end;
        return [Math.round(d * 10), branch ? 10000 : Math.round(cut.shift * 100), 0, 0, 0];
      });
      for (const elapsed of [0.02, 0.08]) {
        const car = sampleGhost(trace, elapsed, track)!;
        assert.ok(Math.abs(car.offset - (car.shortcut ? 0 : cut.shift)) < 0.01, cut.name);
      }
    }
  }
});
