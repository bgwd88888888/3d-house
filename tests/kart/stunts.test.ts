import assert from "node:assert/strict";
import { test } from "node:test";
import { CIRCUITS } from "../../lib/kart/circuits";
import { drive, type Cue } from "../../lib/kart/drive";
import { createDriver, KARTS, NEUTRAL } from "../../lib/kart/grid";
import { Race } from "../../lib/kart/race";
import { forkChoice } from "../../lib/kart/rivalStyle";
import { APPROACH, rampSurface, trickAngle } from "../../lib/kart/stunts";
import { Track } from "../../lib/kart/track";

const tracks = CIRCUITS.map(c => new Track(c));
const gas = { ...NEUTRAL, gas: true };

test("a banked launch requires taking its side, completes one rotation and rewards the landing once", () => {
  for (const track of tracks) {
    const ramps = track.stunts.filter(r => r.side);
    assert.ok(ramps.length > 0);
    for (const ramp of ramps) {
      const x = ramp.width * ramp.side * 0.67;
      assert.equal(rampSurface(ramp, ramp.at, -x).height, 0);
      assert.equal(rampSurface(ramp, ramp.at - APPROACH, x).height, 0);
      const surface = rampSurface(ramp, ramp.at, x);
      assert.ok(surface.height > 1.4 && surface.bank * ramp.side > 0);
      for (const side of [0, x]) {
        const car = createDriver(0, 0, true), events: Cue[] = [];
        car.speed = 53;
        car.offset = side;
        car.distance = ramp.at - 0.1;
        drive(track, car, gas, 1, events);
        if (!side) {
          assert.equal(car.height, 0);
          continue;
        }
        assert.equal(car.roll, ramp.side);
        assert.equal(events[0], "barrel");
        let previous = 0;
        for (let i = 0; car.height && i < 240; i++) {
          const spin = trickAngle(car.trickPhase);
          assert.ok(spin >= previous && spin - previous < 0.12);
          previous = spin;
          drive(track, car, gas, 1, events);
        }
        assert.equal(previous, Math.PI * 2);
        assert.equal(car.height, 0);
        assert.equal(car.roll, 0);
        assert.equal(events.filter(e => e === "land").length, 1);
      }
    }
  }
});

test("the powered deck clears the void even at walking speed with the brakes fully applied", () => {
  for (const [i, track] of tracks.entries()) {
    if (i >= 6) assert.ok(track.gaps.length >= 3);
    for (const [index, ramp] of track.stunts.entries()) {
      assert.ok(!index || track.stunts[index - 1].at + APPROACH + 110 < ramp.at);
      for (let d = -APPROACH; d < 106; d += 3) assert.ok(!track.inTunnel(ramp.at + d));
      if (!ramp.gap) continue;
      assert.ok(track.gapAt(ramp.at + ramp.gap / 2));
      assert.equal(track.gapAt(ramp.at + ramp.gap), undefined);
      for (const kart of KARTS.keys()) for (const speed of [2, 72]) {
        const car = createDriver(0, kart, true), events: Cue[] = [];
        car.distance = track.length + ramp.at - 0.01;
        car.speed = speed;
        drive(track, car, gas, 1, events);
        assert.equal(events[0], "leap");
        for (let k = 0; car.height && k < 240; k++) {
          drive(track, car, { ...NEUTRAL, brake: true, drift: k === 22, steer: kart % 3 - 1 }, 1, events);
        }
        assert.equal(car.height, 0);
        assert.ok(car.distance > track.length + ramp.at + ramp.gap && !track.gapAt(car.distance));
        assert.ok(events.includes("trick") && events.includes("land"));
        assert.equal(car.clearAt, 0);
      }
    }
  }
});

test("a reset over a gap returns to the approach and reversing cannot drive on the void", () => {
  const track = tracks[11], gap = track.gaps[0];
  const race = new Race({ track, mode: "trial", kart: 0, level: 1 });
  while (race.time < 0) race.step(NEUTRAL);
  const car = race.player;
  Object.assign(car, { distance: gap.at + 4, speed: 42, height: 3, airBoost: true, trick: true, roll: 1, trickPhase: 0.2 });
  race.resetCar();
  assert.ok(car.distance < gap.at - APPROACH);
  assert.ok(!car.trick && !car.airBoost && !car.height && !car.trickPhase);
  car.distance = gap.at + gap.gap + 0.01;
  car.speed = -8;
  for (let i = 0; i < 20; i++) race.step({ ...NEUTRAL, brake: true });
  assert.ok(car.distance >= gap.at + gap.gap);
});

test("master rivals use different routes and a crowded entrance can change the decision", () => {
  let reconsidered = 0;
  for (const track of tracks.filter(t => t.cut)) {
    const { cars } = new Race({ track, mode: "race", kart: 4, level: 2 });
    const choices = cars.slice(1).map(c => forkChoice(track, c, [cars[0]], 2));
    assert.ok(choices.some(Boolean) && choices.includes(false));
    assert.ok(cars.every(c => !forkChoice(track, c, cars, 0)));
    for (const car of cars.slice(1)) {
      const others = [1, 2].map(i => ({ ...car, distance: car.distance + 5 * i, offset: 3 * track.cut!.side }));
      if (forkChoice(track, car, [cars[0]], 2) && !forkChoice(track, car, [cars[0], ...others], 2)) reconsidered++;
    }
  }
  assert.ok(reconsidered > 0);
});
