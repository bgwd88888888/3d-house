import assert from "node:assert/strict";
import { test } from "node:test";
import { Mesh, PerspectiveCamera, Scene, Vector2, type Group, type WebGLRenderer, type WebGLRenderTarget } from "three";
import { KARTS } from "../../lib/kart/grid";
import { RACERS } from "../../lib/kart/racers";
import { boostLens } from "../../lib/kart/render/boostLens";
import { rollAxle } from "../../lib/kart/render/forgedWheel";
import { VehicleCache } from "../../lib/kart/render/vehicleCache";
import { imageLoader } from "./imageLoader";

function triangles(root: Group) {
  let count = 0;
  root.traverseVisible(part => {
    if (part instanceof Mesh) count += (part.geometry.index?.count ?? part.geometry.attributes.position.count) / 3;
  });
  return count;
}

test("mobile races keep the player's moving axles and use a separate mesh from the garage", t => {
  imageLoader(t);
  const cache = new VehicleCache(true);
  t.after(() => cache.dispose());
  for (const model of KARTS.keys()) {
    const racer = model % RACERS.length;
    const showroom = cache.acquire(model, 0, racer, false);
    const full = triangles(showroom.root);
    const race = cache.acquire(model, 0, racer, true);
    assert.notEqual(race, showroom);
    assert.ok(race.detailed && race.reflection && !race.distant);
    assert.ok(triangles(race.root) < full * 0.6);
    rollAxle(race.front, 2, 0.3);
    for (const knuckle of race.front.children) {
      assert.equal(knuckle.rotation.y, 0.3);
      assert.equal(knuckle.children[0].rotation.x, 2);
      assert.equal(Math.abs(knuckle.children[1].rotation.x), 0);
    }
    assert.equal(cache.acquire(model, 0, racer, true), race);
    assert.equal(triangles(cache.acquire(model, 0, racer, false).root), full);
  }
});

test("desktop keeps the same full model in races and in the garage", t => {
  imageLoader(t);
  const cache = new VehicleCache(false);
  t.after(() => cache.dispose());
  const garage = cache.acquire(0, 0, 0, false);
  assert.equal(cache.acquire(0, 0, 0, true), garage);
  assert.equal(cache.acquire(0, 0, 0, false), garage);
});

test("only mobile boosts use a reduced lens layer, never a reduced source frame", () => {
  for (const touch of [true, false]) {
    const lens = boostLens(touch);
    const scene = new Scene(), camera = new PerspectiveCamera(), focus = new Vector2();
    const passes: (WebGLRenderTarget | null)[] = [];
    let active: WebGLRenderTarget | null = null;
    const renderer = {
      getDrawingBufferSize: (size: Vector2) => size.set(2531, 1171),
      setRenderTarget: (target: WebGLRenderTarget | null) => { active = target; },
      render: () => passes.push(active),
    } as unknown as WebGLRenderer;
    lens.draw(renderer, scene, camera, focus, 0, undefined, 0);
    assert.deepEqual(passes.splice(0), [null]);
    lens.draw(renderer, scene, camera, focus, 1, undefined, 1);
    const sizes = passes.map(target => target && [target.width, target.height]);
    assert.deepEqual(sizes, touch ? [[2531, 1171], [1266, 586], null] : [[2531, 1171], null]);
    assert.equal(passes[0]?.samples, touch ? 0 : 4);
    lens.release();
    for (const target of passes) if (target) assert.equal(target.width * target.height, 1);
    lens.dispose();
  }
});
