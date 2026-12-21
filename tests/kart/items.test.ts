import assert from "node:assert/strict";
import { test } from "node:test";
import { CIRCUITS } from "../../lib/kart/circuits";
import { createDriver } from "../../lib/kart/grid";
import { ItemBattle } from "../../lib/kart/items";
import { Race } from "../../lib/kart/race";
import { Track } from "../../lib/kart/track";

const track = new Track(CIRCUITS[0]);
function duel() {
  const cars = [createDriver(0, 0, false), createDriver(1, 1, false)];
  cars[0].distance = 20;
  cars[1].distance = 25;
  cars[0].speed = cars[1].speed = 40;
  const battle = new ItemBattle(track, cars);
  return { cars, battle };
}

test("only item races enable capsules", () => {
  for (const mode of ["trial", "race", "cup", "items"] as const) {
    const race = new Race({ track, mode, kart: 0, level: 0 });
    assert.equal(Boolean(race.battle), mode === "items");
  }
});

test("a slot cannot be farmed from the same capsule row until the next lap", () => {
  const { battle, cars } = duel();
  cars[0].distance = battle.stations[0];
  cars[0].offset = 0;
  battle.step(1, false);
  assert.ok(battle.slots[0].item);
  battle.step(1.1, true);
  battle.step(1.2, false);
  assert.equal(battle.slots[0].item, undefined);
  cars[0].distance += track.length;
  battle.step(1.3, false);
  assert.ok(battle.slots[0].item);
});

test("the target receives a warning and can shield before impact", () => {
  const { battle, cars } = duel();
  cars[0].distance = 31;
  battle.slots[1].item = "seeker";
  battle.slots[0].item = "shield";
  battle.step(1, false);
  assert.ok(battle.incoming(0));
  assert.ok(battle.events.includes("incoming"));
  battle.step(1.25, true);
  battle.step(2.06, false);
  assert.ok(!battle.incoming(0));
  assert.ok(battle.events.includes("blocked"));
  assert.equal(cars[0].speed, 40);
  assert.equal(battle.slots[1].strikes, 0);
});

test("a hit cancels turbo, but a second attack cannot chain-stun the victim", () => {
  const { battle, cars } = duel();
  battle.slots[0].item = "seeker";
  cars[1].boostTime = 2;
  cars[1].queuedBoost = true;
  battle.step(1, true);
  battle.step(2.08, false);
  assert.equal(cars[1].boostTime, 0);
  assert.equal(cars[1].queuedBoost, false);
  const slowed = cars[1].speed;
  assert.ok(slowed < 21);
  battle.slots[0].item = "pulse";
  battle.step(2.1, true);
  assert.equal(cars[1].speed, slowed);
  assert.equal(battle.slots[0].strikes, 1);
});

test("seeker cannot consume a charge without a target and overdrive is edge-triggered", () => {
  const { battle, cars } = duel();
  cars[0].distance = 27;
  battle.slots[0].item = "seeker";
  battle.step(1, true);
  assert.equal(battle.slots[0].item, "seeker");
  assert.ok(battle.events.includes("noTarget"));
  battle.step(2.9, true);
  assert.equal(battle.slots[0].item, "overdrive");
  assert.equal(cars[0].boostTime, 0);
  battle.step(3, false);
  battle.step(3.1, true);
  assert.equal(cars[0].boostTime, 2);
});
