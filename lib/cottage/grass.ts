/**
 * 三维草叶：每个地块共用同一组实例，用模型矩阵平移并旋转来打破重复。
 *
 * 远近密度在顶点着色器里连续过渡——编号靠后的草丛随距离缩回地里，留下的草丛变宽，
 * 因此移动镜头时看不到分级跳变；CPU 只负责裁掉已经缩没的实例。
 */
import * as THREE from "three";
import { GROUND_GLSL, GROUND_LEVEL, YARD_CENTER } from "@/lib/cottage/terrain";
import { seeded } from "@/lib/cottage/random";

const CHUNK = 5;
const CLUMPS = 3400;
const BLADES = 6;
const SEGMENTS = 3;
const REACH = 54;
/** 镜头脚边再补一层矮密的底草，盖住贴近看时露出的地面。 */
const FILL_CHUNK = 2.5;
const FILL_CLUMPS = 2600;
const FILL_REACH = 9;

export type SharedUniforms = {
  uTime: { value: number };
  uWind: { value: number };
  uSunDirection: { value: THREE.Vector3 };
  uGroundMask: { value: THREE.Texture | null };
  uGroundTones: { value: THREE.Texture | null };
};

export function createSharedUniforms(): SharedUniforms {
  return {
    uTime: { value: 0 },
    uWind: { value: 1 },
    uSunDirection: { value: new THREE.Vector3(0, 1, 0) },
    uGroundMask: { value: null },
    uGroundTones: { value: null },
  };
}

/** 阵风由两层移动噪声组成，草、花、树叶共用，摆动方向一致。 */
export const WIND_GLSL = /* glsl */ `
  uniform float uTime;
  uniform float uWind;
  vec2 windAt(vec2 wp, float flutter) {
    float gust = sin(wp.x * 0.22 + wp.y * 0.13 - uTime * 1.15) * 0.5 + sin(wp.x * 0.07 - wp.y * 0.19 - uTime * 0.62) * 0.5;
    float ripple = sin(wp.x * 1.9 + wp.y * 2.3 - uTime * 3.1 + flutter * 6.283);
    return (vec2(0.8, 0.45) * (0.42 + 0.58 * gust) + vec2(0.35, -0.3) * ripple * 0.32) * uWind;
  }
`;

function clumpGeometry() {
  const rand = seeded(77);
  const shape: number[] = [];
  const blade: number[] = [];
  // 三级索引共用同一份顶点：近处完整弯曲，中距省一节，远处每根只画一个三角形。
  const index: number[][] = [[], [], []];
  for (let b = 0; b < BLADES; b += 1) {
    const angle = rand() * Math.PI * 2;
    const radius = 0.012 + rand() * 0.085;
    const facing = angle + (rand() - 0.5) * 1.8;
    const size = 0.62 + rand() * 0.55;
    const base = shape.length / 3;
    for (let s = 0; s <= SEGMENTS; s += 1) {
      const t = s / SEGMENTS;
      for (const side of s === SEGMENTS ? [0] : [-1, 1]) {
        shape.push(side, t, rand());
        blade.push(Math.cos(angle) * radius, Math.sin(angle) * radius, facing, size);
      }
    }
    for (let s = 0; s < SEGMENTS - 1; s += 1) {
      const a = base + s * 2;
      index[0].push(a, a + 1, a + 2, a + 1, a + 3, a + 2);
    }
    const last = base + (SEGMENTS - 1) * 2;
    index[0].push(last, last + 1, last + 2);
    index[1].push(base, base + 1, last, base + 1, last + 1, last, last, last + 1, last + 2);
    index[2].push(base, base + 1, last + 2);
  }
  return {
    position: new THREE.Float32BufferAttribute(shape, 3),
    blade: new THREE.Float32BufferAttribute(blade, 4),
    levels: index.map((level) => new THREE.Uint16BufferAttribute(level, 1)),
  };
}

/** 靠前的实例在地块内均匀分布，按任意数量截断都不会出现空洞。 */
function clumpInstances(CLUMPS: number, CHUNK: number): THREE.InstancedBufferAttribute {
  const rand = seeded(1234);
  const data = new Float32Array(CLUMPS * 4);
  for (let i = 0; i < CLUMPS; i += 1) {
    data[i * 4] = (((i * 0.7548776662466927) % 1) - 0.5 + (rand() - 0.5) * 0.02) * CHUNK;
    data[i * 4 + 1] = (((i * 0.5698402909980532) % 1) - 0.5 + (rand() - 0.5) * 0.02) * CHUNK;
    data[i * 4 + 2] = i / CLUMPS;
    data[i * 4 + 3] = rand();
  }
  return new THREE.InstancedBufferAttribute(data, 4);
}

/** 与着色器中的 keep 一致：给定距离下仍然可见的草丛比例。 */
function densityAt(distance: number): number {
  return Math.min(1, Math.max(0.012, Math.pow(6.5 / Math.max(distance, 1), 1.55)));
}

function grassMaterial(shared: SharedUniforms, fill = false): THREE.MeshStandardMaterial {
  const material = new THREE.MeshStandardMaterial({
    color: "#ffffff",
    roughness: 0.88,
    metalness: 0,
    side: THREE.DoubleSide,
    envMapIntensity: 1,
  });
  material.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, shared);
    shader.vertexShader = shader.vertexShader
      .replace("#include <common>", /* glsl */ `#include <common>
        attribute vec4 blade;
        attribute vec4 clump;
        varying vec4 vGrass;
        varying vec3 vGrassAlbedo;
        varying vec3 vGrassWorld;
        ${GROUND_GLSL}
        ${WIND_GLSL}
      `)
      .replace("#include <beginnormal_vertex>", /* glsl */ `
        float side = position.x, t = position.y;
        vec2 clumpWorld = (modelMatrix * vec4(clump.x, 0.0, clump.y, 1.0)).xz;
        vec4 cover = groundCoverAt(clumpWorld);
        float camDist = distance(cameraPosition.xz, clumpWorld);
        ${fill
          ? `camDist = length(vec2(camDist, cameraPosition.y));
        float keep = 1.0 - smoothstep(2.6, ${FILL_REACH.toFixed(1)}, camDist);
        float alive = smoothstep(keep, keep * 0.72, clump.z) * (1.0 - cover.b);`
          : `float keep = clamp(pow(6.5 / max(camDist, 1.0), 1.55), 0.012, 1.0);
        float alive = smoothstep(keep, keep * 0.72, clump.z) * (1.0 - smoothstep(${(REACH - 16).toFixed(1)}, ${REACH.toFixed(1)}, camDist));`}
        vec4 tones = groundTonesAt(clumpWorld);
        float vigor = tones.a * 0.6 + clump.w * 0.6;
        float lawn = mix(0.045, 0.085, vigor);
        float wild = mix(0.1, 0.44, clamp(vigor * gNoise(clumpWorld * 0.31 + 7.0) * 1.7, 0.0, 1.0)) * mix(0.55, 1.25, clump.w);
        float height = mix(lawn, wild, cover.b * cover.b) * smoothstep(0.08, 0.7, cover.r) * alive * blade.w${fill ? " * 0.72" : ""};
        height *= step(clump.w * 0.75, cover.r + 0.02);
        float yaw = blade.z + clump.w * 6.2831;
        vec2 facing = vec2(cos(yaw), sin(yaw));
        vec2 across = vec2(-facing.y, facing.x);
        // 离得越远，留下的草叶越宽，总覆盖面积大致不变。
        float width = (0.0032 + 0.0014 * clump.w + 0.0018 * cover.b) * ${fill ? "1.0" : "clamp(sqrt(1.0 / keep), 1.0, 4.6)"} * (1.0 - 0.62 * t * t);
        float lean = (0.28 + 0.75 * fract(clump.w * 7.13 + blade.w * 3.7)) * height;
        float spin = clump.w * 6.2831;
        vec2 root = vec2(cos(spin) * blade.x - sin(spin) * blade.y, sin(spin) * blade.x + cos(spin) * blade.y);
        root *= ${fill ? "1.5" : "1.0 + 1.6 * (1.0 - keep)"};
        vec2 sway = windAt(clumpWorld, clump.w) * (0.1 + height * 0.55) * height * 2.2;
        vec3 local = vec3(clump.x + root.x, 0.0, clump.y + root.y);
        local.xz += facing * lean * t * t + across * side * width;
        local.y += height * t * (1.0 - 0.18 * t);
        vec3 bent = normalize(vec3(facing.x * 0.9, 0.55, facing.y * 0.9));
        vec3 objectNormal = normalize(mix(vec3(0.0, 1.0, 0.0), bent + vec3(across.x, 0.0, across.y) * side * 0.5, 0.42));
        // 噪声取色较贵，已缩没的草丛不必计算。
        vGrassAlbedo = height < 0.004 ? vec3(0.0) : grassAlbedo(tones, cover.b) * mix(0.8, 1.22, clump.w);
        vGrassAlbedo = mix(vGrassAlbedo, vec3(0.27, 0.225, 0.1), step(0.9, fract(clump.w * 13.7 + blade.w * 5.0)) * 0.6);
        vGrass = vec4(t, height, clump.w, alive);
      `)
      .replace("#include <begin_vertex>", "vec3 transformed = local;")
      .replace("#include <project_vertex>", /* glsl */ `
        vec4 grassWorld = modelMatrix * vec4(transformed, 1.0);
        grassWorld.xz += sway * t * t;
        vGrassWorld = grassWorld.xyz;
        vec4 mvPosition = viewMatrix * grassWorld;
        gl_Position = projectionMatrix * mvPosition;
        // 缩没的草丛直接移出裁剪空间，不产生碎三角形。
        if (height < 0.004) gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
      `)
      .replace("#include <worldpos_vertex>", "vec4 worldPosition = grassWorld;");
    shader.fragmentShader = shader.fragmentShader
      .replace("#include <common>", /* glsl */ `#include <common>
        varying vec4 vGrass;
        varying vec3 vGrassAlbedo;
        varying vec3 vGrassWorld;
        uniform vec3 uSunDirection;
      `)
      .replace("#include <map_fragment>", /* glsl */ `
        // 草根被彼此遮挡而偏暗，叶尖更亮更黄；逆光时叶片透光。
        float depthShade = mix(0.34, 1.0, smoothstep(0.0, 0.75, vGrass.x));
        vec3 grassView = normalize(cameraPosition - vGrassWorld);
        float back = pow(max(dot(grassView, -normalize(vec3(uSunDirection.x, uSunDirection.y * 0.35, uSunDirection.z))), 0.0), 3.0);
        diffuseColor.rgb = vGrassAlbedo * depthShade * mix(vec3(0.92, 0.95, 0.9), vec3(1.5, 1.42, 1.15), vGrass.x);
        diffuseColor.rgb *= 1.0 + back * vec3(1.5, 1.35, 0.5) * vGrass.x;
      `)
      .replace("float faceDirection = gl_FrontFacing ? 1.0 : - 1.0;", "float faceDirection = 1.0;")
      .replace("#include <normal_fragment_begin>", THREE.ShaderChunk.normal_fragment_begin.replace(
        "float faceDirection = gl_FrontFacing ? 1.0 : - 1.0;", "float faceDirection = 1.0;",
      ));
  };
  material.customProgramCacheKey = () => (fill ? "cottage-grass-fill" : "cottage-grass");
  return material;
}

export function createGrassField(shared: SharedUniforms) {
  const material = grassMaterial(shared);
  const base = clumpGeometry();
  const instances = clumpInstances(CLUMPS, CHUNK);
  const group = new THREE.Group();
  const chunks: { mesh: THREE.Mesh; geometry: THREE.InstancedBufferGeometry; x: number; z: number }[] = [];
  const extent = 80;
  const count = Math.ceil((extent * 2) / CHUNK);
  const rand = seeded(9);
  for (let ix = 0; ix < count; ix += 1) {
    for (let iz = 0; iz < count; iz += 1) {
      const x = YARD_CENTER.x - extent + (ix + 0.5) * CHUNK;
      const z = YARD_CENTER.z - extent + (iz + 0.5) * CHUNK;
      const geometry = new THREE.InstancedBufferGeometry();
      geometry.setAttribute("position", base.position);
      geometry.setAttribute("blade", base.blade);
      geometry.setAttribute("clump", instances);
      geometry.setIndex(base.levels[2]);
      geometry.instanceCount = 0;
      geometry.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 0.2, 0), CHUNK * 0.75);
      const mesh = new THREE.Mesh(geometry, material);
      mesh.position.set(x, GROUND_LEVEL, z);
      mesh.rotation.y = Math.floor(rand() * 4) * Math.PI * 0.5;
      mesh.updateMatrixWorld();
      mesh.matrixAutoUpdate = false;
      mesh.receiveShadow = true;
      mesh.visible = false;
      mesh.renderOrder = 1;
      group.add(mesh);
      chunks.push({ mesh, geometry, x, z });
    }
  }

  // 底草只有镜头附近几块，随镜头按格子挪动。
  const fillMaterial = grassMaterial(shared, true);
  const fillInstances = clumpInstances(FILL_CLUMPS, FILL_CHUNK);
  const fillSpan = Math.ceil(FILL_REACH / FILL_CHUNK);
  const fills: typeof chunks = [];
  for (let ix = -fillSpan; ix <= fillSpan; ix += 1) {
    for (let iz = -fillSpan; iz <= fillSpan; iz += 1) {
      const geometry = new THREE.InstancedBufferGeometry();
      geometry.setAttribute("position", base.position);
      geometry.setAttribute("blade", base.blade);
      geometry.setAttribute("clump", fillInstances);
      geometry.setIndex(base.levels[1]);
      geometry.instanceCount = 0;
      geometry.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 0.1, 0), FILL_CHUNK * 0.75);
      const mesh = new THREE.Mesh(geometry, fillMaterial);
      mesh.matrixAutoUpdate = false;
      mesh.receiveShadow = true;
      mesh.visible = false;
      mesh.renderOrder = 1;
      group.add(mesh);
      fills.push({ mesh, geometry, x: ix * FILL_CHUNK, z: iz * FILL_CHUNK });
    }
  }

  return {
    group,
    update(camera: THREE.Vector3, quality: number) {
      const cx = Math.round(camera.x / FILL_CHUNK) * FILL_CHUNK;
      const cz = Math.round(camera.z / FILL_CHUNK) * FILL_CHUNK;
      for (const { mesh, geometry, x, z } of fills) {
        const dx = Math.max(0, Math.abs(camera.x - cx - x) - FILL_CHUNK * 0.5);
        const dz = Math.max(0, Math.abs(camera.z - cz - z) - FILL_CHUNK * 0.5);
        const near = Math.hypot(dx, dz, camera.y - GROUND_LEVEL);
        const keep = 1 - THREE.MathUtils.smoothstep(near, 2.6, FILL_REACH);
        mesh.visible = keep > 0.01;
        if (!mesh.visible) continue;
        geometry.instanceCount = Math.ceil(FILL_CLUMPS * keep * quality);
        mesh.position.set(cx + x, GROUND_LEVEL, cz + z);
        mesh.updateMatrix();
        mesh.updateMatrixWorld(true);
      }
      for (const chunk of chunks) {
        const dx = Math.max(0, Math.abs(camera.x - chunk.x) - CHUNK * 0.5);
        const dz = Math.max(0, Math.abs(camera.z - chunk.z) - CHUNK * 0.5);
        const near = Math.hypot(dx, dz);
        chunk.mesh.visible = near < REACH;
        if (chunk.mesh.visible) {
          chunk.geometry.setIndex(base.levels[near < 6 ? 0 : near < 15 ? 1 : 2]);
          chunk.geometry.instanceCount = Math.ceil(CLUMPS * densityAt(near) * quality);
        }
      }
    },
    dispose() {
      for (const chunk of chunks) chunk.geometry.dispose();
      material.dispose();
      for (const fill of fills) fill.geometry.dispose();
      fillMaterial.dispose();
    },
  };
}
