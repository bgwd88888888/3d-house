import assert from "node:assert/strict";
import { test } from "node:test";
import { CIRCUITS } from "../../lib/kart/circuits";
import { drive, DT, type Cue } from "../../lib/kart/drive";
import { createDriver, KARTS, NEUTRAL, type Controls } from "../../lib/kart/grid";
import { steeringModes } from "../../lib/kart/settings";
import { angle, Track } from "../../lib/kart/track";

const tracks = CIRCUITS.map(circuit => new Track(circuit));
const straight = new Track(CIRCUITS[0]);
straight.at = distance => ({ x: 0, y: 0, z: -distance, width: 9.6, heading: 0, grade: 0, bend: 0, bank: 0 });

function run(track: Track, distance: number, kart = 6, speed = 54) {
  const car = { ...createDriver(0, kart, true), distance, speed };
  const events: Cue[] = [];
  function hold(seconds: number, controls: Partial<Controls> = {}) {
    const input = { ...NEUTRAL, gas: true, ...controls };
    for (let i = 0; i < Math.round(seconds / DT); i++) drive(track, car, input, 1, events);
  }
  return { car, events, hold };
}

test("a short steering tap trims the line and recentres at every sensitivity", () => {
  const offsets = steeringModes.map(({ gain }) => {
    const { car, hold } = run(straight, 0, 6, 55);
    hold(0.12, { steer: 1, sensitivity: gain });
    hold(0.45);
    assert.ok(Math.abs(car.wheel) < 0.01 && Math.abs(car.yaw) < 0.02);
    return car.offset;
  });
  assert.ok(0.3 < offsets[0] && offsets[0] < offsets[1] && offsets[1] < offsets[2]);
  assert.ok(offsets[1] < 1);
});

test("every kart can charge and release either boost by unwinding on the first bend", () => {
  for (const [i, track] of tracks.entries()) {
    const steer = [1, 4, 7, 9].includes(i) ? -1 : 1;
    for (const kart of KARTS.keys()) {
      for (const full of [false, true]) {
        const { car, events, hold } = run(track, [75, 84, full ? 143 : 98, 120, 120, 120, 127, 128, 145, 121, 123, 130][i], kart);
        const turn = full ? [0.32, 0.35, 0.46, 0.42, 0.42, 0.37, 0.42, 0.42, 0.44, 0.42, 0.37, 0.42][i] : 0.32;
        hold(turn, { steer, drift: true });
        assert.ok(car.slide * steer > 0.7);
        hold((full ? 0.98 : 0.54) - turn, { drift: true });
        assert.ok(Math.abs(car.yaw) < 0.25);
        hold(0.48);
        assert.equal(car.hits, 0, `${track.circuit.id} / ${KARTS[kart].name} / ${turn}s`);
        assert.ok(events.includes(full ? "superMini" : "mini"));
        assert.ok(Math.abs(car.slide) < 0.02);
      }
    }
  }
});

test("unwinding a drift widens the turn and countersteering catches the slide without losing charge", () => {
  const [tight, wide, caught] = [1, 0, -1].map(steer => {
    const { car, hold } = run(tracks[0], 82);
    hold(0.38, { steer: 1, drift: true });
    const charge = car.driftCharge;
    hold(0.2, { steer, drift: true });
    assert.ok(car.driftCharge > charge);
    return car;
  });
  assert.ok(tight.offset > wide.offset && wide.offset > caught.offset);
  assert.ok(tight.slide > wide.slide && wide.slide > caught.slide);
  assert.ok(tight.yaw > wide.yaw && wide.yaw > caught.yaw && caught.wheel < 0);
});

test("a driver can drift every square corner with a timed turn and no wall contact", () => {
  // Signed apex distances in metres, negative for left turns.
  const corners = [[-580, 1203, 3387, 3499], [1189, -2085, -2203, 3487], [-2791, -2902, -3721, 3816, -3924],
    [738, -1003, 3128], [2083, -3961], [2100, -2371, 2704, 3985],
    [5458, -8010], [3617], [-979, -2038], [-8452, -9414], [3065, -7006], [827, 8176]];
  for (const [i, track] of tracks.entries()) {
    for (const apex of corners[i]) {
      const d = Math.abs(apex), steer = Math.sign(apex);
      const turn = angle(track.at(d + 27).heading - track.at(d - 27).heading);
      assert.ok(Math.abs(turn * steer - Math.PI / 2) < 0.09);
      for (const kart of KARTS.keys()) {
        const { car, hold } = run(track, d - 23, kart, 48);
        hold(0.76, { steer, drift: true });
        hold(0.07, { drift: true });
        // Sample the exit used above. Faster cars reach the next bend within 0.42 s.
        let exitYaw: number | undefined;
        for (let tick = 0; tick < Math.round(0.42 / DT); tick++) {
          hold(DT);
          if (car.distance > d + 27) exitYaw ??= car.yaw;
        }
        const label = `${KARTS[kart].name} / ${track.circuit.id} / ${d}m`;
        assert.equal(car.hits, 0, label);
        assert.ok(exitYaw !== undefined && Math.abs(exitYaw) < 0.2, label);
      }
    }
  }
});

test("an early drift or a long hold still earns an exit boost through the canyon pinch", () => {
  for (const kart of KARTS.keys()) {
    for (const [lead, duration] of [[35, 0.82], [23, 1.12]]) {
      const { car, events, hold } = run(tracks[1], 2085 - lead, kart, 48);
      hold(duration, { steer: -1, drift: true });
      hold(0.46);
      assert.equal(car.hits, 0, KARTS[kart].name);
      assert.ok(events.includes("superMini") && car.miniTime > 0);
    }
  }
});

test("hitting either wall costs speed and deflects the kart back into the lane", () => {
  for (const side of [-1, 1]) {
    const { car, hold } = run(straight, 0);
    car.offset = side * 7;
    car.yaw = side * 0.83;
    hold(0.12);
    const { distance, offset } = car;
    assert.equal(car.hits, 1);
    assert.ok(car.speed > 0 && car.speed < 40 && car.yaw * side < 0);
    hold(0.4);
    assert.ok(car.distance > distance && Math.abs(car.offset) < Math.abs(offset));
  }
});

test("a wall still penalises oversteering and blocks immediate drift re-entry", () => {
  const { car, events, hold } = run(straight, 0);
  car.offset = 8.45;
  car.yaw = 0.15;
  hold(0.14, { steer: 1, drift: true });
  assert.ok(events.includes("wall") && car.speed < 40);
  assert.equal(car.drift, 0);
  assert.equal(car.driftCharge, 0);
});

test("a shallow scrape retains the drift and active nitro with one short feedback cue", () => {
  for (const side of [-1, 1]) {
    const { car, hold, events } = run(straight, 0);
    car.offset = side * 8.455;
    car.yaw = side * 0.052;
    car.boostTime = 1;
    car.drift = side;
    car.driftCharge = 0.39;
    hold(DT, { drift: true, steer: side });
    assert.deepEqual(events, ["scrape"]);
    assert.ok(car.boostTime && car.drift && car.speed > 51 && car.hits === 0);
    assert.ok(car.yaw * side < 0);
  }
});

test("stronger predictive steering leaves more room for a drift near the barrier", () => {
  const lines = [0.26, 1, 1.55].map(assist => {
    const { car, hold } = run(straight, 0);
    Object.assign(car, { speed: 58, yaw: 0.135, offset: 5.3, drift: 1, driftTime: 0.42, wheel: 1, slide: 0.76 });
    hold(0.19, { drift: true, steer: 1, assist });
    assert.equal(car.hits, 0);
    return car.offset;
  });
  assert.ok(lines[2] < lines[1] && lines[1] < lines[0]);
});

test("buffered spray accepts a slightly early tap or recenter but never auto-repeats", () => {
  for (const dedicated of [false, true]) {
    const { car, hold, events } = run(straight, 0, 0, 32);
    hold(0.42, { drift: true, steer: 1 });
    if (dedicated) {
      hold(0.07, { drift: true, steer: 1, mini: true });
      hold(0.05, { mini: true, steer: 1 });
    } else {
      hold(0.04, { steer: 1 });
      hold(0.04, { drift: true, steer: 1 });
      hold(0.03);
    }
    assert.equal(car.doubleWindow, 0);
    assert.ok(car.doubleTime > 0);
    hold(0.89, { mini: true });
    assert.equal(events.filter(e => e === "double").length, 1);
  }
});

test("air and landing each have one independent mini boost, including an early landing input", () => {
  const { car, hold, events } = run(straight, 0);
  car.height = 2;
  car.vertical = 1;
  hold(0.09, { mini: true });
  hold(0.1);
  hold(0.03, { mini: true });
  hold(0.21);
  hold(0.24, { mini: true });
  assert.equal(car.height, 0);
  assert.deepEqual(events, ["airMini", "landingMini"]);
  assert.ok(car.miniTime > 0 && car.doubleTime > 0);
});

test("a clean inside line pays once on release, with a larger bonus close to the apex", () => {
  for (const [offset, cue, bonus] of [[0, "clean", 0.1], [-5.5, "apex", 0.18]] as const) {
    const { car, hold, events } = run(tracks[2], 2791 - 36, 0, 48);
    car.offset = offset;
    hold(1, { steer: -1, drift: true });
    const before = car.nitro;
    hold(0.04);
    assert.equal(events.filter(e => e === "clean" || e === "apex").length, 1);
    assert.ok(events.includes(cue) && events.includes("superMini"));
    assert.ok(Math.abs(car.nitro - before - bonus) < 1e-6);
    assert.equal(car.cleanArc + car.insideArc, 0);
    hold(DT, { mini: true });
    assert.ok(events.includes("double"));
  }
});

test("a scrape invalidates the whole line and driving straight cannot farm a corner bonus", () => {
  const runUp = run(tracks[2], 2791 - 36, 0, 48);
  runUp.hold(0.6, { drift: true, steer: -1 });
  runUp.car.scrape = 0.03;
  runUp.hold(0.4, { drift: true, steer: -1 });
  assert.equal(runUp.car.scrape, 0);
  runUp.hold(DT);
  const flat = run(straight, 0);
  flat.hold(0.78, { drift: true, steer: 1 });
  flat.hold(DT);
  for (const { events } of [flat, runUp]) {
    assert.ok(events.includes("superMini"));
    assert.ok(!events.includes("clean") && !events.includes("apex"));
  }
});

test("a short mobile drift gets outside-rail protection through the snow pass exit", () => {
  for (const model of KARTS.keys()) {
    const { car, hold, events } = run(tracks[4], 88, model, 52.8);
    hold(0.245, { drift: true, steer: -1 });
    hold(1.85);
    assert.equal(car.hits, 0, KARTS[model].name);
    assert.equal(car.recovery, 0);
    assert.ok(!events.includes("scrape") && !events.includes("mini"));
  }
  const manual = run(tracks[4], 88, 0, 52.8);
  manual.hold(0.245, { drift: true, steer: -1, assist: 0 });
  manual.hold(1.85, { assist: 0 });
  assert.ok(manual.events.includes("wall"));
});
