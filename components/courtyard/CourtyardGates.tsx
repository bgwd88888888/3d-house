"use client";

/** 广亮大门、垂花门，以及门前的石狮、匾额与灯笼。 */
import { useGLTF } from "@react-three/drei";
import { useFrame } from "@react-three/fiber";
import { useEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { Assembly } from "@/components/courtyard/CourtyardMaterials";
import { COTTAGE_WEATHER } from "@/lib/cottage/atmosphere";
import { weather as weathered } from "@/lib/cottage/houseMaterials";
import { buildBlessings, buildFlowerGate, FLOWER_CUBS } from "@/lib/courtyard/flowerGate";
import { buildGate, buildLanternSilk, GATE_CUBS, PLAQUE_POSE } from "@/lib/courtyard/gate";
import { LIONS } from "@/lib/courtyard/layout";
import { buildPlaque, createBlessingMap, createPlaqueMaps, createSilkMaps, toGiltUv } from "@/lib/courtyard/plaque";
import type { WeatherKind } from "@/lib/weatherPresets";

const LION_URL = "/models/stone-lion/guardian-lions-pair.glb";
/** 原模型连座高 2 米。 */
const LION_SCALE = 0.95;
/** 白天绸面透过来的天光，与黄昏的烛火。 */
const GLOW = { day: 0.07, dusk: 1.5 } as const;

useGLTF.preload(LION_URL);

/** 大理石狮：迎风面洗得发白，凹处积垢发黑，座脚返潮生苔。 */
const LION_WEATHER = /* glsl */ `
  float broad = wFbm(wp * 1.7), mid = wFbm(wp * 7.0 + 3.0), fine = wNoise(wp * 85.0);
  float hollow = vColor.r;
  vec3 clean = mix(vec3(0.2, 0.196, 0.182), vec3(0.32, 0.314, 0.292), broad);
  float streak = wFbm(vec3(wp.x * 9.0, wp.y * 0.9, wp.z * 9.0));
  float grime = clamp(hollow * 1.1 + smoothstep(0.5, 0.78, streak) * 0.5 + smoothstep(0.48, 0.72, mid) * 0.3 - 0.06, 0.0, 1.0);
  diffuseColor.rgb = mix(clean, vec3(0.04, 0.04, 0.037), grime * 0.86) * (0.87 + 0.26 * fine);
  float vein = smoothstep(0.035, 0.0, abs(wFbm(wp * 2.4 + 11.0) - 0.5));
  diffuseColor.rgb *= 1.0 - 0.14 * vein;
  float foot = 1.0 - smoothstep(0.02, 0.42, wp.y + (mid - 0.5) * 0.35);
  diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.08, 0.079, 0.06), foot * 0.6);
  float lichen = smoothstep(0.66, 0.72, wFbm(wp * 15.0 + 21.0)) * smoothstep(0.0, 0.5, worldN.y);
  diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.2, 0.185, 0.115), lichen * 0.5);
`;

/** 每个顶点相对邻居的凹陷程度写进顶点色，雕刻的沟槽因此积得住污垢。 */
function carveHollows(source: THREE.BufferGeometry): THREE.BufferGeometry {
  const geometry = source.clone();
  geometry.computeVertexNormals();
  const position = geometry.getAttribute("position");
  const normal = geometry.getAttribute("normal");
  const index = geometry.getIndex();
  let depth = new Float32Array(position.count);
  if (index) {
    const count = new Float32Array(position.count);
    const a = new THREE.Vector3(), b = new THREE.Vector3(), n = new THREE.Vector3();
    const edges: [number, number][] = [];
    for (let i = 0; i < index.count; i += 3) for (let k = 0; k < 3; k += 1) edges.push([index.getX(i + k), index.getX(i + ((k + 1) % 3))]);
    for (const [p, q] of edges) {
      a.fromBufferAttribute(position, p);
      b.fromBufferAttribute(position, q).sub(a);
      n.fromBufferAttribute(normal, p);
      depth[p] += b.normalize().dot(n);
      count[p] += 1;
    }
    for (let i = 0; i < depth.length; i += 1) depth[i] /= count[i] || 1;
    // 沿网格扩散几遍，由单个顶点的凹凸变成沟槽的明暗。
    for (let pass = 0; pass < 3; pass += 1) {
      const next = Float32Array.from(depth);
      const weight = new Float32Array(depth.length).fill(1);
      for (const [p, q] of edges) { next[p] += depth[q]; weight[p] += 1; }
      depth = next.map((value, i) => value / weight[i]);
    }
  }
  const color = new Float32Array(position.count * 3);
  // 按分位数拉开对比：最深的一成沟槽全黑，凸面全净。
  const ranked = Float32Array.from(depth).sort();
  const [low, high] = [ranked[Math.floor(ranked.length * 0.4)], ranked[Math.floor(ranked.length * 0.9)]];
  depth.forEach((value, i) => color.fill(THREE.MathUtils.smoothstep(value, low, high), i * 3, i * 3 + 3));
  geometry.setAttribute("color", new THREE.BufferAttribute(color, 3));
  return geometry;
}

/** 模型没有 uv，石面的细麻点直接在世界空间扰动法线。 */
const LION_GRAIN = /* glsl */ `#include <normal_fragment_maps>
  vec3 pits = vec3(wNoise(vWorldPoint * 110.0), wNoise(vWorldPoint * 110.0 + 31.0), wNoise(vWorldPoint * 110.0 + 67.0)) - 0.5;
  normal = normalize(normal + pits * 0.26);
`;

function createLionMaterial() {
  const material = weathered(
    new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.82 }), "courtyard-lion", LION_WEATHER, "roughnessFactor = clamp(0.62 + grime * 0.3, 0.0, 1.0);",
  );
  const weatherPass = material.onBeforeCompile;
  material.onBeforeCompile = (shader, renderer) => {
    weatherPass.call(material, shader, renderer);
    shader.fragmentShader = shader.fragmentShader.replace("#include <normal_fragment_maps>", LION_GRAIN);
  };
  return material;
}

/** 石座顶面的高度，与并点的格子大小（均为模型尺寸）。 */
const PEDESTAL = 0.87, CELL = 0.062;

/** 截下石座以上的狮身，按格子并点减到约十分之一，摆到各处鼓石与桩头上。 */
function carveCubs(lion: THREE.BufferGeometry): THREE.BufferGeometry {
  const position = lion.getAttribute("position"), color = lion.getAttribute("color"), index = lion.getIndex();
  if (!index) throw new Error("石狮网格缺少索引");
  const slots = new Map<string, number>();
  const sums: [number, number, number, number, number][] = [];
  const faces: number[] = [];
  const slot = (i: number) => {
    const at = [position.getX(i), position.getY(i), position.getZ(i)];
    const key = at.map((v) => Math.floor(v / CELL)).join();
    const id = slots.get(key) ?? sums.push([0, 0, 0, 0, 0]) - 1;
    slots.set(key, id);
    [...at, color.getX(i), 1].forEach((value, k) => { sums[id][k] += value; });
    return id;
  };
  for (let i = 0; i < index.count; i += 3) {
    const corners = [0, 1, 2].map((k) => index.getX(i + k));
    if (corners.some((k) => position.getY(k) < PEDESTAL)) continue;
    const [a, b, c] = corners.map(slot);
    if (a !== b && b !== c && c !== a) faces.push(a, b, c);
  }
  const cub = new THREE.BufferGeometry();
  cub.setAttribute("position", new THREE.Float32BufferAttribute(sums.flatMap(([x, y, z, , n]) => [x / n, y / n - PEDESTAL, z / n]), 3));
  cub.setAttribute("color", new THREE.Float32BufferAttribute(sums.flatMap(([, , , tone, n]) => [tone / n, tone / n, tone / n]), 3));
  cub.setIndex(faces);
  cub.computeVertexNormals();
  const litter = [...GATE_CUBS, ...FLOWER_CUBS].map(({ x, y, z, scale }) => (
    cub.clone().applyMatrix4(new THREE.Matrix4().makeScale(scale, scale, scale).setPosition(x, y - 0.006, z))
  ));
  const merged = mergeGeometries(litter);
  for (const geometry of [cub, ...litter]) geometry.dispose();
  return merged;
}

function StoneLions() {
  const { scene } = useGLTF(LION_URL);
  const [geometry, cubs] = useMemo(() => {
    let mesh: THREE.Mesh | undefined;
    scene.traverse((object) => { if (object instanceof THREE.Mesh) mesh ??= object; });
    if (!mesh) throw new Error("石狮模型里没有网格");
    const lion = carveHollows(mesh.geometry);
    return [lion, carveCubs(lion)];
  }, [scene]);
  const material = useMemo(() => createLionMaterial(), []);
  useEffect(() => () => {
    geometry.dispose();
    cubs.dispose();
    material.dispose();
  }, [geometry, cubs, material]);
  // 西侧一只沿 x 镜像，两狮左右相对；负缩放时 three 会自动翻转正反面。
  return (
    <>
      {LIONS.map(({ x, z }) => (
        <mesh key={x} geometry={geometry} material={material} position={[x, -0.035, z]} scale={[x < 0 ? -LION_SCALE : LION_SCALE, LION_SCALE, LION_SCALE]} castShadow receiveShadow />
      ))}
      <mesh geometry={cubs} material={material} castShadow receiveShadow />
    </>
  );
}

function Plaque() {
  const maps = useMemo(() => createPlaqueMaps(), []);
  const parts = useMemo(() => buildPlaque().build().map(({ part, geometry }) => (part === "cut" ? toGiltUv(geometry) : geometry)), []);
  const material = useMemo(() => new THREE.MeshStandardMaterial({
    vertexColors: true, map: maps.map, normalMap: maps.normalMap, roughnessMap: maps.surfaceMap, metalnessMap: maps.surfaceMap, roughness: 1, metalness: 1,
  }), [maps]);
  useEffect(() => () => {
    material.dispose();
    for (const geometry of parts) geometry.dispose();
    for (const texture of Object.values(maps)) texture.dispose();
  }, [maps, material, parts]);
  return (
    <group position={PLAQUE_POSE.position} rotation={[PLAQUE_POSE.tilt, 0, 0]}>
      {parts.map((geometry) => <mesh key={geometry.uuid} geometry={geometry} material={material} castShadow receiveShadow />)}
    </group>
  );
}

function Lanterns({ weather }: { weather: WeatherKind }) {
  const maps = useMemo(() => createSilkMaps(), []);
  const [silk] = useMemo(() => buildLanternSilk().build(), []);
  const material = useMemo(() => new THREE.MeshStandardMaterial({
    map: maps.map, emissiveMap: maps.glow, emissive: "#ffffff", emissiveIntensity: GLOW.day, roughness: 0.75,
  }), [maps]);
  const lit = useRef(false);
  useEffect(() => () => {
    material.dispose();
    silk.geometry.dispose();
    maps.map.dispose();
    maps.glow.dispose();
  }, [maps, material, silk]);
  useFrame((_, delta) => {
    const goal = COTTAGE_WEATHER[weather].lampsLit ? GLOW.dusk : GLOW.day;
    /* eslint-disable react-hooks/immutability -- 逐帧推进灯笼亮度 */
    material.emissiveIntensity = THREE.MathUtils.damp(material.emissiveIntensity, goal, lit.current ? 1.6 : 60, Math.min(delta, 0.05));
    /* eslint-enable react-hooks/immutability */
    lit.current = true;
  });
  return <mesh geometry={silk.geometry} material={material} castShadow receiveShadow />;
}

function Blessings() {
  const map = useMemo(() => createBlessingMap(), []);
  const [paper] = useMemo(() => buildBlessings().build(), []);
  useEffect(() => () => {
    map.dispose();
    paper.geometry.dispose();
  }, [map, paper]);
  return (
    <mesh geometry={paper.geometry} receiveShadow>
      <meshStandardMaterial map={map} roughness={0.7} />
    </mesh>
  );
}

export function CourtyardGates({ weather }: { weather: WeatherKind }) {
  return (
    <>
      <Assembly build={buildGate} />
      <Assembly build={buildFlowerGate} />
      <StoneLions />
      <Plaque />
      <Lanterns weather={weather} />
      <Blessings />
    </>
  );
}
