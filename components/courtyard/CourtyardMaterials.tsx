"use client";

/** 合院各部分共用一套材质；构件累加器的产物交给 Assembly 渲染。 */
import { useTexture } from "@react-three/drei";
import { useFrame, useThree } from "@react-three/fiber";
import { createContext, useContext, useEffect, useMemo, useRef, type ReactNode } from "react";
import * as THREE from "three";
import { COTTAGE_WEATHER, sunDirection } from "@/lib/cottage/atmosphere";
import { prepareTiledTextures } from "@/lib/cottage/textures";
import type { Builder, Part } from "@/lib/courtyard/builder";
import { createDecoTexture } from "@/lib/courtyard/decoration";
import {
  COURTYARD_COLOR_KEYS, COURTYARD_TEXTURES, createCourtyardMaterials, type CourtyardMaterials, type CourtyardUniforms,
} from "@/lib/courtyard/materials";
import type { WeatherKind } from "@/lib/weatherPresets";

const MaterialsContext = createContext<CourtyardMaterials | null>(null);

export function useCourtyardMaterials(): CourtyardMaterials {
  const materials = useContext(MaterialsContext);
  if (!materials) throw new Error("合院构件必须放在 CourtyardMaterialsProvider 内");
  return materials;
}

export function CourtyardMaterialsProvider({ weather, children }: { weather: WeatherKind; children: ReactNode }) {
  const gl = useThree((state) => state.gl);
  const loaded = useTexture(COURTYARD_TEXTURES);
  const textures = useMemo(() => prepareTiledTextures(loaded, gl, COURTYARD_COLOR_KEYS), [gl, loaded]);
  const deco = useMemo(() => createDecoTexture(), []);
  const uniforms = useMemo<CourtyardUniforms>(() => ({ uLamps: { value: 0 }, uInterior: { value: 0.1 } }), []);
  const materials = useMemo(() => createCourtyardMaterials(textures, deco, uniforms), [deco, textures, uniforms]);
  const lit = useRef(false);

  useEffect(() => () => {
    for (const material of Object.values(materials)) material.dispose();
  }, [materials]);
  useEffect(() => () => {
    for (const texture of [...Object.values(textures), deco]) texture.dispose();
  }, [deco, textures]);

  useFrame((_, delta) => {
    const preset = COTTAGE_WEATHER[weather];
    const step = Math.min(delta, 0.05);
    const day = preset.ambient * (0.05 + 0.12 * Math.max(0, sunDirection(preset).y));
    /* eslint-disable react-hooks/immutability -- 逐帧推进共享 uniform */
    uniforms.uLamps.value = THREE.MathUtils.damp(uniforms.uLamps.value, preset.lampsLit ? 1 : 0, lit.current ? 1.6 : 60, step);
    uniforms.uInterior.value = THREE.MathUtils.damp(uniforms.uInterior.value, day, lit.current ? 1.6 : 60, step);
    /* eslint-enable react-hooks/immutability */
    lit.current = true;
  });

  return <MaterialsContext value={materials}>{children}</MaterialsContext>;
}

const NO_SHADOW: ReadonlySet<Part> = new Set(["paper", "glass", "square", "strip"]);
type MeshOptions = { castShadow?: boolean; renderOrder?: number };

/** 把一组构件渲染成网格；build 必须是稳定引用。 */
export function Assembly({ build, ...options }: { build: () => Builder } & MeshOptions) {
  const parts = useMemo(() => build().build(), [build]);
  return <PartMeshes parts={parts} {...options} />;
}

export function PartMeshes({ parts, castShadow = true, renderOrder = 0 }: { parts: ReturnType<Builder["build"]> } & MeshOptions) {
  const materials = useCourtyardMaterials();
  useEffect(() => () => {
    for (const { geometry } of parts) geometry.dispose();
  }, [parts]);
  return (
    <>
      {parts.map(({ part, geometry }) => (
        <mesh key={part} geometry={geometry} material={materials[part]} castShadow={castShadow && !NO_SHADOW.has(part)} receiveShadow renderOrder={renderOrder} />
      ))}
    </>
  );
}
