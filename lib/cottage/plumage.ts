/**
 * 母鸡羽毛：在身体网格上铺真正的羽片，让轮廓毛茸茸、羽毛层层相叠。
 *
 * 贴图的 u 从头到尾展开，所以 u 的增长方向就是羽毛的顺向；羽片继承所在位置的骨骼权重，
 * 与身体一起走动。身体与羽片共用同一套染色，三只鸡可以有不同毛色。
 */
import * as THREE from "three";
import { seeded } from "@/lib/cottage/random";

export type HenCoat = {
  /** 染色后的线性颜色；strength 为 0 时保留贴图原色。 */
  dye: [number, number, number];
  strength: number;
  /** 每片羽毛上深色横纹的强度。 */
  bars: number;
};

export const CHESTNUT: HenCoat = { dye: [0, 0, 0], strength: 0, bars: 0 };
export const BUFF: HenCoat = { dye: [0.42, 0.22, 0.075], strength: 0.85, bars: 0.12 };
export const SPECKLED: HenCoat = { dye: [0.4, 0.38, 0.34], strength: 0.95, bars: 0.85 };

const COUNT = 3200;
const ROWS = 3;
/** 绑定姿势下的高度：以上是脸，以下是小腿与脚，都不长羽毛。 */
const FACE_Y = 10.9;
const SHANK_Y = 2.3;
const BODY_U = 0.6;

const DYE_GLSL = /* glsl */ `
  uniform vec3 uDye;
  uniform float uDyeStrength;
  vec3 dyeCoat(vec3 c, float amount) {
    float l = dot(c, vec3(0.35, 0.5, 0.15));
    return mix(c, uDye * clamp(l / 0.075, 0.22, 1.9), amount * uDyeStrength);
  }
`;

const cache = new WeakMap<THREE.BufferGeometry, THREE.BufferGeometry>();

function buildFeathers(body: THREE.BufferGeometry): THREE.BufferGeometry {
  const cached = cache.get(body);
  if (cached) return cached;
  const position = body.getAttribute("position") as THREE.BufferAttribute;
  const normal = body.getAttribute("normal") as THREE.BufferAttribute;
  const uv = body.getAttribute("uv") as THREE.BufferAttribute;
  const skinIndex = body.getAttribute("skinIndex");
  const skinWeight = body.getAttribute("skinWeight");
  const index = body.getIndex();
  if (!index) throw new Error("母鸡网格缺少索引");

  const p = [0, 1, 2].map(() => new THREE.Vector3());
  const t = [0, 1, 2].map(() => new THREE.Vector2());
  const e1 = new THREE.Vector3();
  const e2 = new THREE.Vector3();
  type Face = { ids: number[]; flow: THREE.Vector3; total: number };
  const faces: Face[] = [];
  let total = 0;
  for (let i = 0; i < index.count; i += 3) {
    const ids = [index.getX(i), index.getX(i + 1), index.getX(i + 2)];
    ids.forEach((id, k) => {
      p[k].fromBufferAttribute(position, id);
      t[k].fromBufferAttribute(uv, id);
    });
    if (t.some((c) => c.x > BODY_U) || p.some((c) => c.y > FACE_Y || c.y < SHANK_Y)) continue;
    e1.subVectors(p[1], p[0]);
    e2.subVectors(p[2], p[0]);
    const du1 = t[1].x - t[0].x, dv1 = t[1].y - t[0].y;
    const du2 = t[2].x - t[0].x, dv2 = t[2].y - t[0].y;
    const det = du1 * dv2 - du2 * dv1;
    const area = new THREE.Vector3().crossVectors(e1, e2).length() * 0.5;
    if (Math.abs(det) < 1e-9 || area < 1e-6) continue;
    const flow = e1.clone().multiplyScalar(dv2 / det).addScaledVector(e2, -dv1 / det).normalize();
    // 躯干上的羽毛整体向后向下贴，避免展开图边缘处乱翘。
    flow.add(new THREE.Vector3(0, -0.35, -0.45)).normalize();
    // 颈部羽毛更细更密。
    total += area * (t[0].x < 0.25 ? 2.8 : 1);
    faces.push({ ids, flow, total });
  }

  const rand = seeded(417);
  const out = { position: [] as number[], normal: [] as number[], uv: [] as number[], plume: [] as number[], index: [] as number[], skinIndex: [] as number[], skinWeight: [] as number[] };
  const root = new THREE.Vector3();
  const n = new THREE.Vector3();
  const side = new THREE.Vector3();
  const along = new THREE.Vector3();
  const v = new THREE.Vector3();
  const shade = new THREE.Vector3();
  for (let i = 0; i < COUNT; i += 1) {
    const pick = rand() * total;
    let lo = 0, hi = faces.length - 1;
    while (lo < hi) {
      const mid = (lo + hi) >> 1;
      if (faces[mid].total < pick) lo = mid + 1;
      else hi = mid;
    }
    const face = faces[lo];
    let a = rand(), b = rand();
    if (a + b > 1) { a = 1 - a; b = 1 - b; }
    const w = [1 - a - b, a, b];
    root.set(0, 0, 0);
    n.set(0, 0, 0);
    let u = 0, vv = 0;
    face.ids.forEach((id, k) => {
      root.addScaledVector(v.fromBufferAttribute(position, id), w[k]);
      n.addScaledVector(v.fromBufferAttribute(normal, id), w[k]);
      u += uv.getX(id) * w[k];
      vv += uv.getY(id) * w[k];
    });
    n.normalize();
    along.copy(face.flow).addScaledVector(n, -face.flow.dot(n)).normalize();
    side.crossVectors(n, along).normalize();
    along.addScaledVector(side, (rand() - 0.5) * 0.35).normalize();
    side.crossVectors(n, along).normalize();
    // 脖颈细密，越往背后越宽长。
    const back = THREE.MathUtils.smoothstep(u, 0.16, 0.5) * THREE.MathUtils.smoothstep(u + (9 - root.y) * 0.05, 0.1, 0.3);
    const size = 0.8 + rand() * 0.45;
    const length = THREE.MathUtils.lerp(0.62, 1.35, back) * size;
    const width = THREE.MathUtils.lerp(0.13, 0.36, back) * size;
    const lift = 0.05 + rand() * 0.1;
    const owner = face.ids[w.indexOf(Math.max(...w))];
    const tone = rand();
    const base = out.position.length / 3;
    for (let r = 0; r <= ROWS; r += 1) {
      const s = r / ROWS;
      for (const x of [-1, 0, 1]) {
        v.copy(root)
          .addScaledVector(along, s * length)
          .addScaledVector(side, x * width)
          .addScaledVector(n, 0.03 + length * lift * s * (1.6 - s) - Math.abs(x) * width * 0.22);
        shade.copy(n).addScaledVector(side, x * 0.45).addScaledVector(along, 0.25 * s).normalize();
        out.position.push(v.x, v.y, v.z);
        out.normal.push(shade.x, shade.y, shade.z);
        out.uv.push(u, vv);
        out.plume.push(x, s, tone);
        for (let k = 0; k < 4; k += 1) {
          out.skinIndex.push(skinIndex.getComponent(owner, k));
          out.skinWeight.push(skinWeight.getComponent(owner, k));
        }
      }
    }
    for (let r = 0; r < ROWS; r += 1) {
      for (const c of [0, 1]) {
        const q = base + r * 3 + c;
        out.index.push(q, q + 1, q + 3, q + 1, q + 4, q + 3);
      }
    }
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute("position", new THREE.Float32BufferAttribute(out.position, 3));
  geometry.setAttribute("normal", new THREE.Float32BufferAttribute(out.normal, 3));
  geometry.setAttribute("uv", new THREE.Float32BufferAttribute(out.uv, 2));
  geometry.setAttribute("plume", new THREE.Float32BufferAttribute(out.plume, 3));
  geometry.setAttribute("skinIndex", new THREE.Uint16BufferAttribute(out.skinIndex, 4));
  geometry.setAttribute("skinWeight", new THREE.Float32BufferAttribute(out.skinWeight, 4));
  geometry.setIndex(out.index);
  cache.set(body, geometry);
  return geometry;
}

function dyeUniforms(coat: HenCoat) {
  return { uDye: { value: new THREE.Vector3(...coat.dye) }, uDyeStrength: { value: coat.strength }, uBars: { value: coat.bars } };
}

function bodyMaterial(source: THREE.MeshStandardMaterial, coat: HenCoat): THREE.MeshStandardMaterial {
  const material = source.clone();
  material.roughness = 0.82;
  material.metalness = 0;
  material.envMapIntensity = 1;
  material.side = THREE.FrontSide;
  material.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, dyeUniforms(coat));
    shader.vertexShader = shader.vertexShader
      .replace("#include <common>", "#include <common>\nvarying float vBindY;")
      .replace("#include <begin_vertex>", "#include <begin_vertex>\nvBindY = position.y;");
    shader.fragmentShader = shader.fragmentShader
      .replace("#include <common>", `#include <common>\nvarying float vBindY;\n${DYE_GLSL}`)
      .replace("#include <map_fragment>", /* glsl */ `#include <map_fragment>
        // 只染身体与大腿；脸、冠和脚保留原色。
        float coat = smoothstep(${(SHANK_Y - 0.5).toFixed(1)}, ${SHANK_Y.toFixed(1)}, vBindY) * (1.0 - smoothstep(${(FACE_Y - 0.3).toFixed(1)}, ${(FACE_Y + 0.2).toFixed(1)}, vBindY));
        diffuseColor.rgb = dyeCoat(diffuseColor.rgb, coat) * mix(1.0, 0.62, coat);
      `);
  };
  material.customProgramCacheKey = () => "cottage-hen-body";
  return material;
}

function featherMaterial(map: THREE.Texture | null, coat: HenCoat): THREE.MeshStandardMaterial {
  const material = new THREE.MeshStandardMaterial({ map, roughness: 0.68, metalness: 0, side: THREE.DoubleSide, alphaTest: 0.5 });
  material.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, dyeUniforms(coat));
    shader.vertexShader = shader.vertexShader
      .replace("#include <common>", "#include <common>\nattribute vec3 plume;\nvarying vec3 vPlume;")
      .replace("#include <begin_vertex>", "#include <begin_vertex>\nvPlume = plume;");
    shader.fragmentShader = shader.fragmentShader
      .replace("#include <common>", `#include <common>\nvarying vec3 vPlume;\nuniform float uBars;\n${DYE_GLSL}`)
      .replace("#include <map_fragment>", /* glsl */ `#include <map_fragment>
        {
          float x = abs(vPlume.x), t = vPlume.y;
          // 圆头羽片，边缘有细小的分叉。
          float outline = sqrt(max(0.0, 1.0 - pow(max(0.0, (t - 0.62) / 0.38), 2.0))) * smoothstep(-0.25, 0.3, t);
          float barb = sin((t * 2.0 - x * 0.7) * 58.0 + vPlume.z * 40.0);
          diffuseColor.a = step(x, outline * (0.93 + 0.07 * barb));
          vec3 c = dyeCoat(diffuseColor.rgb, 1.0);
          c *= mix(0.42, 1.2, smoothstep(0.1, 0.95, t)) * (0.82 + 0.4 * vPlume.z) * (1.0 + 0.1 * barb);
          c *= 1.0 + 0.45 * (1.0 - smoothstep(0.03, 0.12, x));
          float band = smoothstep(-0.15, 0.25, sin(t * 15.0 + x * 1.2 + vPlume.z * 2.0));
          diffuseColor.rgb = mix(c, c * mix(vec3(0.16, 0.15, 0.16), vec3(1.0), band), uBars);
        }
      `)
      .replace("float faceDirection = gl_FrontFacing ? 1.0 : - 1.0;", "float faceDirection = 1.0;")
      .replace("#include <normal_fragment_begin>", THREE.ShaderChunk.normal_fragment_begin.replace(
        "float faceDirection = gl_FrontFacing ? 1.0 : - 1.0;", "float faceDirection = 1.0;",
      ));
  };
  material.customProgramCacheKey = () => "cottage-hen-feather";
  return material;
}

/** 给克隆出来的母鸡换上羽毛，返回需要销毁的材质。 */
export function featherHen(root: THREE.Object3D, coat: HenCoat): THREE.Material[] {
  const created: THREE.Material[] = [];
  const bodies: THREE.SkinnedMesh[] = [];
  root.traverse((object) => {
    if (!(object instanceof THREE.SkinnedMesh)) return;
    object.castShadow = true;
    object.receiveShadow = true;
    if ((object.material as THREE.Material).name === "ChickenPBR") bodies.push(object);
  });
  for (const body of bodies) {
    const source = body.material as THREE.MeshStandardMaterial;
    const skin = bodyMaterial(source, coat);
    const feather = featherMaterial(source.map, coat);
    const mesh = new THREE.SkinnedMesh(buildFeathers(body.geometry), feather);
    mesh.position.copy(body.position);
    mesh.quaternion.copy(body.quaternion);
    mesh.scale.copy(body.scale);
    mesh.bind(body.skeleton, body.bindMatrix);
    mesh.receiveShadow = true;
    mesh.frustumCulled = false;
    body.material = skin;
    body.parent?.add(mesh);
    created.push(skin, feather);
  }
  return created;
}
