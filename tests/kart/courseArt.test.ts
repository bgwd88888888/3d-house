import assert from "node:assert/strict";
import { statSync } from "node:fs";
import { test } from "node:test";
import { Mesh, Vector3 } from "three";
import { CIRCUITS } from "../../lib/kart/circuits";
import { disposeTree } from "../../lib/kart/render/geometry";
import { buildRoad } from "../../lib/kart/render/road";
import { groundMap } from "../../lib/kart/render/surfaceMap";
import { Track } from "../../lib/kart/track";
import { imageLoader } from "./imageLoader";

test("each landscape shares one ground texture through upload and releases it when leaving the circuit", t => {
  const pending = imageLoader(t);
  for (const circuit of CIRCUITS) {
    if (circuit.id === "metro") continue;
    const track = new Track(circuit);
    const map = groundMap(track);
    const image = pending.pop()!;
    assert.equal(image.src, `/games/kart/grounds/${circuit.id}.webp`);
    assert.ok(statSync("public" + image.src).size > 0);
    assert.equal(groundMap(track), map);
    image.onload!();
    assert.equal(map.image, image);
    assert.equal(groundMap(track), map);
    map.dispose();
    const next = groundMap(track);
    assert.notEqual(next, map);
    next.dispose();
    assert.equal(pending.pop()!.onload, null);
  }
});

test("lane markings follow the physical road edges on every deck and widened fork", t => {
  imageLoader(t);
  const left = new Vector3(), right = new Vector3();
  for (const circuit of CIRCUITS) {
    const track = new Track(circuit);
    const { root } = buildRoad(track);
    let decks = 0, flares = 0;
    for (const mesh of root.children) {
      if (!(mesh instanceof Mesh) || mesh.material.name !== "pavement") continue;
      decks++;
      const { position, laneProfile: profile } = mesh.geometry.attributes;
      assert.equal(profile.count, position.count);
      for (let i = 0; i < position.count; i += 2) {
        const width = profile.getY(i), extra = profile.getZ(i);
        const span = profile.getX(i + 1) - profile.getX(i);
        assert.ok(Math.abs(span - (2 * width + .1 + Math.abs(extra))) < .001);
        left.fromBufferAttribute(position, i);
        right.fromBufferAttribute(position, i + 1);
        assert.ok(Math.abs(Math.hypot(left.x - right.x, left.z - right.z) - span) < .004, circuit.id);
        if (extra) {
          assert.ok(profile.getW(i) > 0);
          flares++;
        }
      }
    }
    assert.ok(decks > track.cuts.length && flares > 0, circuit.id);
    disposeTree(root);
  }
});
