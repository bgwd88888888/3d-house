import assert from "node:assert/strict";
import { test } from "node:test";
import { BufferGeometry, Float32BufferAttribute, Group, Mesh, MeshBasicMaterial, OrthographicCamera, Scene, type WebGLRenderer } from "three";
import { trimRoadBatch } from "../../lib/kart/render/roadVisibility";

test("a hairpin keeps both visible arms across shadow, rear and forward passes", () => {
  const xs = [-30, 1, 11, -1, -25];
  const geometry = new BufferGeometry();
  geometry.setAttribute("position", new Float32BufferAttribute(
    xs.flatMap(x => [x, 0, -1, x + 0.2, 0, -1, x, 1, -1]), 3,
  ));
  geometry.setIndex(Array.from({ length: xs.length * 3 }, (_, i) => i));
  const mesh = new Mesh(geometry, new MeshBasicMaterial());
  mesh.position.x = 6;
  mesh.updateMatrixWorld();
  trimRoadBatch(mesh, 1);
  const camera = new OrthographicCamera(-2, 2, 2, -2, 0.1, 10);
  const light = camera.clone();
  const scene = new Scene(), group = new Group();
  const renderer = {} as WebGLRenderer;
  function draw(x: number) {
    camera.position.x = x;
    camera.updateMatrixWorld();
    mesh.onBeforeRender(renderer, scene, camera, geometry, mesh.material, group);
    return { ...geometry.drawRange };
  }
  assert.deepEqual(draw(6), { start: 3, count: 9 });
  light.position.x = -19;
  light.updateMatrixWorld();
  mesh.onBeforeShadow(renderer, scene, camera, light, geometry, mesh.material, group);
  assert.deepEqual(geometry.drawRange, { start: 12, count: 3 });
  assert.equal(draw(100).count, 0);
  assert.deepEqual(draw(6), { start: 3, count: 9 });
  mesh.material.dispose();
  geometry.dispose();
});

test("the start line wraps a single draw across a hidden stretch without drawing the road twice", () => {
  const xs = [-1, -20, 20, 1];
  const geometry = new BufferGeometry();
  geometry.setAttribute("position", new Float32BufferAttribute(
    xs.flatMap(x => [x, 0, -1, x + 0.2, 0, -1, x, 1, -1]), 3,
  ));
  geometry.setIndex(Array.from({ length: xs.length * 3 }, (_, i) => i));
  const mesh = new Mesh(geometry, new MeshBasicMaterial());
  const camera = new OrthographicCamera(-2, 2, 2, -2, 0.1, 10);
  trimRoadBatch(mesh, 1, true);
  const draw = () => {
    camera.updateMatrixWorld();
    mesh.onBeforeRender({} as WebGLRenderer, new Scene(), camera, geometry, mesh.material, new Group());
    const { start, count } = geometry.drawRange;
    return Array.from(geometry.index!.array.slice(start, start + count));
  };
  assert.deepEqual(draw(), [9, 10, 11, 0, 1, 2]);
  camera.position.x = 20;
  assert.deepEqual(draw(), [6, 7, 8]);
  camera.position.x = 100;
  assert.deepEqual(draw(), []);
  camera.position.x = 0;
  camera.zoom = 0.05;
  camera.updateProjectionMatrix();
  assert.equal(draw().length, 12);
  geometry.dispose();
  mesh.material.dispose();
});
