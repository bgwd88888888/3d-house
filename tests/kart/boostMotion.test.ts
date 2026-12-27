import assert from "node:assert/strict";
import { test } from "node:test";
import { boostMotion, coast } from "../../lib/kart/render/boostMotion";

const cruising = { speed: 65, boostTime: 0, miniTime: 0, doubleTime: 0 };
const nitro = { ...cruising, boostTime: 1 };

test("mini, nitro and double boosts drive distinct lens strengths and decay on release", () => {
  const mini = boostMotion(coast, { ...cruising, miniTime: 1 }, 0.1, false);
  const full = boostMotion(coast, nitro, 0.1, false);
  const double = boostMotion(mini, { ...nitro, doubleTime: 0.5 }, 0.1, false);
  assert.ok(mini.blur > 0 && mini.blur < full.blur && full.blur < double.blur);
  assert.ok(double.blur <= 1 && double.zoom > mini.zoom);
  const exit = boostMotion(double, cruising, 0.1, false);
  assert.ok(exit.blur > 0 && exit.blur < double.blur);
  assert.ok(boostMotion(exit, cruising, 0.5, false).blur < 0.02);
});

test("lens responds to speed, settles after launch and respects reduced motion", () => {
  const slow = boostMotion(coast, { ...nitro, speed: 10 }, 0.1, false);
  const launch = boostMotion(coast, nitro, 0.1, false);
  let fast = coast;
  for (let i = 0; i < 12; i++) fast = boostMotion(fast, nitro, 1 / 120, false);
  assert.ok(Math.abs(fast.zoom - launch.zoom) < 1e-6);
  const sustained = boostMotion(launch, nitro, 1, false);
  const reduced = boostMotion(coast, nitro, 0.1, true);
  assert.ok(launch.blur > slow.blur && launch.zoom > sustained.zoom);
  assert.equal(reduced.blur, 0);
  assert.ok(reduced.zoom < launch.zoom);
});
