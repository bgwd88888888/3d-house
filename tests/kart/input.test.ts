import assert from "node:assert/strict";
import { test } from "node:test";
import { RaceInput, readPad } from "../../lib/kart/input";
import { defaultBindings } from "../../lib/kart/keyboard";
import { touchDirection } from "../../lib/kart/touch";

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

test("drift release and retap between frames reach the simulation as separate inputs", () => {
  for (const touch of [false, true]) {
    const input = new RaceInput();
    const toggle = (value: boolean) => touch ? input.press(1, value ? "drift" : undefined) : input.key("Space", value);
    toggle(true);
    assert.equal(input.read().drift, true);
    input.consumeTaps();
    toggle(false);
    toggle(true);
    toggle(false);
    assert.equal(input.read().drift, false);
    input.consumeTaps();
    assert.equal(input.read().drift, true);
    input.consumeTaps();
    assert.equal(input.read().drift, false);
  }
});

test("overlapping drift bindings hold one drift until both are released", () => {
  const input = new RaceInput();
  input.setBindings({ ...defaultBindings, drift: ["Shift", "Space"], boost: ["KeyX", ""] });
  input.key("ShiftLeft", true);
  input.consumeTaps();
  input.key("Space", true);
  input.key("ShiftLeft", false);
  assert.equal(input.read().drift, true);
  input.key("Space", false);
  assert.equal(input.read().drift, false);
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

test("sliding a steering thumb changes lock without dropping other touches", () => {
  const input = new RaceInput();
  input.press(1, "left", 0.25);
  input.press(2, "drift");
  assert.equal(input.read().steer, -0.25);
  input.press(1, "right", 0.63);
  assert.equal(input.read().steer, 0.63);
  assert.equal(input.read().drift, true);
  input.press(1);
  assert.equal(input.read().steer, 0);
});

test("one thumb can countersteer and center without releasing the other thumb's drift", () => {
  const input = new RaceInput();
  input.press(2, "drift");
  const pad = { left: 30, top: 250, width: 200, height: 80 };
  for (const [x, y, steer] of [[80, 287, -1], [126, 287, 0], [173, 266, 1], [55, 243, -1], [84, 180, 0], [270, 287, 0]]) {
    input.press(1, touchDirection(x, y, pad));
    assert.equal(input.read().steer, steer);
    assert.equal(input.read().drift, true);
    input.consumeTaps();
  }
  input.press(2);
  assert.equal(input.read().drift, false);
});

test("standard gamepad has a neutral dead zone, analog steering and action bindings", () => {
  const pad = { axes: [0.12], buttons: Array.from({ length: 16 }, (_, index) => ({ pressed: [1, 3, 4, 7].includes(index) })) };
  assert.equal(readPad(pad).steer, 0);
  const next = readPad({ ...pad, axes: [-0.57] });
  assert.ok(Math.abs(next.steer + 0.5) < 0.001);
  assert.ok(next.gas && next.drift && next.item && next.rear);
});

test("keyboard, bumper and a single sliding thumb trigger the independent mini spray", () => {
  const input = new RaceInput();
  input.key("KeyE", true);
  input.key("KeyE", false);
  assert.equal(input.read().mini, true);
  input.consumeTaps();
  assert.equal(input.read().mini, false);
  assert.ok(readPad({ axes: [], buttons: Array.from({ length: 6 }, (_, i) => ({ pressed: i === 5 })) }).mini);
  input.press(3, "right");
  input.press(4, "drift");
  input.consumeTaps();
  input.press(4, "boost");
  input.press(4, "mini");
  const state = input.read();
  assert.ok(state.mini && state.boost && !state.drift && state.steer === 1);
});
