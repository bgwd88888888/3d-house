import assert from "node:assert/strict";
import { test } from "node:test";
import { CIRCUITS } from "../../lib/kart/circuits";
import { crests } from "../../lib/kart/crests";
import { KARTS, LAPS, NEUTRAL } from "../../lib/kart/grid";
import { Race } from "../../lib/kart/race";
import { raceLine } from "../../lib/kart/rivals";
import { SSS } from "../../lib/kart/series";
import { Track } from "../../lib/kart/track";

test("the garage offers every car in shortcut order with its own SSS kit", () => {
  assert.deepEqual(KARTS, SSS);
  assert.deepEqual(KARTS.map(spec => spec.name), ["曜凰", "霜穹", "蚀月", "帝麟", "赤隼", "冰刃", "雷暴"]);
  assert.deepEqual(KARTS.map(spec => spec.ports.length), [5, 4, 3, 6, 3, 4, 5]);
  assert.equal(new Set(KARTS.map(spec => crests[spec.id])).size, KARTS.length);
  assert.equal(new Set(KARTS.map(spec => spec.equipment)).size, KARTS.length);
  assert.equal(new Set(KARTS.map(spec => spec.model)).size, KARTS.length);
});

test("SSS models have separate, mirrored exhaust openings for every flame", () => {
  for (const spec of SSS) {
    for (const [k, [x, y, z, radius, reach]] of spec.ports.entries()) {
      assert.ok(radius > 0 && y > radius && z > 1.71 && reach > 0);
      assert.ok(spec.ports.some(([a, b, c, r, length]) =>
        a === -x && b === y && c === z && radius === r && length === reach));
      for (const [a, b, , r] of spec.ports.slice(k + 1)) {
        assert.ok(Math.hypot(x - a, y - b) >= radius + r, spec.name);
      }
    }
  }
});

test("every grid fields all seven editions and uses the selected nitro duration", () => {
  const track = new Track(CIRCUITS[0]);
  for (const [kart, spec] of SSS.entries()) {
    const race = new Race({ track, mode: "race", kart, level: 1 });
    assert.equal(race.cars.length, 8);
    assert.equal(race.player.model, kart);
    assert.deepEqual(new Set(race.cars.map(car => KARTS[car.model])), new Set(SSS));
    for (const car of race.cars.slice(0, SSS.length)) assert.equal(car.paint, KARTS[car.model].paint);
    while (race.time < 0) race.step(NEUTRAL);
    race.player.nitro = 1;
    race.step({ ...NEUTRAL, boost: true });
    assert.equal(race.player.boostTime, spec.nitro);
    assert.equal(race.player.nitro, 0);
  }
});

test("all SSS karts can drive both laps on every circuit", () => {
  for (const circuit of CIRCUITS) {
    const track = new Track(circuit);
    for (const [kart, spec] of SSS.entries()) {
      const race = new Race({ track, mode: "trial", level: 2, kart });
      const car = race.player;
      while (!car.finish && race.time < LAPS * track.length / 45) race.step(raceLine(track, car, race.cars, 2).input);
      assert.ok(car.finish > 0, spec.name + " " + circuit.name);
      assert.equal(car.laps.length, LAPS);
      assert.ok(car.peak >= spec.top);
      assert.ok(car.boosts > 0);
    }
  }
});

test("professional SSS rivals chain boosts and stay competitive over two long laps", () => {
  for (const circuit of CIRCUITS) {
    const track = new Track(circuit);
    const race = new Race({ track, mode: "race", level: 1, kart: KARTS.length - 1 });
    const rivals = race.cars.slice(1, SSS.length);
    let chained = false;
    while (!race.player.finish && race.time < LAPS * track.length / 45) {
      race.step(raceLine(track, race.player, race.cars, 1).input);
      if (rivals.some(car => car.doubleTime > 0)) chained = true;
    }
    assert.ok(race.player.finish && chained);
    assert.ok(rivals.some(car => car.distance >= 0.95 * LAPS * track.length), circuit.name);
  }
});
