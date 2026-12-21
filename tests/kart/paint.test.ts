import assert from "node:assert/strict";
import { test } from "node:test";
import { KARTS, createDriver } from "../../lib/kart/grid";
import { available, rewardFor, SCHEMES } from "../../lib/kart/paint";
import { awardPoints, cupOrder, Race } from "../../lib/kart/race";
import { Track } from "../../lib/kart/track";
import { CIRCUITS } from "../../lib/kart/circuits";

test("paint unlocks depend on the selected mode and only a completed championship awards gold", () => {
  const silver = 33;
  assert.equal(rewardFor("cup", 1, 31, silver, false), -1);
  assert.equal(rewardFor("cup", 2, 31, silver, true), -1);
  assert.equal(rewardFor("items", 4, 31, silver, true), -1);
  assert.equal(rewardFor("trial", 1, 34, silver, true), -1);
  const unlocked = [
    rewardFor("race", 1, 50, silver, true),
    rewardFor("trial", 1, 33, silver, true),
    rewardFor("items", 3, 50, silver, true),
    rewardFor("cup", 1, 50, silver, true),
  ];
  assert.equal(new Set(unlocked).size, 4);
  for (const index of unlocked) {
    assert.ok(!available(index, { active: 0, earned: [] }));
    assert.ok(available(index, { active: 0, earned: unlocked }));
    assert.ok(SCHEMES[index].task);
  }
});

test("championship tie break uses the last finish order, without modifying that order", () => {
  const order = [createDriver(2, 1, false), createDriver(0, 2, false), createDriver(1, 1, false)];
  const scores = awardPoints(order, [10, 12, 0]);
  assert.deepEqual(scores, [19, 19, 12]);
  assert.deepEqual(cupOrder(order, scores).map(car => car.id), [0, 1, 2]);
  assert.deepEqual(order.map(car => car.id), [2, 0, 1]);
});

test("paint selection is cosmetic across all three karts", () => {
  const track = new Track(CIRCUITS[2]);
  for (const [kart, spec] of KARTS.entries()) {
    const race = new Race({ track, kart, level: 1, mode: "trial", scheme: 2 });
    assert.equal(race.player.paint, SCHEMES[2].paint);
    assert.equal(KARTS[race.player.model], spec);
    const stock = new Race({ track, kart, level: 1, mode: "trial" });
    assert.equal(stock.player.paint, spec.paint);
  }
});
