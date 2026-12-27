import assert from "node:assert/strict";
import { test } from "node:test";
import { frameDuel } from "../../lib/duel/render/camera";
import { readinessChanged, readiness } from "../../lib/duel/render/readiness";
import { MARGIN, newDuel, WIDTH } from "../../lib/duel/state";

test("portrait camera keeps both players in view including opposite corners and crossovers", () => {
  for (const h of [550, 720, 960, 1280]) {
    for (let x = MARGIN; x <= WIDTH - MARGIN; x += 2) {
      for (const y of [MARGIN, WIDTH/2, WIDTH - MARGIN]) {
        const {zoom, camera} = frameDuel(x,y,h,false);
        for (const p of [x,y]) {
          const center = p*zoom-camera;
          assert.ok(center >= MARGIN && center <= WIDTH - MARGIN);
        }
      }
    }
  }
  assert.ok(frameDuel(346,934,1280,false).zoom > 1.4);
  assert.equal(frameDuel(490,701,1280,true).zoom,1);
});

test("touch feedback tracks whole seconds and activates only with a full gauge", () => {
  const actor = newDuel({picks:[0,1], mode:"versus",stage:0}).actors[0];
  actor.cooldown = 240;
  const initial = readiness(actor);
  assert.deepEqual(initial, {cooldown:4, charged:false});
  actor.cooldown = 181;
  actor.energy = 99.99;
  assert.equal(readinessChanged(actor,initial),false);
  actor.cooldown = 180;
  assert.ok(readinessChanged(actor,initial));
  actor.energy = 100;
  assert.deepEqual(readiness(actor), {cooldown:3, charged:true});
});
