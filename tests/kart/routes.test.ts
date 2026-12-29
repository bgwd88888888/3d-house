import assert from "node:assert/strict";
import { test } from "node:test";
import { CIRCUITS } from "../../lib/kart/circuits";
import { angle, RAMP_LENGTH, Track } from "../../lib/kart/track";
import { upcomingTurns } from "../../lib/kart/turns";

const tracks = CIRCUITS.map(circuit => new Track(circuit));

test("each course meets its length, cornering and elevation targets", () => {
  for (const [i, track] of tracks.entries()) {
    const heights = track.samples.map(p => p.y);
    const rotation = track.samples.reduce((sum, p, j, samples) =>
      sum + Math.abs(angle(samples[(j + 1) % samples.length].heading - p.heading)), 0);
    assert.ok(track.length > [3500, 4700, 5600, 6500, 7900, 9200, 8900, 9100, 11200, 11100, 12400, 15100][i]);
    assert.ok(Math.max(...heights) - Math.min(...heights) > [30, 75, 75, 270, 330, 400, 270, 160, 400, 220, 350, 420][i]);
    assert.ok(rotation * 180 / Math.PI > [2200, 3000, 3500, 3400, 3900, 4500, 4100, 3900, 4400, 4200, 5300, 5500][i]);
    for (const { distance, kind } of track.features) {
      if (kind !== "jump") continue;
      for (let d = 0; d <= 75; d += 3) assert.ok(!track.inTunnel(distance + d));
    }
  }
});

test("pinch points taper without closing off the line or blocking pickup lanes", () => {
  for (const track of tracks) {
    for (const [a, b] of track.circuit.narrows) {
      const middle = track.at(track.length * (a + b) / 2);
      assert.ok(middle.width < track.circuit.width - 0.8);
    }
    for (const [j, sample] of track.samples.entries()) {
      assert.ok(sample.width > 5.7);
      assert.ok(Math.abs(sample.width - track.samples[(j + 1) % track.samples.length].width) < 0.4);
    }
    for (const feature of track.features) {
      const { offset, radius, distance } = feature;
      const span = feature.kind === "cell" ? 0 : RAMP_LENGTH;
      for (let step = 0; step <= span; step++) {
        assert.ok(Math.abs(offset) + radius < track.at(distance - step).width);
      }
    }
  }
});

test("crossing decks are vertically separated and clear the road underneath", () => {
  for (const [i, track] of tracks.entries()) {
    const points = track.samples.filter((_, j) => j % 3 === 0);
    const crossings: number[] = [];
    for (const [j, a] of points.entries()) {
      for (let k = j + 20; k < Math.min(points.length, points.length + j - 20); k++) {
        const b = points[k];
        const gap = (a.x - b.x) ** 2 + (a.z - b.z) ** 2;
        if (gap > (a.width + b.width + 2) ** 2) continue;
        assert.ok(Math.abs(a.y - b.y) > 29);
        if (i === 1) assert.ok(track.onBridge((a.y > b.y ? j : k) * 3 * track.length / track.samples.length));
        if (gap < 25 && !crossings.some(index => Math.abs(j - index) < 10)) crossings.push(j);
      }
    }
    assert.equal(crossings.length, [0, 2, 3, 0, 0, 0, 0, 1, 2, 2, 0, 2][i]);
  }
});

test("opposite turns are announced in order even when the final heading is straight", () => {
  const base = tracks[0].at(0);
  const sBend = { at: (d: number) => ({ ...base, heading: Math.min(d, 108 - d) / 40 }) };
  const { turn, following } = upcomingTurns(sBend, 0, 60);
  assert.ok(turn > 1 && following < -1);
  const spiral = { at: (d: number) => ({ ...base, heading: angle(-d / 28) }) };
  assert.ok(upcomingTurns(spiral, 0, 70).turn < -Math.PI);
});
