import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { fighters, poses } from "../../lib/duel/roster";
import { frames } from "../../lib/duel/render/frames";

test("each pose is within its transparent WebP atlas with a valid ground pivot", () => {
  for (const id of fighters.keys()) {
    const file = readFileSync("public" + poses(id));
    assert.equal(file.toString("ascii",12,16),"VP8X");
    assert.ok(file[20] & 16);
    const width = file.readUIntLE(24,3) + 1;
    const height = file.readUIntLE(27,3) + 1;
    assert.equal(frames[id].length,12);
    for (const [x,y,w,h,pivot] of frames[id]) {
      assert.ok(x >= 0 && x+w <= width && y >= 0 && y+h <= height);
      assert.ok(pivot > 0 && pivot < w);
    }
  }
});
