import { Box3, InstancedMesh, Mesh, Vector3, type Object3D, type PerspectiveCamera } from "three";

export interface GarageFrame {
  x: number;
  y: number;
  width: number;
  height: number;
  drivers?: { right: number; bottom: number };
}

// Long portrait framing can back the camera through a guardrail. Preserve
// the requested view height by widening the lens inside the road instead.
export function studioLens(distance: number, fov: number) {
  const radius = Math.min(8.25, distance);
  const view = Math.tan(fov * Math.PI / 360) * distance;
  return { radius, fov: Math.atan(view / radius) * 360 / Math.PI };
}

// Capture the nose, skirts and wing in their resting pose only once per car.
// Tracking the animated wing every frame would make the camera bob with it.
function silhouette(root: Object3D) {
  const directions = Array.from({ length: 16 }, (_, i) => {
    const angle = i * Math.PI / 8;
    return new Vector3(Math.cos(angle), 0, Math.sin(angle));
  });
  for (let i = 0; i < 16; i += 2) {
    const { x, z } = directions[i];
    directions.push(new Vector3(x, 4, z), new Vector3(x, -3, z));
  }
  const points = directions.map(() => new Vector3());
  const limits = directions.map(() => -Infinity);
  const vertex = new Vector3();
  root.updateWorldMatrix(true, true);
  root.traverseVisible(mesh => {
    if (!(mesh instanceof Mesh) || mesh.material.transparent || mesh instanceof InstancedMesh) return;
    const positions = mesh.geometry.attributes.position;
    for (let i = 0; i < positions.count; i++) {
      vertex.fromBufferAttribute(positions, i).applyMatrix4(mesh.matrixWorld);
      for (let j = 0; j < directions.length; j++) {
        const distance = vertex.dot(directions[j]);
        if (distance <= limits[j]) continue;
        limits[j] = distance;
        points[j].copy(vertex);
      }
    }
  });
  return points;
}

export class GarageOutline {
  private readonly points: Vector3[];
  private readonly bounds = new Box3();
  private readonly point = new Vector3();

  constructor(readonly root: Object3D) {
    this.points = silhouette(root);
  }

  fit(lens: PerspectiveCamera, frame: GarageFrame) {
    lens.clearViewOffset();
    lens.updateMatrixWorld();
    this.bounds.makeEmpty();
    let diagonal = -Infinity;
    for (const point of this.points) {
      this.point.copy(point).project(lens);
      this.bounds.expandByPoint(this.point);
      diagonal = Math.max(diagonal, this.point.y - lens.aspect * this.point.x);
    }
    // Convert the projected silhouette from clip coordinates to fractions of the screen.
    const { x, y } = this.bounds.getCenter(this.point).multiplyScalar(0.5);
    const { min, max } = this.bounds;
    const width = (max.x - min.x) * 0.5;
    const height = (max.y - min.y) * 0.5;
    let scale = Math.max(1, height / (frame.height * 0.92), width / (frame.width * 0.96));
    // Either the left edge or a 45° tangent must clear the corner of the driver buttons.
    if (frame.drivers) {
      const left = Math.max(0.01, frame.x - frame.drivers.right - 0.01);
      const above = frame.y - frame.drivers.bottom - 0.01;
      const corner = above + lens.aspect * left;
      const reach = diagonal * 0.5 - y + lens.aspect * x;
      scale = Math.max(scale, Math.min(width / (2 * left), above > 0 ? reach / corner : Infinity));
    }
    return { x, y, scale };
  }
}
