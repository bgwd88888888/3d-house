/**
 * 小院人物的材质与站姿：皮肤有次表面透红，衣服换成乡间的粗花呢、羊毛衫与牛仔布。
 * 只处理克隆体，不改动合院共用的原始模型。
 */
import * as THREE from "three";
import { NOISE_GLSL } from "@/lib/cottage/terrain";

type Look = "skin" | "hair" | "sweater" | "suit" | "denim" | "plain";

const LOOKS: Record<string, Look> = {
  AvatarBody: "skin",
  AvatarHead: "skin",
  Body: "skin",
  Head: "skin",
  avaturn_hair_0_material: "hair",
  avaturn_hair_1_material: "hair",
  outfit_top: "sweater",
  outfit_bottom: "denim",
  avaturn_look_0_material: "suit",
};

/** 织物近看有纱线，远看自动淡出，避免闪烁。 */
const CLOTH_GLSL = /* glsl */ `
  varying float vTrousers;
  ${NOISE_GLSL}
  float threadFade(vec2 q) { vec2 w = fwidth(q); return 1.0 - smoothstep(0.25, 0.9, max(w.x, w.y)); }
`;

const ALBEDO: Partial<Record<Look, string>> = {
  sweater: /* glsl */ `
    {
      // 胸前素材商标处改取下方的素面织物，再整体换成燕麦灰羊毛色。
      vec2 inside = smoothstep(vec2(0.485, 0.575), vec2(0.5, 0.588), vMapUv) * (1.0 - smoothstep(vec2(0.72, 0.65), vec2(0.735, 0.663), vMapUv));
      vec3 cloth = texture2D(map, vMapUv + vec2(0.0, 0.095 * step(0.001, inside.x * inside.y))).rgb;
      float shade = clamp(cloth.g / 0.177, 0.45, 1.6);
      vec2 q = vMapUv * vec2(210.0, 150.0);
      float rib = abs(fract(q.x) - 0.5) * 2.0;
      float stitch = abs(fract(q.y + rib * 0.5) - 0.5) * 2.0;
      float heather = gNoise(vMapUv * 330.0) * 0.6 + gNoise(vMapUv * 90.0) * 0.4;
      diffuseColor.rgb = mix(vec3(0.17, 0.145, 0.105), vec3(0.33, 0.29, 0.22), heather) * shade;
      diffuseColor.rgb *= mix(0.86, mix(0.55, 1.12, rib * 0.65 + stitch * 0.35), threadFade(q));
    }
  `,
  suit: /* glsl */ `
    {
      float light = dot(diffuseColor.rgb, vec3(0.333));
      float dark = 1.0 - smoothstep(0.12, 0.3, light);
      float shade = clamp(light / 0.037, 0.35, 1.5);
      // 人字呢：斜纹每隔一段反向。
      vec2 q = vMapUv * 260.0;
      float column = q.x / 9.0;
      float twill = abs(fract((q.y + abs(fract(column) - 0.5) * 18.0) * 0.5) - 0.5) * 2.0;
      float fleck = gNoise(vMapUv * 420.0);
      vec3 tweed = mix(vec3(0.075, 0.056, 0.034), vec3(0.2, 0.155, 0.098), mix(0.5, twill, threadFade(q)) * 0.65 + fleck * 0.35);
      tweed = mix(tweed, vec3(0.2, 0.085, 0.035), step(0.86, gNoise(vMapUv * 260.0 + 8.0)) * 0.5);
      vec3 cord = vec3(0.036, 0.042, 0.055) * mix(0.8, 1.25, gNoise(vMapUv * vec2(300.0, 40.0)));
      vec3 outfit = mix(tweed, cord, step(0.5, vTrousers));
      diffuseColor.rgb = mix(diffuseColor.rgb * vec3(0.98, 0.95, 0.88), outfit * shade, dark);
    }
  `,
  denim: /* glsl */ `
    {
      vec2 q = vMapUv * 420.0;
      float twill = abs(fract((q.x + q.y) * 0.5) - 0.5) * 2.0;
      float l = dot(diffuseColor.rgb, vec3(0.3, 0.5, 0.2));
      diffuseColor.rgb = mix(vec3(l), diffuseColor.rgb, 0.62) * vec3(1.1, 1.05, 0.95);
      diffuseColor.rgb *= mix(1.0, mix(0.78, 1.2, twill), threadFade(q));
    }
  `,
  skin: /* glsl */ `
    diffuseColor.rgb *= vec3(0.8, 0.715, 0.68);
  `,
  hair: /* glsl */ `
    {
      float l = dot(diffuseColor.rgb, vec3(0.35, 0.45, 0.2));
      diffuseColor.rgb = mix(vec3(l) * vec3(1.5, 0.84, 0.44), diffuseColor.rgb, 0.12);
    }
  `,
};

/** 直射光越过明暗交界线后先透出红色；directLight 此时已带上投影。 */
const SKIN_LIGHT = /* glsl */ `
  #if NUM_DIR_LIGHTS > 0
  {
    float facing = dot(normal, directLight.direction);
    vec3 spread = vec3(0.26, 0.1, 0.055);
    vec3 wrapped = clamp((facing + spread) / (1.0 + spread), 0.0, 1.0);
    reflectedLight.directDiffuse += max(wrapped * wrapped - max(facing, 0.0), 0.0) * directLight.color * diffuseColor.rgb * RECIPROCAL_PI;
  }
  #endif
`;

/** 羊毛与呢料的绒毛在掠射角泛亮。 */
const FUZZ_LIGHT = /* glsl */ `
  {
    float rim = pow(1.0 - clamp(dot(normal, normalize(vViewPosition)), 0.0, 1.0), 3.0);
    reflectedLight.indirectDiffuse *= 1.0 + rim * 0.9;
    reflectedLight.directDiffuse *= 1.0 + rim * 0.5;
  }
`;

function finishMaterial(source: THREE.MeshStandardMaterial): THREE.MeshStandardMaterial {
  const look = LOOKS[source.name] ?? "plain";
  const material = source.clone();
  material.metalness = 0;
  material.metalnessMap = null;
  material.envMapIntensity = 1;
  if (look === "skin") {
    material.roughness = material.roughnessMap ? 0.95 : 0.52;
  } else if (look === "hair") {
    material.roughness = 0.58;
  } else if (look !== "plain") {
    material.roughness = 0.94;
    material.roughnessMap = null;
    material.normalScale.multiplyScalar(1.35);
  } else {
    material.roughness = Math.max(0.3, Math.min(material.roughness, 0.8));
  }
  if (look === "plain") return material;
  material.onBeforeCompile = (shader) => {
    shader.vertexShader = shader.vertexShader
      .replace("#include <common>", "#include <common>\nattribute float trousers;\nvarying float vTrousers;")
      .replace("#include <begin_vertex>", "#include <begin_vertex>\nvTrousers = trousers;");
    shader.fragmentShader = shader.fragmentShader
      .replace("#include <common>", `#include <common>\n${CLOTH_GLSL}`)
      .replace("#include <map_fragment>", `#include <map_fragment>\n${ALBEDO[look] ?? ""}`)
      .replace("#include <lights_fragment_end>", `#include <lights_fragment_end>\n${look === "skin" ? SKIN_LIGHT : look === "hair" ? "" : FUZZ_LIGHT}`);
  };
  material.customProgramCacheKey = () => `cottage-person-${look}`;
  return material;
}

/**
 * 标出长裤：外套与长裤同在一个网格里，按连通块区分，最低点垂到脚踝的那一块是长裤。
 */
function markTrousers(geometry: THREE.BufferGeometry): void {
  if (geometry.hasAttribute("trousers")) return;
  const position = geometry.getAttribute("position");
  const index = geometry.getIndex();
  const parent = Array.from({ length: position.count }, (_, i) => i);
  const find = (i: number): number => {
    while (parent[i] !== i) {
      parent[i] = parent[parent[i]];
      i = parent[i];
    }
    return i;
  };
  // 贴图接缝处同一位置有多个顶点，先并到一起。
  const seen = new Map<string, number>();
  for (let i = 0; i < position.count; i += 1) {
    const key = `${position.getX(i).toFixed(5)},${position.getY(i).toFixed(5)},${position.getZ(i).toFixed(5)}`;
    const first = seen.get(key);
    if (first === undefined) seen.set(key, i);
    else parent[find(i)] = find(first);
  }
  if (index) {
    for (let i = 0; i < index.count; i += 3) {
      const a = find(index.getX(i));
      parent[find(index.getX(i + 1))] = a;
      parent[find(index.getX(i + 2))] = a;
    }
  }
  const lowest = new Map<number, number>();
  for (let i = 0; i < position.count; i += 1) {
    const root = find(i);
    lowest.set(root, Math.min(lowest.get(root) ?? Infinity, position.getY(i)));
  }
  const flags = new Float32Array(position.count);
  for (let i = 0; i < position.count; i += 1) flags[i] = lowest.get(find(i))! < 0.3 ? 1 : 0;
  geometry.setAttribute("trousers", new THREE.BufferAttribute(flags, 1));
}

/** 换上小院材质，返回需要销毁的材质。 */
export function dressCharacter(root: THREE.Object3D): THREE.Material[] {
  const created: THREE.Material[] = [];
  root.traverse((object) => {
    if (!(object instanceof THREE.Mesh)) return;
    object.castShadow = true;
    object.receiveShadow = true;
    if (!(object.material instanceof THREE.MeshStandardMaterial)) return;
    if (LOOKS[object.material.name] === "suit") markTrousers(object.geometry);
    object.material = finishMaterial(object.material);
    created.push(object.material);
  });
  return created;
}

/**
 * 站姿：把整个步行循环的骨骼姿态平均，双腿自然并拢，再加上呼吸与缓慢的张望。
 * 直接冻结步行首帧会停在跨步的一瞬。
 */
export function buildStandingClip(walk: THREE.AnimationClip): THREE.AnimationClip {
  const DURATION = 9;
  const KEYS = 37;
  const times = Array.from({ length: KEYS }, (_, i) => (i / (KEYS - 1)) * DURATION);
  const q = new THREE.Quaternion();
  const turn = new THREE.Quaternion();
  const euler = new THREE.Euler();
  const tracks = walk.tracks.flatMap((track) => {
    const size = track.getValueSize();
    if (track.name === "Hips.position") {
      let top = -Infinity;
      for (let i = 1; i < track.values.length; i += size) top = Math.max(top, track.values[i]);
      return [new THREE.VectorKeyframeTrack(track.name, [0, DURATION], [0, top, 0, 0, top, 0])];
    }
    if (!track.name.endsWith(".quaternion")) return [];
    const mean = [0, 0, 0, 0];
    for (let i = 0; i < track.values.length; i += 4) {
      const flip = track.values[i] * track.values[0] + track.values[i + 1] * track.values[1]
        + track.values[i + 2] * track.values[2] + track.values[i + 3] * track.values[3] < 0 ? -1 : 1;
      for (let k = 0; k < 4; k += 1) mean[k] += track.values[i + k] * flip;
    }
    q.set(mean[0], mean[1], mean[2], mean[3]).normalize();
    const bone = track.name.slice(0, -".quaternion".length);
    const values = times.flatMap((time) => {
      const phase = (time / DURATION) * Math.PI * 2;
      const breath = Math.sin(phase * 3);
      if (bone === "Spine1" || bone === "Spine2") euler.set(breath * 0.008, 0, 0);
      else if (bone === "Head") euler.set(-0.02 + breath * 0.006, Math.sin(phase) * 0.22 + Math.sin(phase * 2 + 1) * 0.08, 0);
      else if (bone === "Neck") euler.set(0, Math.sin(phase) * 0.1, 0);
      else euler.set(0, 0, 0);
      return turn.setFromEuler(euler).premultiply(q).toArray();
    });
    return [new THREE.QuaternionKeyframeTrack(track.name, times, values)];
  });
  return new THREE.AnimationClip("Idle", DURATION, tracks);
}
