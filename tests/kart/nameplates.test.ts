import assert from "node:assert/strict";
import { test } from "node:test";
import { freeBottom } from "../../lib/kart/render/nameplates";

test("a name stays above its own car unless a visible control or another name covers it", () => {
  const key = { left: 601, right: 688, top: 190, bottom: 277 };
  assert.equal(freeBottom(380, 440, 227, 26, [key]), 227);
  assert.equal(freeBottom(625, 675, 184, 26, [key]), 184);
  assert.equal(freeBottom(625, 675, 227, 26, [key]), 189);
});

test("a label raised above the touch pad clears names already placed above the buttons", () => {
  const name = { left: 520, right: 635, top: 149, bottom: 175 };
  const key = { left: 601, right: 688, top: 190, bottom: 277 };
  for (const occupied of [[key, name], [name, key]]) {
    assert.equal(freeBottom(620, 730, 227, 26, occupied), 148);
  }
});
