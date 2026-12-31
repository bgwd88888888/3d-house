import assert from "node:assert/strict";
import { test } from "node:test";
import { Group } from "three";
import { challengesFor } from "../../lib/kart/challenges";
import { CIRCUITS } from "../../lib/kart/circuits";
import { courseCrossings, propOffset, roadFeel, surfaceAt } from "../../lib/kart/courseDriving";
import { courseHint } from "../../lib/kart/courseHints";
import { courseThemes, surfaces } from "../../lib/kart/courseThemes";
import { drive, DT, type Cue } from "../../lib/kart/drive";
import { createDriver, NEUTRAL } from "../../lib/kart/grid";
import { HELIX_START } from "../../lib/kart/helix";
import { ItemBattle } from "../../lib/kart/items";
import { createRoadProps } from "../../lib/kart/render/courseProps";
import { disposeTree } from "../../lib/kart/render/geometry";
import { courseLine } from "../../lib/kart/rivalStyle";
import { clamp, Track } from "../../lib/kart/track";

const tracks = CIRCUITS.map(c => new Track(c));
const gas = { ...NEUTRAL, gas: true };

test("all themed sections fit their lane on both laps and leave a clear alternative", () => {
  const kinds = new Set();
  for (const track of tracks) {
    const theme = courseThemes[track.circuit.id];
    const { zones, props } = challengesFor(track);
    kinds.add(theme.kind);
    assert.equal(zones.length, theme.lines.length * 2);
    assert.equal(props.length, theme.props.length * 2);
    for (const zone of zones) {
      const driver = createDriver(0, 0, true);
      driver.speed = 42;
      driver.laps.length = zone.lap;
      driver.offset = zone.offset;
      driver.distance = zone.lap * track.length + zone.start - 4;
      assert.equal(courseHint(track, driver), surfaces[theme.kind].tip);
      for (let d = zone.start + 1; d < zone.end; d += 5) {
        assert.ok(Math.abs(zone.offset) + zone.width / 2 <= track.at(d).width);
        assert.ok(!track.branchAt(d) && !track.gapAt(d));
        driver.distance = zone.lap * track.length + d;
        assert.equal(surfaceAt(track, driver), zone);
        assert.equal(roadFeel(track, driver), surfaces[theme.kind]);
      }
      driver.height = 1;
      assert.equal(surfaceAt(track, driver), undefined);
      driver.height = 0;
      driver.offset *= -1;
      assert.equal(surfaceAt(track, driver), undefined);
      const other = zones.find(z => z.id === zone.id && z.lap !== zone.lap);
      assert.ok(other && other.start !== zone.start);
    }
  }
  assert.equal(kinds.size, tracks.length);
});

test("real launch physics can earn both rewards on every marked jump on each lap", () => {
  for (const track of tracks) {
    const { flights } = challengesFor(track);
    assert.ok(flights.length >= 6);
    for (const gate of flights) {
      const driver = createDriver(0, 0, true);
      const events: Cue[] = [];
      const from = gate.lap * track.length + gate.launch;
      driver.distance = from - .05;
      driver.speed = 54;
      driver.laps.length = gate.lap;
      // Aim across the inner part of the ramp before it launches the kart.
      driver.offset = gate.launchOffset * .6 || gate.offset;
      driver.yaw = (gate.offset - (gate.launchOffset || gate.offset)) / 19;
      const label = track.circuit.id + " " + gate.id + " lap " + gate.lap;
      assert.match(courseHint(track, driver), gate.landingOffset < 0 ? /左/ : /右/, label);
      for (let i = 0; i < 300; i++) {
        const target = driver.distance < from + gate.at - gate.launch - 10 ? gate.offset : gate.landingOffset;
        const steer = (target - driver.offset) * .35 - driver.yaw * 3 + track.at(driver.distance + 6).bend * driver.speed * .85;
        drive(track, driver, { ...gas, steer: clamp(steer, -1, 1) }, 1, events, DT * i);
        if (!driver.height) break;
      }
      assert.deepEqual(events.filter(e => e === "hoop" || e === "bullseye"), ["hoop", "bullseye"], label);
      assert.ok(driver.doubleTime > .5 && driver.nitro >= .35, label);
      assert.equal(driver.pickupLap[gate.id], gate.lap);
      assert.equal(driver.pickupLap[gate.id + 1], gate.lap);
    }
  }
});

test("missed rings, unaided crossings and repeated passes cannot farm flight rewards", () => {
  const track = tracks[0], gate = challengesFor(track).flights[0];
  const driver = createDriver(0, 0, true), events: Cue[] = [];
  driver.height = gate.height - 1;
  driver.distance = gate.at + .1;
  driver.offset = gate.offset;
  const pass = () => courseCrossings(track, driver, gate.at - .1, true, 0, events);
  pass();
  driver.pickupLap[gate.source] = 0;
  driver.offset += gate.radius + .3;
  pass();
  assert.deepEqual(events, []);
  driver.offset = gate.offset;
  pass();
  pass();
  driver.height = 0;
  driver.distance = gate.landingStart + 1;
  driver.offset = gate.landingOffset;
  for (const airborne of [false, true, true]) courseCrossings(track, driver, driver.distance - .2, airborne, 0, events);
  assert.deepEqual(events, ["hoop", "bullseye"]);
});

test("rendered props use simulation time and allow dodging, breaking and a single impact per lap", () => {
  for (const track of tracks) {
    const actors = new Group();
    const draw = createRoadProps(actors, track);
    const { props } = challengesFor(track);
    assert.ok(props.some(prop => prop.moving && prop.lap === 1));
    for (const [i, prop] of props.entries()) {
      const time = 52.6;
      const driver = createDriver(0, 0, true), events: Cue[] = [];
      driver.speed = 50;
      driver.laps.length = prop.lap;
      driver.distance = track.length * prop.lap + prop.at - 4;
      draw(driver, time, .5);
      const node = actors.children[i];
      assert.ok(node.visible);
      const x = node.children[0].position.x;
      assert.equal(x, propOffset(prop, time));
      assert.match(courseHint(track, driver), prop.moving ? /避让/ : /青色/);
      driver.distance += 4.1;
      const pass = () => courseCrossings(track, driver, driver.distance - .2, false, time, events);
      driver.offset = -3 * prop.side;
      pass();
      assert.deepEqual(events, []);
      driver.offset = x;
      pass();
      pass();
      draw(driver, time, 1);
      assert.equal(node.visible, false);
      assert.equal(driver.speed, prop.moving ? 44 : 50);
      assert.deepEqual(events, [prop.moving ? "hazard" : "smash"]);
      if (prop.moving) {
        driver.boostTime = 1;
        driver.pickupLap[prop.id] = 0;
        pass();
        assert.equal(driver.nitro, .18);
        assert.deepEqual(events, ["hazard", "smash"]);
      }
    }
    disposeTree(actors);
  }
});

test("item rows leave space for challenges and experienced drivers can avoid moving hazards", () => {
  for (const track of tracks) {
    const driver = createDriver(5, 0, false);
    const { props, flights } = challengesFor(track);
    const { stations } = new ItemBattle(track, [driver]);
    for (const [i, at] of stations.entries()) {
      assert.ok(!i || at - stations[i - 1] > 50);
      assert.ok(props.every(prop => Math.abs(at - prop.at) >= 16));
      assert.ok(flights.every(gate => at < gate.launch || at > gate.landingEnd));
    }
    driver.laps.length = 1;
    driver.speed = 50;
    for (const prop of props.filter(p => p.moving)) {
      driver.distance = track.length + prop.at - 20;
      driver.boostTime = 0;
      assert.ok(courseLine(track, driver, 0, 2) * prop.side < -2);
      driver.boostTime = 1;
      assert.ok(courseLine(track, driver, 0, 2) * prop.side > 2);
    }
  }
});

test("drifting through lantern exits and crossing the magnetic bridge activate their local benefits", () => {
  const lantern = tracks.find(t => t.circuit.id === "lantern")!;
  const zone = challengesFor(lantern).zones[0];
  const driver = createDriver(0, 0, true), events: Cue[] = [];
  driver.speed = 40;
  driver.distance = zone.end + .1;
  driver.offset = zone.offset;
  for (const drift of [0, 1, 1]) {
    driver.drift = drift;
    courseCrossings(lantern, driver, zone.end - .1, false, 1, events);
  }
  assert.deepEqual(events, ["lantern"]);
  assert.equal(driver.nitro, .32);
  const orbit = tracks.find(t => t.circuit.id === "orbit")!;
  driver.distance = HELIX_START + .1;
  courseCrossings(orbit, driver, HELIX_START - .1, false, 1, events);
  assert.equal(roadFeel(orbit, driver), surfaces.magnet);
  assert.deepEqual(events, ["lantern", "helix"]);
});
