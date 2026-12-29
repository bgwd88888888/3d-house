import assert from "node:assert/strict";
import { test } from "node:test";
import { CIRCUITS } from "../../lib/kart/circuits";
import { DT, type Cue } from "../../lib/kart/drive";
import { KARTS, LAPS, NEUTRAL, POINTS, type Controls } from "../../lib/kart/grid";
import { SCHEMES } from "../../lib/kart/paint";
import { awardPoints, ghostDelta, Race, raceResult, sampleGhost } from "../../lib/kart/race";
import { loadKart, loadPaint, loadRacer, loadRecord, saveResult, storeKart, storePaint, storeRacer } from "../../lib/kart/records";
import { raceLine } from "../../lib/kart/rivals";
import { telemetry } from "../../lib/kart/telemetry";
import { angle, Track } from "../../lib/kart/track";

const tracks = CIRCUITS.map(circuit => new Track(circuit));
const gas = { ...NEUTRAL, gas: true };

function trial() {
  const race = new Race({ track: tracks[0], mode: "trial", level: 1, kart: 0 });
  step(race, NEUTRAL, 3);
  return race;
}

function step(race: Race, input: Controls, seconds: number) {
  for (let i = 0; i < Math.round(seconds / DT); i++) race.step(input);
}

function exitDrift() {
  const race = trial();
  race.player.speed = 30;
  step(race, { ...gas, steer: 1, drift: true }, 0.42);
  step(race, gas, DT);
  assert.ok(race.events.includes("mini"));
  assert.equal(telemetry(race, "").doubleWindow, 1);
  return race;
}

test("a centered drift tap grants one extra burst and can stack with nitro", () => {
  for (const boost of [false, true]) {
    const race = exitDrift();
    const car = race.player;
    car.nitro = 1;
    const duration = car.miniTime;
    step(race, { ...gas, boost, drift: true }, DT);
    assert.ok(race.events.includes(boost ? "nitroDouble" : "double"));
    assert.equal(car.nitro, boost ? 0 : 1);
    assert.equal(car.doubleWindow, 0);
    assert.ok(car.miniTime > duration && car.doubleTime > 0);
    assert.equal(telemetry(race, "").doubleBoost, true);
    const after = car.miniTime;
    step(race, gas, DT);
    step(race, { ...gas, drift: true }, DT);
    assert.ok(car.miniTime < after);
    race.resetCar();
    assert.equal(car.doubleTime, 0);
    assert.equal(telemetry(race, "").doubleBoost, false);
  }
});

test("braking, elapsed time and starting a new drift close the double boost window", () => {
  for (const action of ["brake", "wait", "steer"]) {
    const race = exitDrift();
    if (action === "wait") step(race, gas, 0.64);
    if (action === "brake") step(race, { ...gas, brake: true }, DT);
    step(race, { ...gas, steer: action === "steer" ? -1 : 0, drift: true }, DT);
    assert.equal(race.player.doubleWindow, 0);
    assert.equal(race.player.doubleTime, 0);
    assert.equal(race.player.drift, action === "steer" ? -1 : 0);
  }
});

test("twelve closed tracks are continuous and their features are reachable", () => {
  assert.equal(tracks.length, 12);
  for (const track of tracks) {
    assert.ok(track.length > 3500);
    assert.deepEqual(track.at(0), track.at(track.length));
    for (const [i, p] of track.samples.entries()) {
      const next = track.samples[(i + 1) % track.samples.length];
      assert.ok(Math.hypot(p.x - next.x, p.y - next.y, p.z - next.z) < 1.55);
      assert.ok(Math.abs(angle(p.heading - next.heading)) < 0.13);
      assert.ok(Math.abs(p.grade) < 0.23);
      assert.ok(Math.abs(p.bank) < 0.21);
    }
    for (const item of track.features) {
      assert.ok(item.radius + Math.abs(item.offset) < track.at(item.distance).width);
    }
  }
});

test("launch window rewards a late throttle press and starts timing at GO", () => {
  const race = new Race({ track: tracks[0], mode: "race", level: 1, kart: 0 });
  const distance = race.player.distance;
  step(race, NEUTRAL, 2.75);
  step(race, gas, 0.25);
  assert.equal(race.time, 0);
  assert.equal(race.player.distance, distance);
  assert.deepEqual(race.events, ["tick", "tick", "go", "launch"]);
  const held = new Race({ track: tracks[0], mode: "trial", level: 0, kart: 0 });
  step(held, gas, 3);
  assert.equal(held.player.miniTime, 0);
});

test("a late boost tap can launch auto-throttle, holding it from the start cannot", () => {
  for (const late of [true, false]) {
    const race = new Race({ track: tracks[0], mode: "trial", level: 1, kart: 0 });
    const press = { ...gas, boost: true };
    step(race, late ? gas : press, 2.8);
    step(race, press, 0.21);
    assert.equal(race.events.includes("launch"), late);
    assert.ok(!race.events.includes("empty"));
    assert.equal(race.player.boosts, 0);
  }
});

test("a late nitro tap chains once, without spending before expiry or surviving a reset", () => {
  for (const reset of [false, true]) {
    const race = trial();
    const car = race.player;
    car.nitro = 1;
    car.boostTime = 0.12;
    race.step({ ...gas, boost: true });
    assert.equal(car.nitro, 1);
    if (reset) race.resetCar();
    step(race, gas, 0.25);
    assert.equal(car.boosts, reset ? 0 : 1);
    assert.equal(car.nitro, reset ? 1 : 0);
  }
});

test("a fully charged drift rewards a longer mini boost", () => {
  const race = trial();
  const car = race.player;
  car.speed = 33;
  car.drift = 1;
  car.driftCharge = 0.8;
  race.step(gas);
  assert.equal(car.drifts, 1);
  assert.ok(car.miniTime >= 0.8);
  assert.ok(race.events.includes("superMini"));
});

test("nitro pressed too early is not spent later just because it stays held", () => {
  const race = trial();
  const car = race.player;
  car.nitro = 1;
  car.boostTime = 0.35;
  step(race, { ...gas, boost: true }, 0.5);
  assert.equal(car.boosts, 0);
  assert.equal(car.nitro, 1);
  race.step(gas);
  race.step({ ...gas, boost: true });
  assert.equal(car.boosts, 1);
});

test("drift charge, release boost and nitro spending respond to separate actions", () => {
  const race = trial();
  const car = race.player;
  car.speed = 28;
  step(race, { ...gas, steer: 1, drift: true }, 0.41);
  assert.ok(car.nitro > 0 && car.driftCharge >= 0.38);
  race.step(gas);
  assert.equal(car.drifts, 1);
  assert.ok(car.miniTime > 0);
  car.nitro = 2;
  step(race, { ...gas, boost: true }, 0.15);
  assert.equal(car.nitro, 1);
  assert.equal(car.boosts, 1);
  assert.ok(car.boostTime > 0);
});

test("wall contact costs speed and reset cannot create forward progress", () => {
  const race = trial();
  const car = race.player;
  car.speed = 40;
  car.yaw = -0.77;
  car.offset = -race.track.at(car.distance).width + 1.15;
  car.boostTime = 1;
  car.doubleTime = 0.4;
  race.step(gas);
  assert.ok(race.events.includes("wall"));
  assert.ok(car.speed < 30);
  assert.equal(car.boostTime, 0);
  assert.equal(car.doubleTime, 0);
  const before = car.distance;
  race.resetCar();
  assert.equal(car.distance, before);
  assert.equal(car.offset, 0);
  assert.equal(car.speed, 0);
});

test("cells cannot be farmed by reversing and tricks are rewarded at touchdown", () => {
  const race = trial();
  const car = race.player;
  const pass = (kind: "cell" | "jump") => {
    const feature = race.track.features.find(item => item.kind === kind)!;
    car.distance = feature.distance - 0.05;
    car.offset = feature.offset;
    car.speed = 28;
    race.step(gas);
  };
  pass("cell");
  pass("cell");
  assert.equal(car.nitro, 0.5);
  pass("jump");
  assert.ok(car.height > 0);
  race.step({ ...gas, drift: true });
  assert.equal(car.trick, true);
  step(race, gas, 0.92);
  assert.equal(car.height, 0);
  assert.ok(race.events.includes("land"));
});

test("turn assistance keeps the kart moving after missed corners without preventing impacts", () => {
  for (const track of tracks) {
    const race = new Race({ track, mode: "trial", level: 1, kart: 0 });
    const car = race.player;
    step(race, gas, 21);
    assert.ok(race.events.includes("wall") && car.distance > 500);
    assert.ok(car.speed > 10);
    assert.equal(telemetry(race, "").heading, track.at(car.distance).heading + car.yaw);
  }
});

test("the player holds the lane until physical contact with a slower kart", () => {
  const race = new Race({ track: tracks[0], mode: "race", level: 1, kart: 0 });
  step(race, NEUTRAL, 3);
  const car = race.player;
  car.distance = 12;
  car.speed = 45;
  const lane = car.offset;
  const rival = race.cars[1];
  rival.distance = 22;
  rival.offset = lane;
  step(race, gas, 0.14);
  assert.equal(car.offset, lane);
  assert.equal(car.yaw, 0);
  step(race, gas, 0.05);
  assert.ok(race.events.includes("bump"));
});

test("a full cup has eight entries, twelve scoring rounds and no duplicate finish events", () => {
  let scores = Array(8).fill(0);
  for (const [round, track] of tracks.entries()) {
    const kart = round % KARTS.length;
    const race = new Race({ track, kart, level: kart % 3, mode: "cup" });
    const cues = new Set<Cue>();
    while (!race.player.finish && race.time < LAPS * track.length / 30) {
      const { input } = raceLine(track, race.player, race.cars, kart % 3);
      race.step(input);
      race.events.forEach(event => cues.add(event));
      race.events.length = 0;
    }
    assert.ok(cues.has("lap") && cues.has("finish"));
    const result = raceResult(race);
    assert.equal(result.order.length, 8);
    assert.equal(result.order[result.place - 1].id, 0);
    const updated = awardPoints(result.order, scores);
    assert.equal(updated[0], scores[0] + POINTS[result.place - 1]);
    scores = updated;
    step(race, gas, 0.3);
    assert.equal(race.events.length, 0);
    assert.equal(race.player.finish, result.time);
  }
  assert.equal(scores.reduce((a, b) => a + b), tracks.length * POINTS.reduce((a, b) => a + b));
});

test("trial delta compares first passage times even if the ghost stopped or reversed", () => {
  const trace = [-50, -40, -40, -45, -30, 10].flatMap(distance => [distance, 0, 0, 0, 0]);
  assert.equal(ghostDelta(trace, -5, -1), undefined);
  assert.equal(ghostDelta(trace, -5, 0), 0);
  assert.equal(ghostDelta(trace, -4, 0.6), 0.5);
  assert.ok(Math.abs(ghostDelta(trace, -1, 0.2)! + 0.25) < 1e-6);
  assert.equal(ghostDelta(trace, 2, 0.6), undefined);
});

test("a replay crossing the backwards heading does not spin through a full turn", () => {
  const trace = [0, 0, 310, 0, 0, 0, 0, -310, 0, 0];
  assert.ok(Math.abs(sampleGhost(trace, 0.05)!.yaw - Math.PI) < 1e-8);
});

test("a dead heat is neutral at HUD precision and has a minimap marker", () => {
  const race = trial();
  const trace = [0, 0, 0, 0, 0, 40, 0, 0, 0, 0];
  race.player.distance = 2;
  for (const time of [0.047, 0.053]) {
    race.time = time;
    const stats = telemetry(race, "", trace);
    assert.equal(stats.delta, 0);
    assert.ok(stats.ghost && Number.isFinite(stats.ghost.x));
  }
  assert.equal(telemetry(race, "").delta, undefined);
});

test("the fastest replay is isolated per course and bad storage cannot break a race", () => {
  const original = Object.getOwnPropertyDescriptor(globalThis, "localStorage");
  const store = new Map<string, string>();
  try {
    Object.defineProperty(globalThis, "localStorage", { configurable: true, value: {
      getItem: (key: string) => store.get(key) ?? null,
      setItem: (key: string, value: string) => store.set(key, value),
    } });
    const race = trial();
    while (!race.player.finish && race.time < LAPS * race.track.length / 30) {
      race.step(raceLine(race.track, race.player, race.cars, 2).input);
    }
    const result = raceResult(race);
    assert.ok(result.time > 0);
    for (const version of ["v1", "v2"]) {
      store.set(`voltkart.${version}.bay.trial`, JSON.stringify({ lap: 29, time: 60, trace: [0, 0, 0, 0, 0] }));
    }
    assert.equal(loadRecord("bay", "trial"), undefined);
    assert.equal(loadRacer(), 0);
    assert.equal(loadKart(), 0);
    assert.equal(loadPaint(), 0);
    for (const index of SCHEMES.keys()) {
      assert.ok(storePaint(index));
      assert.equal(loadPaint(), index);
    }
    storeKart(4);
    assert.equal(loadKart(), 4);
    storeKart(KARTS.length - 1);
    storeRacer(2);
    assert.ok(saveResult("bay", "trial", result, race.trace).saved);
    assert.equal(loadRacer(), 2);
    assert.equal(loadKart(), KARTS.length - 1);
    const worse = saveResult("bay", "trial", { ...result, time: result.time + 1 }, []);
    assert.equal(worse.faster, false);
    const record = loadRecord("bay", "trial")!;
    assert.equal(record.lap, result.bestLap);
    assert.equal(JSON.stringify(record.trace), JSON.stringify(race.trace));
    assert.ok(sampleGhost(record.trace!, 2.5)!.distance > 1);
    assert.equal(loadRecord("metro", "trial"), undefined);
    assert.equal(loadRecord("bay", "race"), undefined);
    for (const k of store.keys()) store.set(k, "{");
    assert.equal(loadRacer(), 0);
    assert.equal(loadKart(), 0);
    assert.equal(loadPaint(), 0);
    assert.equal(loadRecord("bay", "trial"), undefined);
  } finally {
    if (original) Object.defineProperty(globalThis, "localStorage", original);
    else Reflect.deleteProperty(globalThis, "localStorage");
  }
});
