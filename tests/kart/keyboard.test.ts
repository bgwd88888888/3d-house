import assert from "node:assert/strict";
import { test } from "node:test";
import { RaceInput } from "../../lib/kart/input";
import { changeBinding, defaultBindings, keyCode, keyHint, parseBindings } from "../../lib/kart/keyboard";
import { loadBindings, storeBindings } from "../../lib/kart/records";

test("WASD, Space and both Shift keys can be held together, X remains a backup", () => {
  const input = new RaceInput();
  for (const code of ["KeyW", "KeyA", "Space", "ShiftLeft", "ShiftRight"]) input.key(code, true);
  const state = input.read();
  assert.ok(state.gas && state.steer === -1 && state.drift && state.boost);
  input.consumeTaps();
  input.key("ShiftLeft", false);
  assert.ok(input.read().boost);
  input.key("ShiftRight", false);
  assert.ok(input.read().drift && !input.read().boost);
  input.key("Space", false);
  input.key("KeyX", true);
  assert.ok(!input.read().drift && input.read().boost);
  assert.equal(keyHint(defaultBindings, "drift", true), "空格");
  assert.equal(keyHint(defaultBindings, "boost", true), "Shift / X");
});

test("a conflict proposes an immutable swap, even within one action", () => {
  const { next, conflict } = changeBinding(defaultBindings, { action: "drift", index: 0 }, keyCode("ShiftRight"));
  assert.deepEqual(conflict, { action: "boost", index: 0 });
  assert.deepEqual(defaultBindings.drift, ["Space", ""]);
  assert.deepEqual(next.drift, ["Shift", ""]);
  assert.deepEqual(next.boost, ["Space", "KeyX"]);
  const swapped = changeBinding(next, { action: "boost", index: 0 }, "KeyX");
  assert.deepEqual(swapped.next.boost, ["KeyX", "Space"]);
  assert.deepEqual(parseBindings(swapped.next), swapped.next);
});

test("an empty backup can take another backup but cannot remove a primary", () => {
  const slot = { action: "mini", index: 1 } as const;
  const blocked = changeBinding(defaultBindings, slot, "KeyW");
  assert.ok(blocked.error);
  assert.equal(blocked.next, defaultBindings);
  assert.ok(changeBinding(defaultBindings, { action: "mini", index: 0 }, "").error);
  const moved = changeBinding(defaultBindings, slot, "KeyZ");
  assert.deepEqual(moved.conflict, { action: "item", index: 1 });
  assert.equal(keyHint(moved.next, "item", true), "Q");
  assert.equal(keyHint(moved.next, "mini", true), "E / Z");
  assert.deepEqual(changeBinding(moved.next, slot, "").next.mini, ["KeyE", ""]);
});

test("rebinding clears old taps and holds, including camera and reset shortcuts in the mapping", () => {
  const input = new RaceInput();
  input.key("KeyW", true);
  input.key("Space", true);
  input.setBindings({
    ...defaultBindings, gas: ["KeyI", "ArrowUp"], drift: ["Control", ""],
    camera: ["KeyJ", "Numpad0"], reset: ["KeyK", "KeyC"],
  });
  assert.ok(!input.read().gas && !input.read().drift);
  for (const code of ["KeyW", "Space", "KeyR"]) assert.equal(input.key(code, true), undefined);
  assert.equal(input.key("KeyJ", true), "camera");
  assert.equal(input.key("Numpad0", true), "camera");
  assert.equal(input.key("KeyK", true), "reset");
  assert.equal(input.key("KeyC", true), "reset");
  input.key("ArrowUp", true);
  input.key("ControlRight", true);
  assert.ok(input.read().gas && input.read().drift);
});

test("unknown keys, reserved shortcuts and incomplete or conflicting records fall back safely", () => {
  for (const code of ["Enter", "Escape", "Tab", "KeyM", "KeyN", "KeyF", "KeyP", "F5", "MetaLeft", "toString"]) {
    assert.equal(keyCode(code), "");
    assert.ok(changeBinding(defaultBindings, { action: "rear", index: 0 }, code).error);
  }
  for (const drift of [undefined, [], ["KeyK"], ["", "KeyJ"], ["KeyW", ""], ["KeyP", ""], ["ShiftLeft", ""],
    ["KeyI", "KeyI"], ["KeyI", 1], ["KeyI", "", "KeyJ"]]) {
    assert.equal(parseBindings({ ...defaultBindings, drift }), defaultBindings);
  }
});

test("keyboard settings survive a reload and tolerate unavailable or malformed local storage", t => {
  const original = Object.getOwnPropertyDescriptor(globalThis, "localStorage");
  t.after(() => {
    if (original) Object.defineProperty(globalThis, "localStorage", original);
    else Reflect.deleteProperty(globalThis, "localStorage");
  });
  const values = new Map<string, string>();
  Object.defineProperty(globalThis, "localStorage", { configurable: true, value: {
    getItem: (key: string) => values.get(key) ?? null,
    setItem: (key: string, value: string) => values.set(key, value),
  } });
  assert.equal(loadBindings(), defaultBindings);
  const { next } = changeBinding(defaultBindings, { action: "drift", index: 0 }, "KeyJ");
  assert.ok(storeBindings(next));
  assert.deepEqual(loadBindings(), next);
  values.set("voltkart.v1.bindings", "{");
  assert.equal(loadBindings(), defaultBindings);
  Object.defineProperty(globalThis, "localStorage", { configurable: true, get() { throw new Error("blocked"); } });
  assert.equal(storeBindings(next), false);
  assert.equal(loadBindings(), defaultBindings);
});
