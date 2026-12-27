import assert from "node:assert/strict";
import { test } from "node:test";
import { Group, PerspectiveCamera, Vector3 } from "three";
import { driverRig } from "../../lib/kart/render/driverRig";
import { rollAxle } from "../../lib/kart/render/forgedWheel";
import { disposeTree, surfaces } from "../../lib/kart/render/geometry";
import { detailViews, ModelViewer, type DetailView } from "../../lib/kart/render/modelViewer";
import { blinkAt, faceDepth, faceWidth } from "../../lib/kart/render/portrait";
import { loft, refine } from "../../lib/kart/render/sculpt";

test("refined body sections retain the anchors and do not overshoot the wheel arch", () => {
  const guides = [[0,0.41,0.144],[0.23,0.884,0.116],[0.35,0.94,0.182],[0.52,0.74,0.147]];
  const rows = refine(guides,4);
  assert.equal(rows.length,13);
  for (const [i,row] of rows.entries()) {
    const a = guides[Math.floor(i/4)], b = guides[Math.ceil(i/4)];
    if (i%4 === 0) assert.deepEqual(row,a);
    row.forEach((v,k) => assert.ok(v >= Math.min(a[k],b[k]) && v <= Math.max(a[k],b[k])));
  }
});

test("a closed loft keeps its end caps separate from the side normals", () => {
  const geometry = loft([0,1,3].map(z => [[-1,1,z],[1,1,z],[1,-1,z],[-1,-1,z]]));
  const {position,normal} = geometry.attributes;
  assert.equal(geometry.index!.count,60);
  assert.equal(position.count,20);
  for (let i=0;i<position.count;i++) {
    assert.ok(Math.abs(new Vector3().fromBufferAttribute(normal,i).length()-1)<1e-6);
    const expected = i<12 ? 0 : i<16 ? -1 : 1;
    assert.ok(Math.abs(normal.getZ(i)-expected)<1e-6);
  }
  geometry.dispose();
});

test("skin has symmetric cheeks, a raised nose and a period with fully closed lids", () => {
  for (const y of [-0.213,-0.095,0,0.095,0.213]) {
    const x = faceWidth(y)*0.52;
    assert.equal(faceDepth(x,y),faceDepth(-x,y));
    assert.ok(Number.isFinite(faceDepth(faceWidth(y),y)));
  }
  assert.ok(faceDepth(0,-0.097)<faceDepth(0.039,-0.097));
  for (const racer of [0,1]) {
    const time = 4-racer*1.18;
    assert.equal(blinkAt(time-0.2,racer),0);
    assert.equal(blinkAt(time,racer),1);
    assert.ok(blinkAt(time+0.08,racer)>0 && blinkAt(time+0.08,racer)<1);
    assert.equal(blinkAt(time+0.2,racer),0);
  }
});

test("calipers follow steering without spinning with the rim", () => {
  const axle = new Group();
  for (const x of [-1,1]) {
    const knuckle = new Group();
    knuckle.position.x = x;
    axle.add(knuckle.add(new Group(),new Group()));
  }
  rollAxle(axle,721.442,-0.21);
  for (const knuckle of axle.children) {
    assert.equal(knuckle.rotation.y,-0.21);
    assert.equal(knuckle.children[0].rotation.x,721.442);
    assert.equal(knuckle.children[1].rotation.x,0);
  }
});

test("both sleeves terminate at the rotating grip through the steering range", () => {
  const rig = driverRig(surfaces(false),"red","white","orange");
  const [wheel,left,right] = rig.group.children;
  for (const turn of [-1,-0.5,0,0.5,1]) {
    rig.steer(turn);
    rig.group.updateMatrixWorld();
    for (const arm of [left,right]) {
      const s = Math.sign(arm.position.x);
      const grip = new Vector3(s*0.237,0.036,0.019).applyMatrix4(wheel.matrixWorld);
      const cuff = new Vector3(0,1,0).applyMatrix4(arm.matrixWorld);
      assert.ok(grip.distanceTo(cuff)<1e-6);
    }
  }
  disposeTree(rig.group);
});

test("gallery framing follows the kart on a banked road and resets after drag and pinch", () => {
  const viewer = new ModelViewer(), car = new Group();
  car.rotation.set(0.18,-1.334,0.31,"YXZ");
  car.position.set(27,17,9);
  for (const aspect of [0.45,1,2.3]) {
    const lens = new PerspectiveCamera(35,aspect);
    lens.setViewOffset(540,400,61,78,540,400);
    for (const view of Object.keys(detailViews) as DetailView[]) {
      viewer.select(view);
      viewer.frame(lens,car);
      assert.equal(lens.view?.enabled,false);
      const start = lens.position.clone();
      viewer.adjust(130,-999,10);
      viewer.frame(lens,car);
      assert.ok(lens.position.distanceTo(start)>0.1);
      viewer.select(view);
      viewer.frame(lens,car);
      assert.ok(lens.position.distanceTo(start)<1e-6);
      assert.ok(lens.projectionMatrix.elements.every(Number.isFinite));
    }
  }
});
