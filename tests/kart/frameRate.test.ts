import assert from "node:assert/strict";
import { test } from "node:test";
import { frameDelta, FrameRate, RenderClock } from "../../lib/kart/frameRate";

test("the 60 FPS cap preserves slower displays and paces fractional refresh ratios", () => {
  for (const hz of [30, 50, 60, 72, 75, 90, 120, 144, 165, 240]) {
    const clock = new RenderClock();
    const meter = new FrameRate();
    const target = Math.min(60, hz);
    let count = 0;
    let seconds = 0;
    let last = 0;
    for (let i = 0; i <= hz * 10; i++) {
      const now = Math.round(i * 1000 / hz);
      const dt = clock.advance(now);
      if (dt === undefined) continue;
      if (i) {
        const gap = i - last;
        assert.ok(gap === Math.floor(hz / target) || gap === Math.ceil(hz / target), `${hz} Hz gap: ${gap}`);
        count++;
      }
      seconds += dt;
      last = i;
      const fps = meter.sample(now, dt === 0);
      if (fps !== undefined) assert.equal(fps, target);
    }
    assert.equal(count, target * 10);
    assert.ok(Math.abs(seconds - 10) < 1e-9);
  }
});

test("skipped draws preserve input and physics time and are never replayed after a stall", () => {
  const clock = new RenderClock();
  assert.equal(clock.advance(0), 0);
  assert.equal(clock.advance(8), undefined);
  assert.equal(frameDelta(8, 0), 0.008);
  assert.equal(frameDelta(17, 8), 0.009);
  assert.equal(clock.advance(17), 0.017);
  assert.equal(clock.advance(502), 0.15);
  assert.equal(clock.advance(510), undefined);
  assert.equal(clock.advance(519), 0.017);
  clock.reset();
  assert.equal(clock.advance(520), 0);
  assert.equal(clock.advance(528), undefined);
  clock.reset();
  assert.equal(clock.advance(30000), 0);
});

test("FPS counts draws in real time including slow frames and ignores time spent paused", () => {
  const meter = new FrameRate();
  for (const hz of [30, 60, 120]) {
    assert.equal(meter.sample(0, true), undefined);
    for (let i = 1; i < hz; i++) assert.equal(meter.sample(i * 1000 / hz, false), undefined);
    assert.equal(meter.sample(1000, false), hz);
    assert.equal(meter.sample(2000, false), 1);
    assert.equal(meter.sample(16000, true), undefined);
    for (let i = 1; i < 20; i++) meter.sample(16000 + i * 50, false);
    assert.equal(meter.sample(17000, false), 20);
  }
});
