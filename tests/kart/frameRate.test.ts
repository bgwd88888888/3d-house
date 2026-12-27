import assert from "node:assert/strict";
import { test } from "node:test";
import { FrameRate } from "../../lib/kart/frameRate";

test("FPS counts draws in real time including slow frames and ignores time spent paused", () => {
  const meter = new FrameRate();
  for (const hz of [30, 60, 120]) {
    assert.equal(meter.sample(0, true), undefined);
    const frames = hz * 0.6;
    for (let i = 1; i < frames; i++) assert.equal(meter.sample(i * 1000 / hz, false), undefined);
    assert.equal(meter.sample(600, false), hz);
    assert.equal(meter.sample(1600, false), 1);
    assert.equal(meter.sample(16000, true), undefined);
    for (let i = 1; i < 12; i++) meter.sample(16000 + i * 50, false);
    assert.equal(meter.sample(16600, false), 20);
  }
});
