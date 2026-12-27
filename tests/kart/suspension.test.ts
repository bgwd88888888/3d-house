import assert from "node:assert/strict";
import { test } from "node:test";
import { rest, suspension, wingLoad } from "../../lib/kart/render/suspension";

const drive = { speed: 48, height: 0, wheel: 0, slide: 0, braking: false };

test("the sprung body lifts on acceleration, dives under braking and rolls to the outside", () => {
  const launch = suspension({ ...rest, speed: 47 }, drive, 1/30);
  const turn = suspension(launch, { ...drive, wheel: 1, slide: 1 }, 0.16);
  const slow = suspension(turn, { ...drive, speed: 41, braking: true }, 0.2);
  assert.ok(launch.pitch > 0 && slow.pitch < 0);
  assert.ok(turn.roll > 0 && slow.roll < turn.roll);
  assert.ok(slow.brake > 0.86 && !turn.brake);
});

test("touchdown compresses, rebounds and settles equally at different frame rates", () => {
  const air = suspension(rest, { ...drive, height: 0.3 }, 0.1);
  const landing = suspension(air, drive, 0.01);
  const compression = suspension(landing, drive, 0.05);
  const rebound = suspension(compression, drive, 0.14);
  const settled = suspension(rebound, drive, 0.65);
  let fast = landing;
  for (let i = 0; i < 6; i++) fast = suspension(fast, drive, 1/120);
  assert.ok(compression.compression > 0.06 && rebound.compression < 0);
  assert.ok(Math.abs(compression.compression - fast.compression) < 1e-6);
  assert.ok(Math.abs(settled.compression) < 0.001);
});

test("the wing opens progressively with speed and handles drift, nitro and air braking", () => {
  assert.equal(wingLoad(0, 0, 0, 0), 0);
  const cruise = wingLoad(46, 0, 0, 0);
  assert.ok(cruise > 0 && cruise < wingLoad(65, 0, 0, 0));
  assert.ok(cruise < wingLoad(46, -1, 0, 0));
  assert.equal(wingLoad(40, 0, 0, 1), 1);
  assert.equal(wingLoad(70, 1, 1, 0), 1);
});
