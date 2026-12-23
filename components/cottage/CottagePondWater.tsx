"use client";

/** 池塘水面：两层反向流动的涟漪，平视映出天空，俯视透出浅水底。 */
import { useTexture } from "@react-three/drei";
import { useFrame, useThree } from "@react-three/fiber";
import { useEffect, useMemo } from "react";
import * as THREE from "three";
import { seeded } from "@/lib/cottage/random";
import { prepareTiledTextures } from "@/lib/cottage/textures";
import { GARDEN_POND, POND_WATER_POSITION, POND_WATER_TILT } from "@/lib/gardenPondLayout";
import { mergeGeometryParts } from "@/lib/mergeGeometryParts";

/** 浮叶：带缺口、边缘微翘的圆叶，成簇漂在背光一侧。 */
function buildLilyPads(): THREE.BufferGeometry {
  const rand = seeded(61);
  const parts: THREE.BufferGeometry[] = [];
  const clusters = [[-0.75, 0.35], [0.7, -0.45], [0.95, 0.4]];
  for (let i = 0; i < 26; i += 1) {
    const [cx, cz] = clusters[i % clusters.length];
    const radius = 0.075 + rand() * 0.085;
    const angle = rand() * Math.PI * 2;
    const spread = Math.sqrt(rand()) * 0.42;
    const pad = new THREE.RingGeometry(0.004, radius, 26, 3, rand() * 6, Math.PI * 2 - 0.32);
    pad.rotateX(-Math.PI / 2);
    const position = pad.getAttribute("position");
    const color = new Float32Array(position.count * 3);
    const tone = 0.75 + rand() * 0.5;
    for (let k = 0; k < position.count; k += 1) {
      const r = Math.hypot(position.getX(k), position.getZ(k)) / radius;
      position.setY(k, 0.012 * r ** 4 + Math.sin(k * 1.7) * 0.0012 * r);
      const vein = 0.86 + 0.14 * Math.sin(Math.atan2(position.getZ(k), position.getX(k)) * 13);
      color.set([(0.06 + 0.05 * r ** 5) * tone * vein, 0.115 * tone * vein, 0.03 * tone * vein], k * 3);
    }
    pad.setAttribute("color", new THREE.BufferAttribute(color, 3));
    pad.computeVertexNormals();
    pad.translate(cx + Math.cos(angle) * spread, 0.004 + i * 0.0004, cz + Math.sin(angle) * spread * 0.8);
    parts.push(pad);
  }
  const merged = mergeGeometryParts(parts);
  if (!merged) throw new Error("浮叶合并失败");
  return merged;
}

export function CottagePondWater() {
  const gl = useThree((state) => state.gl);
  const loaded = useTexture({ waves: "/textures/waternormals.jpg" });
  const textures = useMemo(() => prepareTiledTextures(loaded, gl, []), [gl, loaded]);
  const time = useMemo(() => ({ value: 0 }), []);
  const material = useMemo(() => {
    const water = new THREE.MeshStandardMaterial({ color: "#0e1d16", roughness: 0.05, metalness: 0, transparent: true, envMapIntensity: 0.88 });
    water.onBeforeCompile = (shader) => {
      Object.assign(shader.uniforms, { tWaves: { value: textures.waves }, uTime: time });
      shader.vertexShader = shader.vertexShader
        .replace("#include <common>", "#include <common>\nvarying vec2 vDisc;\nvarying vec3 vWater;")
        .replace("#include <begin_vertex>", "#include <begin_vertex>\nvDisc = position.xy;\nvWater = (modelMatrix * vec4(position, 1.0)).xyz;");
      shader.fragmentShader = shader.fragmentShader
        .replace("#include <common>", "#include <common>\nvarying vec2 vDisc;\nvarying vec3 vWater;\nuniform sampler2D tWaves;\nuniform float uTime;")
        .replace("#include <normal_fragment_maps>", /* glsl */ `
          vec2 a = texture2D(tWaves, vWater.xz * 0.55 + vec2(0.017, 0.011) * uTime).xy;
          vec2 b = texture2D(tWaves, vWater.zx * 0.83 - vec2(0.013, 0.019) * uTime).xy;
          vec2 slope = (a + b - 1.0) * 0.085;
          normal = normalize((viewMatrix * vec4(slope.x, 1.0, slope.y, 0.0)).xyz);
        `)
        .replace("#include <opaque_fragment>", /* glsl */ `
          float facing = saturate(dot(normal, normalize(vViewPosition)));
          float fresnel = 0.02 + 0.98 * pow(1.0 - facing, 5.0);
          float deep = 1.0 - smoothstep(0.35, 0.98, length(vDisc));
          diffuseColor.a = max(mix(0.42, 0.9, deep), fresnel);
          #include <opaque_fragment>
        `);
    };
    water.customProgramCacheKey = () => "cottage-pond";
    return water;
  }, [textures, time]);

  const pads = useMemo(() => buildLilyPads(), []);

  useEffect(() => () => material.dispose(), [material]);
  useEffect(() => () => pads.dispose(), [pads]);
  useEffect(() => () => textures.waves.dispose(), [textures]);
  useFrame((_, delta) => {
    /* eslint-disable react-hooks/immutability -- 逐帧推进涟漪 */
    time.value += Math.min(delta, 0.05);
    /* eslint-enable react-hooks/immutability */
  });

  return (
    <group position={POND_WATER_POSITION}>
      <mesh
        rotation={[-Math.PI / 2, POND_WATER_TILT, 0]}
        scale={[GARDEN_POND.waterRx * 1.07, GARDEN_POND.waterRz * 1.07, 1]}
        material={material}
        receiveShadow
      >
        <circleGeometry args={[1, 64]} />
      </mesh>
      <mesh geometry={pads} rotation={[0, 0, -POND_WATER_TILT]} receiveShadow>
        <meshStandardMaterial vertexColors roughness={0.42} side={THREE.DoubleSide} />
      </mesh>
    </group>
  );
}
