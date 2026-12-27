import { Box3, BufferAttribute, Frustum, Matrix4, Vector3, type Camera, type Mesh } from "three";

// Static triangles are appended in track order. Keep the first through last
// visible blocks in one draw, including both arms of a hairpin or junction.
export function trimRoadBatch(mesh: Mesh, triangles = 128, loop = false) {
  const geometry = mesh.geometry;
  const index = geometry.index;
  const span = triangles * 3;
  if (!index || index.count <= span) return;
  const positions = geometry.getAttribute("position");
  const size = index.count;
  // On a closed circuit the two sides of the start line are neighbours.
  // Repeat only indices so a single draw can cross that seam in either view.
  if (loop) {
    const indices = index.array instanceof Uint32Array ? new Uint32Array(size * 2) : new Uint16Array(size * 2);
    indices.set(index.array);
    indices.set(index.array, size);
    geometry.setIndex(new BufferAttribute(indices, 1));
  }
  const bounds: Box3[] = [];
  const point = new Vector3();
  for (let first = 0; first < size; first += span) {
    const box = new Box3();
    const end = Math.min(first + span, size);
    for (let i = first; i < end; i++) {
      box.expandByPoint(point.fromBufferAttribute(positions, index.getX(i)));
    }
    bounds.push(box);
  }
  const view = new Frustum();
  const projection = new Matrix4();
  function trim(camera: Camera) {
    projection.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse).multiply(mesh.matrixWorld);
    view.setFromProjectionMatrix(projection);
    let first = 0, end = bounds.length;
    while (first < end && !view.intersectsBox(bounds[first])) first++;
    while (end > first && !view.intersectsBox(bounds[end - 1])) end--;
    let from = Math.min(first * span, size);
    let to = Math.min(end * span, size);
    if (loop && to - from > size / 2) {
      let gap = size - (to - from);
      let start = first + 1;
      for (let i = start; i < end; i++) {
        if (!view.intersectsBox(bounds[i])) continue;
        if ((i - start) * span > gap) {
          gap = (i - start) * span;
          from = i * span;
          to = size + start * span;
        }
        start = i + 1;
      }
    }
    geometry.setDrawRange(from, to - from);
  }
  mesh.onBeforeRender = (_, __, camera) => trim(camera);
  mesh.onBeforeShadow = (_, __, ___, light) => trim(light);
}
