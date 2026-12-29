import assert from "node:assert/strict";
import { test } from "node:test";
import { keyBoxes, mirrorLayout, overlap, padKeys, parseLayouts, type PadSize } from "../../lib/kart/pad";
import { arrowPressure, slideKey, stickAxis } from "../../lib/kart/touch";

const landscape: PadSize = { width: 828, height: 292, orientation: "landscape" };

test("both hand presets retain left/right order, distinct hit regions and visible borders", () => {
  for (const [width, height] of [[304, 412], [374, 746], [464, 222], [552, 222], [624, 182], [828, 292], [752, 926]]) {
    const orientation = height + 98 > width + 16 ? "portrait" : "landscape";
    for (const size of [0, 1, 2]) {
      for (const leftHand of [false, true]) {
        const boxes = keyBoxes({ width, height, orientation }, size, { leftHand });
        assert.equal(overlap(boxes), false, width + " " + size);
        assert.ok(boxes.left.x < boxes.right.x);
        assert.equal(boxes.drift.x < width / 2, leftHand);
        for (const key of padKeys) {
          const box = boxes[key];
          assert.ok(box.width >= 46 && box.height >= 46);
          assert.ok(box.x >= box.width / 2 && box.x + box.width / 2 <= width + 0.01);
          assert.ok(box.y >= box.height / 2 && box.y + box.height / 2 <= height + 0.01);
        }
      }
    }
  }
});

test("edited key positions steer, center and pass from drift to nitro to mini", () => {
  const boxes = keyBoxes(landscape, 1, {
    keys: { left: { y: 0.42 }, right: { y: 0.76 }, mini: { x: 0.61, y: 0.33, scale: 1.1, alpha: 0.5 } },
  });
  const { left, right, boost, mini } = boxes;
  assert.equal(mini.opacity, 0.5);
  assert.equal(slideKey("right", "right", left.x, left.y, boxes), "left");
  assert.equal(slideKey("left", "left", (left.x + right.x) / 2, (left.y + right.y) / 2, boxes), undefined);
  assert.equal(slideKey("drift", "drift", boost.x, boost.y, boxes), "boost");
  assert.equal(slideKey("drift", "boost", mini.x, mini.y, boxes), "mini");
  assert.equal(slideKey("brake", "brake", mini.x, mini.y, boxes), "brake");
  assert.ok(overlap(keyBoxes(landscape, 1, { keys: { mini: { x: boost.x / landscape.width, y: boost.y / landscape.height } } })));
});

test("analogue steering respects the neutral strip, full lock and both arrow layouts", () => {
  assert.equal(stickAxis(0.09), 0);
  assert.equal(stickAxis(1.5), 1);
  assert.equal(stickAxis(-1), -1);
  assert.equal(stickAxis(0.5), -stickAxis(-0.5));
  for (const leftHand of [true, false]) {
    const boxes = keyBoxes(landscape, 1, { leftHand });
    const { left, right } = boxes;
    assert.equal(arrowPressure(left.x, left.y, boxes), 1);
    const partial = arrowPressure((3 * left.x + right.x) / 4, left.y, boxes);
    assert.ok(partial > 0.25 && partial < 0.65);
    assert.equal(arrowPressure((left.x + right.x) / 2, left.y, boxes), 0);
  }
});

test("switching hands mirrors the saved positions without losing individual key settings", () => {
  const initial = { keys: { drift: { x: 0.75, y: 0.65, scale: 1.15, alpha: 0.55 }, left: { x: 0.125 } } };
  const flipped = mirrorLayout(initial);
  assert.equal(flipped.keys?.drift?.x, 0.25);
  assert.equal(flipped.keys?.right?.x, 0.875);
  assert.deepEqual(mirrorLayout(flipped).keys, initial.keys);
});

test("layout parsing limits each setting and ignores unknown or non-finite data", () => {
  const value = parseLayouts({ landscape: { leftHand: true, keys: {
    drift: { x: 0.6, y: Infinity, alpha: 0.03, scale: 2.4 }, other: { scale: 1.1 },
  } } });
  assert.deepEqual(value, { landscape: { leftHand: true, keys: { drift: { x: 0.6, alpha: 0.25, scale: 1.45 } } } });
  assert.deepEqual(parseLayouts(null), {});
});
