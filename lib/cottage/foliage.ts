/**
 * 植物：所有枝叶、花卉共用一张图集和一份材质，按格子与形态合批成 InstancedMesh。
 * 图集由 scripts/prepare-cottage-foliage.py 渲染、prepare-cottage-atlas.py 拼合，格子顺序需保持一致。
 */
import * as THREE from "three";
import { WIND_GLSL, type SharedUniforms } from "@/lib/cottage/grass";
import { seeded } from "@/lib/cottage/random";
import { mergeGeometryParts } from "@/lib/mergeGeometryParts";

const GRID = 4;
export const CELL = {
  sprigA: 0, sprigB: 1, sprigC: 2, ivy: 3,
  rosePink: 4, roseWhite: 5, lavender: 6, hydrangea: 7,
  foxglove: 8, daisy: 9, meadow: 10, twigA: 11,
  twigB: 12, twigC: 13,
} as const;
export type FoliageCell = (typeof CELL)[keyof typeof CELL];
export const SPRIGS: FoliageCell[] = [CELL.sprigA, CELL.sprigB, CELL.sprigC];

const TWIGS: FoliageCell[] = [CELL.twigA, CELL.twigB, CELL.twigC];

/** card 单片微弯；cross 三片交叉，适合贴地丛生；leaf 以中心为轴，适合贴墙；spray 由十余簇小枝拼成的立体枝条。 */
type Form = "card" | "cross" | "leaf" | "spray";

const SPRAY_TWIGS = 13;

/** 小枝簇绕主轴螺旋排布，各有朝向；cell 只用来区分几种随机形态。 */
function sprayGeometry(cell: FoliageCell): THREE.BufferGeometry {
  const rand = seeded(700 + cell);
  const position: number[] = [];
  const normal: number[] = [];
  const uv: number[] = [];
  const index: number[] = [];
  const along = new THREE.Vector3();
  const face = new THREE.Vector3();
  const side = new THREE.Vector3();
  const at = new THREE.Vector3();
  for (let k = 0; k < SPRAY_TWIGS; k += 1) {
    const t = k / (SPRAY_TWIGS - 1);
    const angle = k * 2.39996 + rand() * 0.6;
    const open = 1.25 * (1 - t) + 0.15;
    along.set(Math.cos(angle) * open, 0.55 + t * 0.6, Math.sin(angle) * open).normalize();
    // 叶面大体朝上朝外，与枝条方向垂直。
    face.set(Math.cos(angle) * 0.35 + (rand() - 0.5) * 0.9, 1, Math.sin(angle) * 0.35 + (rand() - 0.5) * 0.9);
    face.addScaledVector(along, -face.dot(along)).normalize();
    side.crossVectors(along, face);
    const size = 0.5 * (0.85 + rand() * 0.35);
    const root = 0.08 + t * 0.52;
    const { [k % 3]: tile } = TWIGS;
    const column = tile % GRID;
    const row = Math.floor(tile / GRID);
    const base = position.length / 3;
    for (let j = 0; j < 2; j += 1) {
      for (let i = -1; i <= 1; i += 1) {
        // 两翼略微上翘，叶簇不是一张平板。
        at.set(0, root, 0).addScaledVector(along, j * size).addScaledVector(side, i * size * 0.5).addScaledVector(face, (Math.abs(i) * 0.13 - j * 0.12) * size);
        position.push(at.x, at.y, at.z);
        normal.push(face.x - side.x * i * 0.3, face.y - side.y * i * 0.3, face.z - side.z * i * 0.3);
        uv.push((column + 0.004 + (i * 0.5 + 0.5) * 0.992) / GRID, 1 - (row + 0.996 - j * 0.992) / GRID);
      }
    }
    index.push(base, base + 1, base + 3, base + 1, base + 4, base + 3, base + 1, base + 2, base + 4, base + 2, base + 5, base + 4);
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute("position", new THREE.Float32BufferAttribute(position, 3));
  geometry.setAttribute("normal", new THREE.Float32BufferAttribute(normal, 3));
  geometry.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  geometry.setIndex(index);
  return geometry;
}

function cardGeometry(cell: FoliageCell, form: Form): THREE.BufferGeometry {
  if (form === "spray") return sprayGeometry(cell);
  const make = (angle: number, offset: number) => {
    const plane = new THREE.PlaneGeometry(1, 1, 2, 2);
    const position = plane.getAttribute("position");
    const uv = plane.getAttribute("uv");
    const column = cell % GRID;
    const row = Math.floor(cell / GRID);
    for (let i = 0; i < position.count; i += 1) {
      const u = uv.getX(i);
      const v = uv.getY(i);
      const x = position.getX(i);
      const y = position.getY(i) + (form === "leaf" ? 0 : 0.5);
      const bow = form === "cross" ? 0.1 * y * y : 0.16 * (x * x * 4) - 0.1 * y * y;
      position.setXYZ(i, x, y, offset + bow);
      uv.setXY(i, (column + 0.004 + u * 0.992) / GRID, 1 - (row + 1 - 0.004 - v * 0.992) / GRID);
    }
    plane.rotateY(angle);
    return plane;
  };
  const planes = form === "cross" ? [make(0, 0.02), make(Math.PI / 3, 0.02), make((Math.PI * 2) / 3, 0.02)] : [make(0, 0)];
  const merged = mergeGeometryParts(planes);
  if (!merged) throw new Error("植物卡片合并失败");
  merged.computeVertexNormals();
  return merged;
}

/** 叶片薄，背光面透出偏黄的光；阴影已乘进 directLight.color。 */
export const LEAF_TRANSLUCENCY = THREE.ShaderChunk.lights_physical_pars_fragment.replace(
  "vec3 irradiance = dotNL * directLight.color;",
  /* glsl */ `
  float backlit = saturate(-dot(geometryNormal, directLight.direction) * 0.55 + 0.45);
  float glow = pow(saturate(dot(-geometryViewDir, directLight.direction)), 4.0);
  reflectedLight.directDiffuse += directLight.color * material.diffuseColor * vec3(1.15, 1.12, 0.62) * RECIPROCAL_PI * (backlit * 0.36 + glow * 0.8);
  vec3 irradiance = dotNL * directLight.color;`,
);

/** 叶丛法线朝外，隔着树冠看背面的枝叶时会按掠射角反射整片天空，阴天泛出白霜；按遮蔽压低反光。 */
const MATTE_LEAF = THREE.ShaderChunk.lights_physical_fragment.replaceAll(
  "material.specularF90 = 1.0;", "material.specularF90 = 0.12 * vShade;\n\tmaterial.specularColorBlended *= vShade;",
);

export function createFoliageMaterial(
  shared: SharedUniforms, map: THREE.Texture, normalMap: THREE.Texture, { matte = false } = {},
): THREE.MeshStandardMaterial {
  const material = new THREE.MeshStandardMaterial({
    map,
    normalMap,
    normalScale: new THREE.Vector2(1, 1),
    roughness: 0.78,
    metalness: 0,
    side: THREE.DoubleSide,
    alphaTest: 0.42,
    alphaToCoverage: true,
    envMapIntensity: 0.85,
  });
  material.shadowSide = THREE.DoubleSide;
  material.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, shared);
    shader.vertexShader = shader.vertexShader
      .replace("#include <common>", /* glsl */ `#include <common>
        // xyz 为树冠或花丛的外法线，w 为内部遮蔽。
        attribute vec4 outward;
        attribute float flex;
        varying float vShade;
        ${WIND_GLSL}
      `)
      .replace("#include <defaultnormal_vertex>", /* glsl */ `#include <defaultnormal_vertex>
        {
          vec3 soft = normalize(normalMatrix * outward.xyz);
          vec3 card = normalize(transformedNormal);
          card *= dot(card, soft) < 0.0 ? -1.0 : 1.0;
          transformedNormal = normalize(mix(card, soft, 0.6));
          vShade = outward.w;
        }
      `)
      .replace("#include <project_vertex>", /* glsl */ `
        vec4 mvPosition = vec4(transformed, 1.0);
        #ifdef USE_INSTANCING
          mvPosition = instanceMatrix * mvPosition;
        #endif
        mvPosition = modelMatrix * mvPosition;
        {
          float seed = fract(instanceMatrix[3].x * 7.31 + instanceMatrix[3].z * 3.17);
          vec2 breeze = windAt(mvPosition.xz, seed) * flex * max(position.y, 0.0);
          mvPosition.xz += breeze;
          mvPosition.y -= dot(breeze, breeze) * 0.6;
        }
        mvPosition = viewMatrix * mvPosition;
        gl_Position = projectionMatrix * mvPosition;
      `);
    shader.fragmentShader = shader.fragmentShader
      .replace("#include <common>", "#include <common>\nvarying float vShade;")
      .replace("#include <map_fragment>", /* glsl */ `
        // 取样略偏锐利的级别，远处叶丛仍有颗粒感。
        diffuseColor *= texture2D(map, vMapUv, -0.7);
        {
          // 缩小后的透明边缘会吞掉细叶，按取样级别补回覆盖率；卡片侧对镜头时淡出。
          vec2 texel = vMapUv * vec2(textureSize(map, 0));
          float lod = max(0.0, 0.5 * log2(max(dot(dFdx(texel), dFdx(texel)), dot(dFdy(texel), dFdy(texel)))));
          diffuseColor.a *= 1.0 + lod * 0.24;
          vec3 face = normalize(cross(dFdx(vViewPosition), dFdy(vViewPosition)));
          diffuseColor.a *= smoothstep(0.08, 0.38, abs(dot(face, normalize(vViewPosition))));
          diffuseColor.rgb *= vShade;
        }
      `)
      .replace("#include <normal_fragment_begin>", THREE.ShaderChunk.normal_fragment_begin.replace(
        "float faceDirection = gl_FrontFacing ? 1.0 : - 1.0;", "float faceDirection = 1.0;",
      ))
      .replace("#include <lights_physical_pars_fragment>", LEAF_TRANSLUCENCY);
    if (matte) shader.fragmentShader = shader.fragmentShader.replace("#include <lights_physical_fragment>", MATTE_LEAF);
  };
  material.customProgramCacheKey = () => (matte ? "courtyard-foliage" : "cottage-foliage");
  return material;
}

/** 图集里互不遮挡的单片花叶：格内像素坐标，自叶柄到叶尖。 */
export type LeafStrip = { cell: FoliageCell; from: readonly [number, number]; to: readonly [number, number]; half: number };

/** 细叶做成真网格，纹理只取一片叶的脉络；卡片贴图表现不出竹叶、麦冬的细长轮廓。 */
export class LeafMesh {
  private readonly position: number[] = [];
  private readonly normal: number[] = [];
  private readonly uv: number[] = [];
  private readonly index: number[] = [];

  private vertex(p: THREE.Vector3, n: THREE.Vector3, strip: LeafStrip, u: number, v: number): number {
    const { cell, from, to, half } = strip;
    const dx = to[0] - from[0], dy = to[1] - from[1];
    const length = Math.hypot(dx, dy);
    const x = (cell % GRID) * 512 + from[0] + dx * v - (dy / length) * half * u;
    const y = Math.floor(cell / GRID) * 512 + from[1] + dy * v + (dx / length) * half * u;
    this.position.push(p.x, p.y, p.z);
    this.normal.push(n.x, n.y, n.z);
    this.uv.push(x / 2048, 1 - y / 2048);
    return this.position.length / 3 - 1;
  }

  /** 沿 spine 展开的叶片；widths 为各站半宽，inset 收进叶缘以免细叶被透明边吃掉。 */
  blade(spine: readonly THREE.Vector3[], widths: readonly number[], side: THREE.Vector3, strip: LeafStrip, inset = 1) {
    const last = spine.length - 1;
    const tangent = new THREE.Vector3();
    const n = new THREE.Vector3();
    let before = -1;
    spine.forEach((p, i) => {
      tangent.copy(spine[Math.min(last, i + 1)]).sub(spine[Math.max(0, i - 1)]).normalize();
      n.crossVectors(tangent, side).normalize();
      const v = 0.5 + (i / last - 0.5) * inset;
      const a = this.vertex(p.clone().addScaledVector(side, -widths[i]), n, strip, -inset, v);
      this.vertex(p.clone().addScaledVector(side, widths[i]), n, strip, inset, v);
      if (before >= 0) {
        if (widths[i - 1] > 0) this.index.push(before, a, before + 1);
        if (widths[i] > 0) this.index.push(before + 1, a, a + 1);
      }
      before = a;
    });
  }

  /** 四瓣外翘的一朵花，中心略凹。 */
  bloom(center: THREE.Vector3, facing: THREE.Vector3, radius: number, spin: number, cup: number, strip: LeafStrip) {
    const right = new THREE.Vector3().crossVectors(Math.abs(facing.y) > 0.9 ? FORWARD : UP, facing).normalize();
    const up = new THREE.Vector3().crossVectors(facing, right);
    const middle = this.vertex(center, facing, strip, 0, 0.5);
    const rim = [[-1, 0], [1, 0], [1, 1], [-1, 1]].map(([u, v]) => {
      const a = Math.atan2(v * 2 - 1, u) + spin;
      const out = right.clone().multiplyScalar(Math.cos(a)).addScaledVector(up, Math.sin(a));
      const p = center.clone().addScaledVector(out, radius * 1.414).addScaledVector(facing, cup * radius);
      return this.vertex(p, facing.clone().addScaledVector(out, 0.5).normalize(), strip, u, v);
    });
    rim.forEach((corner, i) => this.index.push(middle, corner, rim[(i + 1) % 4]));
  }

  build(): THREE.BufferGeometry {
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute("position", new THREE.Float32BufferAttribute(this.position, 3));
    geometry.setAttribute("normal", new THREE.Float32BufferAttribute(this.normal, 3));
    geometry.setAttribute("uv", new THREE.Float32BufferAttribute(this.uv, 2));
    geometry.setIndex(this.index);
    return geometry;
  }
}

export type Placement = {
  position: THREE.Vector3 | [number, number, number];
  /** 卡片的生长方向与绕该方向的扭转；缺省竖直向上。 */
  up?: THREE.Vector3;
  spin?: number;
  size: number;
  height?: number;
  outward: [number, number, number];
  shade?: number;
  flex?: number;
  color?: THREE.Color;
};
type Entry = { matrix: THREE.Matrix4; outward: [number, number, number, number]; flex: number; color: THREE.Color };

/** 收集实例后一次建成；同一格子、同一形态合成一次绘制。 */
export class FoliageBatch {
  private readonly groups = new Map<string, { cell: FoliageCell; form: Form; entries: Entry[] }>();
  private readonly object = new THREE.Object3D();

  add(cell: FoliageCell, form: Form, options: Placement) {
    const { object } = this;
    if (Array.isArray(options.position)) object.position.set(...options.position);
    else object.position.copy(options.position);
    if (options.up) object.quaternion.setFromUnitVectors(UP, options.up);
    else object.quaternion.identity();
    object.rotateY(options.spin ?? 0);
    object.scale.set(options.size, options.height ?? options.size, options.size);
    this.push(cell, form, object, options);
  }

  /** 贴墙的叶片：面朝 outward，绕法线旋转。 */
  addFacing(cell: FoliageCell, options: {
    position: THREE.Vector3;
    facing: THREE.Vector3;
    roll: number;
    size: number;
    outward: [number, number, number];
    shade?: number;
    flex?: number;
    color?: THREE.Color;
  }) {
    const { object } = this;
    object.position.copy(options.position);
    object.quaternion.setFromUnitVectors(FORWARD, options.facing);
    object.rotateZ(options.roll);
    object.scale.setScalar(options.size);
    this.push(cell, "leaf", object, options);
  }

  private push(cell: FoliageCell, form: Form, object: THREE.Object3D, options: {
    outward: [number, number, number]; shade?: number; flex?: number; color?: THREE.Color;
  }) {
    object.updateMatrix();
    const key = `${cell}-${form}`;
    let group = this.groups.get(key);
    if (!group) {
      group = { cell, form, entries: [] };
      this.groups.set(key, group);
    }
    group.entries.push({
      matrix: object.matrix.clone(),
      outward: [...options.outward, options.shade ?? 1],
      flex: options.flex ?? 0.05,
      color: options.color ?? WHITE,
    });
  }

  build(material: THREE.Material, castShadow: boolean): THREE.InstancedMesh[] {
    return [...this.groups.values()].map(({ cell, form, entries }) => instantiate(cardGeometry(cell, form), entries, material, castShadow));
  }

  /** 所有实例改用同一份自建网格，合成一次绘制。 */
  buildAs(geometry: THREE.BufferGeometry, material: THREE.Material, castShadow: boolean): THREE.InstancedMesh {
    return instantiate(geometry, [...this.groups.values()].flatMap((group) => group.entries), material, castShadow);
  }
}

function instantiate(geometry: THREE.BufferGeometry, entries: Entry[], material: THREE.Material, castShadow: boolean): THREE.InstancedMesh {
  const outward = new Float32Array(entries.length * 4);
  const flex = new Float32Array(entries.length);
  const mesh = new THREE.InstancedMesh(geometry, material, entries.length);
  entries.forEach((entry, i) => {
    mesh.setMatrixAt(i, entry.matrix);
    mesh.setColorAt(i, entry.color);
    outward.set(entry.outward, i * 4);
    flex[i] = entry.flex;
  });
  geometry.setAttribute("outward", new THREE.InstancedBufferAttribute(outward, 4));
  geometry.setAttribute("flex", new THREE.InstancedBufferAttribute(flex, 1));
  // 房屋与院墙先画，藏在后面的枝叶不再着色。
  mesh.renderOrder = 1;
  mesh.castShadow = castShadow;
  mesh.receiveShadow = castShadow;
  mesh.computeBoundingSphere();
  return mesh;
}

const UP = new THREE.Vector3(0, 1, 0);
const FORWARD = new THREE.Vector3(0, 0, 1);
const WHITE = new THREE.Color(1, 1, 1);

export function disposeInstances(meshes: THREE.InstancedMesh[]) {
  for (const mesh of meshes) {
    mesh.geometry.dispose();
    mesh.dispose();
  }
}
