import assert from "node:assert/strict";
import { test } from "node:test";
import { RaceInput, readPad } from "../../lib/kart/input";

test("quick keyboard and touch taps survive until the next input sample", () => {
  const input = new RaceInput();
  input.key("KeyX", true);
  input.key("KeyX", false);
  input.key("Space", true);
  input.key("Space", false);
  input.press(2, "item");
  input.press(2);
  const first = input.read();
  assert.ok(first.boost && first.item && first.drift);
  input.consumeTaps();
  const second = input.read();
  assert.ok(!second.boost && !second.item && !second.drift);
  input.press(4, "drift");
  input.press(4);
  assert.ok(input.read().drift);
  input.clear();
  assert.ok(!input.read().drift);
});

test("multi-touch holds individual actions and brake overrides auto throttle", () => {
  const input = new RaceInput();
  input.auto = true;
  input.press(5, "left");
  input.press(2, "drift");
  input.press(3, "brake");
  assert.equal(input.read().gas, false);
  input.press(3);
  const next = input.read();
  assert.ok(next.gas && next.drift);
  assert.equal(next.steer, -1);
  input.clear();
  assert.equal(input.read().steer, 0);
});

test("standard gamepad has a neutral dead zone, analog steering and action bindings", () => {
  const pad = { axes: [0.12], buttons: Array.from({ length: 16 }, (_, index) => ({ pressed: [1, 3, 4, 7].includes(index) })) };
  assert.equal(readPad(pad).steer, 0);
  const next = readPad({ ...pad, axes: [-0.57] });
  assert.ok(Math.abs(next.steer + 0.5) < 0.001);
  assert.ok(next.gas && next.drift && next.item && next.rear);
});
