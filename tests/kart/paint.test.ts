import assert from "node:assert/strict";
import { test } from "node:test";
import { KARTS, createDriver } from "../../lib/kart/grid";
import { isSchemeIndex, SCHEMES } from "../../lib/kart/paint";
import { awardPoints, cupOrder, Race } from "../../lib/kart/race";
import { Track } from "../../lib/kart/track";
import { CIRCUITS } from "../../lib/kart/circuits";

test("all paint schemes are selectable without race results", () => {
  for (const index of SCHEMES.keys()) assert.ok(isSchemeIndex(index));
  for (const index of [undefined, null, "1", -1, 0.5, SCHEMES.length]) assert.ok(!isSchemeIndex(index));
});

test("championship tie break uses the last finish order, without modifying that order", () => {
  const order = [createDriver(2, 1, false), createDriver(0, 2, false), createDriver(1, 1, false)];
  const scores = awardPoints(order, [10, 12, 0]);
  assert.deepEqual(scores, [19, 19, 12]);
  assert.deepEqual(cupOrder(order, scores).map(car => car.id), [0, 1, 2]);
  assert.deepEqual(order.map(car => car.id), [2, 0, 1]);
});

test("paint selection is cosmetic across all karts", () => {
  const track = new Track(CIRCUITS[2]);
  for (const [kart, spec] of KARTS.entries()) {
    for (const [scheme, colors] of SCHEMES.entries()) {
      const race = new Race({ track, kart, level: 1, mode: "trial", scheme });
      assert.equal(race.player.paint, scheme ? colors.paint : spec.paint);
      assert.equal(KARTS[race.player.model], spec);
    }
  }
});
