import {
  BoxGeometry, BufferGeometry, CanvasTexture, Color, CylinderGeometry, DoubleSide, Euler,
  Float32BufferAttribute, Group, InstancedMesh, Material, Matrix3, Matrix4, Mesh, MeshBasicMaterial,
  MeshLambertMaterial, MeshStandardMaterial, Object3D, Quaternion, SphereGeometry,
  SRGBColorSpace, Texture, Vector3, type ColorRepresentation,
} from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";

export type XYZ = [number, number, number];
export type Paint = ColorRepresentation;
const zero: XYZ = [0, 0, 0];
const unit: XYZ = [1, 1, 1];
const cube = new BoxGeometry();
const ball = new SphereGeometry(1, 24, 16);
const pipe = new CylinderGeometry(1, 1, 1, 12);
const up = new Vector3(0, 1, 0);

export function canvasMap(w: number, h: number, draw: (ctx: CanvasRenderingContext2D) => void) {
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  draw(canvas.getContext("2d")!);
  const texture = new CanvasTexture(canvas);
  texture.colorSpace = SRGBColorSpace;
  texture.anisotropy = 4;
  return texture;
}

export function randomSource(seed: number) {
  let state = seed;
  return () => {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
    return state / 4294967296;
  };
}

export function surfaces() {
  const colors = { vertexColors: true, side: DoubleSide };
  return {
    solid: new MeshLambertMaterial(colors),
    bright: new MeshBasicMaterial(colors),
    enamel: new MeshStandardMaterial({ ...colors, metalness: 0.36, roughness: 0.215 }),
    rubber: new MeshStandardMaterial({ ...colors, metalness: 0.12, roughness: 0.71 }),
    metal: new MeshStandardMaterial({ ...colors, metalness: 0.81, roughness: 0.29 }),
    glass: new MeshStandardMaterial({ ...colors, metalness: 0.78, roughness: 0.115 }),
  };
}

interface Batch {
  position: number[];
  normal: number[];
  uv: number[];
  color: number[];
  index: number[];
}

// Bake static parts into one indexed mesh per material. Moving parts use their own group.
export class Parts {
  private batches = new Map<Material, Batch>();
  readonly root = new Matrix4();
  private readonly solid: Material;

  constructor(material: Material) {
    this.solid = material;
  }

  add(geometry: BufferGeometry, color: Paint, center: XYZ = zero, scale: XYZ = unit,
    rotation: XYZ | Quaternion = zero, material = this.solid) {
    const matrix = new Matrix4().compose(
      new Vector3(...center), rotation instanceof Quaternion ? rotation : new Quaternion().setFromEuler(new Euler(...rotation)),
      new Vector3(...scale),
    ).premultiply(this.root);
    const normalMatrix = new Matrix3().getNormalMatrix(matrix);
    let batch = this.batches.get(material);
    if (!batch) {
      batch = { position: [], normal: [], uv: [], color: [], index: [] };
      this.batches.set(material, batch);
    }
    const first = batch.position.length / 3;
    const { position, normal, uv } = geometry.attributes;
    const vector = new Vector3();
    const c = new Color(color);
    for (let i = 0; i < position.count; i++) {
      vector.fromBufferAttribute(position, i).applyMatrix4(matrix);
      batch.position.push(vector.x, vector.y, vector.z);
      vector.fromBufferAttribute(normal, i).applyNormalMatrix(normalMatrix);
      batch.normal.push(vector.x, vector.y, vector.z);
      batch.color.push(c.r, c.g, c.b);
      batch.uv.push(uv?.getX(i) || 0, uv?.getY(i) || 0);
    }
    const indices = geometry.index;
    for (let i = 0; i < (indices?.count ?? position.count); i++) {
      batch.index.push(first + (indices ? indices.getX(i) : i));
    }
  }

  box(color: Paint, center: XYZ, size: XYZ, rotation?: XYZ, mat?: Material) {
    this.add(cube, color, center, size, rotation, mat);
  }

  round(color: Paint, center: XYZ, size: XYZ, radius: number, rotation?: XYZ, mat?: Material) {
    this.add(new RoundedBoxGeometry(...size, 1, radius), color, center, unit, rotation, mat);
  }

  sphere(color: Paint, center: XYZ, radii: XYZ, rotation?: XYZ, mat?: Material) {
    this.add(ball, color, center, radii, rotation, mat);
  }

  rod(color: Paint, start: XYZ, end: XYZ, radius: number, mat?: Material, faces?: number) {
    const a = new Vector3(...start);
    const b = new Vector3(...end);
    const d = b.clone().sub(a);
    const mid = b.add(a).multiplyScalar(0.5);
    this.add(faces ? new CylinderGeometry(1, 1, 1, faces) : pipe, color, mid.toArray(),
      [radius, d.length(), radius], new Quaternion().setFromUnitVectors(up, d.normalize()), mat);
  }

  finish(parent: Object3D, cast = true, receive = true) {
    this.batches.forEach((batch, material) => {
      const geometry = new BufferGeometry();
      geometry.setAttribute("position", new Float32BufferAttribute(batch.position, 3));
      geometry.setAttribute("color", new Float32BufferAttribute(batch.color, 3));
      geometry.setAttribute("normal", new Float32BufferAttribute(batch.normal, 3));
      geometry.setAttribute("uv", new Float32BufferAttribute(batch.uv, 2));
      geometry.setIndex(batch.index);
      const mesh = new Mesh(geometry, material);
      mesh.castShadow = cast && !(material instanceof MeshBasicMaterial);
      mesh.receiveShadow = receive;
      parent.add(mesh);
    });
    this.batches.clear();
  }

  group() {
    const group = new Group();
    this.finish(group);
    return group;
  }
}

export function disposeTree(root: Object3D) {
  const materials = new Set<Material>();
  const textures = new Set<Texture>();
  const geometries = new Set<BufferGeometry>();
  root.traverse(child => {
    if (!(child instanceof Mesh)) return;
    if (child instanceof InstancedMesh) child.dispose();
    geometries.add(child.geometry);
    const list = Array.isArray(child.material) ? child.material : [child.material];
    list.forEach(m => materials.add(m));
  });
  materials.forEach(mat => {
    Object.values(mat).forEach(value => { if (value instanceof Texture) textures.add(value); });
    mat.dispose();
  });
  textures.forEach(texture => texture.dispose());
  geometries.forEach(geometry => geometry.dispose());
  root.clear();
}
