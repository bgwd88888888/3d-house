import assert from "node:assert/strict";
import { test } from "node:test";
import { actions, binding, controls, DuelInput, neutral } from "../../lib/duel/input";
import { sides } from "../../lib/duel/roster";

test("all fourteen bindings are separate and mapped to the correct side", () => {
  for (const side of sides) {
    for (const action of actions) assert.deepEqual(binding(controls[side][action]), [side, action]);
  }
  assert.equal(binding("Escape"), undefined);
});

test("touch and keyboard hold independently, short taps survive one tick", () => {
  const pad = new DuelInput();
  pad.press("first",0,"right");
  pad.press("second",1,"guard");
  pad.press("KeyD",0,"right");
  pad.press("third",0,"skill");
  pad.release("third");
  assert.deepEqual(pad.sample(0,1), {...neutral(),move:1,skill:true});
  assert.deepEqual(pad.sample(1,1), {...neutral(),guard:true});
  pad.release("first");
  assert.deepEqual(pad.sample(0,2), {...neutral(),move:1});
  pad.clear();
  for (const side of sides) assert.deepEqual(pad.sample(side,3),neutral());
});

test("a dash needs two separate taps in the same direction within the window", () => {
  const pad = new DuelInput();
  pad.press("1",0,"right");
  assert.equal(pad.sample(0,10).dash,0);
  pad.press("1",0,"right");
  assert.equal(pad.sample(0,12).dash,0);
  pad.release("1");
  pad.press("1",0,"right");
  assert.equal(pad.sample(0,16).dash,1);
  pad.release("1");
  pad.press("1",0,"right");
  assert.equal(pad.sample(0,36).dash,0);
});
