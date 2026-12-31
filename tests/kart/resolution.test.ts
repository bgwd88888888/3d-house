import assert from "node:assert/strict";
import { test } from "node:test";
import { garageCadence, lensStrength, raceDetail, raceScale, renderRatio, rivalRange } from "../../lib/kart/render/resolution";

test("the garage preserves native Retina pixels and supersamples 1x screens", () => {
  assert.equal(renderRatio(1650, 940, 2, false, 1), 2);
  assert.ok(renderRatio(1440, 810, 1, false, 1) > 1);
});

test("ultra renders a 3x phone natively and extends the sightline without oversized buffers", () => {
  assert.equal(renderRatio(844, 390, 3, true, 1, "ultra", true), 3);
  assert.ok(raceDetail("ultra", true, 1) > raceDetail("high", true, 1));
  assert.ok(1366 * 1024 * renderRatio(1366, 1024, 3, true, 1, "ultra", true) ** 2 <= 4200001);
});

test("ultra only scales the mobile race buffer and preserves scenery detail", () => {
  const phone = (scale: number, racing = true) => renderRatio(844, 390, 3, racing, scale, "ultra", true);
  assert.equal(phone(0.875), 2.625);
  assert.equal(phone(0.6), 2.25);
  assert.equal(phone(0.75, false), 3);
  assert.equal(renderRatio(844, 390, 3, true, 0.75, "ultra", false), 3);
  assert.equal(raceDetail("ultra", true, 0.75), raceDetail("ultra", true, 1));
  assert.ok(3840 * 2160 * renderRatio(3840, 2160, 3, true, 0.75, "ultra", true) ** 2 <= 4200001);
});

test("mobile ultra responds to sustained drops and recovers gradually after four clean seconds", () => {
  const next = (scale: number, frames: number, seconds: number) => raceScale(scale, frames, seconds, frames, false, "ultra");
  assert.equal(next(1, 20, 0.5), undefined);
  assert.equal(next(1, 45, 1), 0.875);
  assert.equal(next(1, 52, 1), 0.925);
  assert.equal(next(0.8, 38, 1), 0.75);
  assert.equal(next(0.75, 180, 3), undefined);
  assert.equal(next(0.75, 230, 4), 0.75);
  assert.equal(next(0.75, 240, 4), 0.8);
  assert.equal(next(0.98, 240, 4), 1);
  assert.equal(raceScale(1, 30, 1, 0, true, "ultra"), undefined);
  assert.equal(raceScale(1, 30, 1, 9, true, "ultra"), 0.875);
});

test("only auto adjusts desktop race resolution with frame rate", () => {
  const auto = renderRatio(1650, 940, 2, true, 0.7);
  assert.ok(auto < renderRatio(1650, 940, 2, true, 1));
  assert.ok(renderRatio(1920, 1080, 1, true, 0.6) >= 1);
  for (const mode of ["performance", "high"] as const) {
    assert.equal(renderRatio(1650, 940, 2, true, 0.6, mode), renderRatio(1650, 940, 2, true, 1, mode));
  }
  assert.ok(renderRatio(1650, 940, 2, true, 1, "performance") < auto);
  assert.ok(renderRatio(1650, 940, 2, true, 1, "high") > auto);
});

test("pixel budgets limit very large buffers on external displays", () => {
  const pixels = 3840 * 2160;
  assert.ok(pixels * renderRatio(3840, 2160, 2, true, 1) ** 2 <= 6400001);
  assert.ok(pixels * renderRatio(3840, 2160, 2, true, 1, "high") ** 2 <= 8400001);
});

test("auto reserves more pixels for the garage and keeps high quality selectable on phones", () => {
  const auto = renderRatio(844, 390, 3, true, 1, "auto", true);
  assert.equal(auto, 2);
  assert.equal(renderRatio(390, 844, 3, true, 1, "auto", true), auto);
  assert.ok(renderRatio(844, 390, 3, false, 1, "auto", true) > auto);
  assert.ok(renderRatio(844, 390, 3, true, 1, "high", true) > auto);
  assert.ok(renderRatio(1366, 1024, 2, true, 1, "auto", true) ** 2 * 1366 * 1024 <= 1650001);
});

test("auto ignores short stalls and restores resolution more slowly than it drops", () => {
  assert.equal(raceScale(1, 8, 0.5), undefined);
  assert.equal(raceScale(1, 33, 1), 0.8);
  assert.equal(raceScale(1, 48, 1), 0.9);
  assert.equal(raceScale(0.6, 25, 1), 0.6);
  assert.equal(raceScale(0.75, 60, 1), undefined);
  assert.equal(raceScale(0.75, 165, 3), 0.75);
  assert.equal(raceScale(0.75, 180, 3), 0.8);
  assert.equal(raceScale(1, 360, 3), 1);
});

test("race distance and opponent detail respond to sustained pressure and projected size", () => {
  const normal = raceDetail("auto", true, 1);
  const hot = raceDetail("auto", true, 0.6);
  assert.ok(hot < normal && normal < raceDetail("high", true, 0.6));
  assert.equal(lensStrength(normal), 1);
  assert.equal(lensStrength(hot), 0);
  assert.ok(lensStrength(0.7) > 0 && lensStrength(0.7) < 1);
  assert.equal(raceDetail("high", true, 0.6), 1);
  assert.equal(raceDetail("performance", true, 1), raceDetail("performance", false, 0.6));
  assert.ok(rivalRange(hot, 780, 60) < rivalRange(normal, 780, 60));
  assert.ok(rivalRange(normal, 780, 60) < rivalRange(normal, 1300, 60));
  assert.ok(rivalRange(normal, 780, 75) < rivalRange(normal, 780, 60));
});

test("a steady 50 Hz browser keeps its pixels while repeated missed frames still lower quality", () => {
  assert.equal(raceScale(1, 43, 0.861, 0), undefined);
  assert.equal(raceScale(0.75, 150, 3.01, 2), 0.8);
  assert.equal(raceScale(1, 43, 0.861, 9), 0.9);
  assert.equal(raceScale(1, 30, 1, 30), 0.8);
});

test("only a regular 30 Hz garage and race can preserve resolution at 30 fps", () => {
  let samples = 0;
  for (let i = 0; i < 30; i++) samples = garageCadence(samples, i % 2 ? 0.032 : 0.035);
  assert.equal(samples, 24);
  assert.equal(garageCadence(samples, 0), 24);
  assert.equal(garageCadence(garageCadence(samples, 0.002), 0.004), 24);
  assert.equal(garageCadence(samples, 1 / 60), 0);
  assert.equal(garageCadence(samples, 0.05), 0);
  assert.equal(raceScale(1, 30, 1, 0, true), undefined);
  assert.equal(raceScale(0.75, 90, 3, 0, true), 0.8);
  assert.equal(raceScale(1, 30, 1, 5, true), 0.8);
  assert.equal(raceScale(1, 26, 1, 0, true), 0.8);
});
