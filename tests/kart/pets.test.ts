import assert from "node:assert/strict";
import { test } from "node:test";
import { Group, Mesh, PerspectiveCamera, Vector3 } from "three";
import { createDriver } from "../../lib/kart/grid";
import { NO_PET, PETS } from "../../lib/kart/pets";
import { loadPet, storePet } from "../../lib/kart/records";
import { PetFlight } from "../../lib/kart/render/pets/flight";

test("every companion animates independently and survives scene changes without touching the race state", () => {
  const flight = new PetFlight(), garage = new Group(), grid = new Group(), anchor = new Group();
  const driver = createDriver(0, 0, true);
  const camera = new PerspectiveCamera();
  camera.position.set(3, 2, 6);
  camera.lookAt(anchor.position);
  const signatures = new Set<number>();
  for (const index of PETS.keys()) {
    flight.select(index, true);
    flight.attach(garage, false);
    assert.equal(garage.children.length, 1);
    const pet = garage.children[0];
    let triangles = 0;
    pet.traverse(node => {
      assert.equal(node.layers.mask, 2);
      if (!(node instanceof Mesh)) return;
      const { position, normal, color } = node.geometry.attributes;
      for (const attrib of [position, normal, color]) if (attrib) {
        assert.ok(attrib.array.every(Number.isFinite));
        assert.equal(attrib.count, position.count);
      }
      triangles += (node.geometry.index?.count ?? position.count) / 3;
    });
    signatures.add(triangles);
    flight.display(anchor, camera, undefined, 0.1, 0.05, false, false);
    const pose = pet.children.map(child => child.quaternion.toArray());
    flight.display(anchor, camera, undefined, 0.1, 0.16, false, false);
    assert.notDeepEqual(pet.children.map(child => child.quaternion.toArray()), pose);
    flight.detach();
    flight.select(index, false);
    flight.attach(grid, true);
    assert.equal(grid.children[0], pet);
    assert.equal(garage.children.length, 0);
    assert.equal(pet.layers.mask, 1);
    Object.assign(driver, { slide: 0.8, speed: 57, height: 3.4, offset: -6.78, boostTime: 1 });
    const before = { ...driver };
    flight.follow(anchor, driver, 1 / 60, 8, driver.height, camera, false, false);
    assert.ok(pet.position.x + driver.offset > -8 && pet.position.y > driver.height + 1);
    assert.deepEqual(driver, before);
    flight.follow(anchor, driver, 1 / 60, 8, 0, camera, false, true);
    assert.equal(pet.visible, false);
  }
  assert.equal(signatures.size, 6);
  flight.select(NO_PET, false);
  assert.equal(grid.children.length, 0);
  flight.dispose();
});

test("pet wings stay in shot in portrait during acceleration and flight", () => {
  const flight = new PetFlight(), grid = new Group(), anchor = new Group();
  const camera = new PerspectiveCamera(78, 390 / 844, 0.09, 620);
  const car = createDriver(0, 0, true);
  const point = new Vector3();
  for (const id of PETS.keys()) {
    flight.select(id, false);
    flight.attach(grid, true);
    for (let frame = 0; frame < 32; frame++) {
      const h = 4.4 * Math.sin(frame * Math.PI / 32);
      Object.assign(car, { speed: 66, boostTime: 1.8, height: h, slide: Math.sin(frame / 7) });
      camera.position.set(0, 3.16 + h * 0.657, 5.85);
      camera.lookAt(0, 1.25 + h * 0.657, 0);
      flight.follow(anchor, car, 1 / 30, 8, h, camera, false, false);
      grid.updateMatrixWorld();
      grid.traverseVisible(node => {
        if (!(node instanceof Mesh) || "isInstancedMesh" in node) return;
        const pos = node.geometry.attributes.position;
        for (let i = 0; i < pos.count; i += 11) {
          point.fromBufferAttribute(pos, i).applyMatrix4(node.matrixWorld).project(camera);
          assert.ok(Math.abs(point.x) < 1 && Math.abs(point.y) < 1, PETS[id].name);
        }
      });
    }
  }
  flight.dispose();
});

test("companion and no-companion choices persist, invalid storage falls back to the first pet", () => {
  let value: string | null = null;
  const previous = Object.getOwnPropertyDescriptor(globalThis, "localStorage");
  Object.defineProperty(globalThis, "localStorage", { configurable: true, value: {
    getItem: () => value, setItem: (_: string, data: string) => { value = data; },
  } });
  try {
    assert.equal(loadPet(), 0);
    for (const i of [...PETS.keys(), NO_PET]) {
      storePet(i);
      assert.equal(loadPet(), i);
    }
    for (const invalid of ["", "NaN", "10", "2.8", "-1"]) {
      value = invalid;
      assert.equal(loadPet(), 0);
    }
  } finally {
    if (previous) Object.defineProperty(globalThis, "localStorage", previous);
    else Reflect.deleteProperty(globalThis, "localStorage");
  }
});
