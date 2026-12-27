"use client";

/** 四进合院的画布、天光与机位；具体内容由 children 提供。 */
import { OrbitControls, PerformanceMonitor } from "@react-three/drei";
import { Canvas } from "@react-three/fiber";
import { Suspense, useEffect, useMemo, useState, type ReactNode } from "react";
import * as THREE from "three";
import { CottageAtmosphere, type AtmosphereStage } from "@/components/cottage/CottageAtmosphere";
import { CourtyardMaterialsProvider } from "@/components/courtyard/CourtyardMaterials";
import { createSharedUniforms, type SharedUniforms } from "@/lib/cottage/grass";
import { LAMPS, VIEWPOINTS } from "@/lib/courtyard/layout";
import { setActiveGardenScene } from "@/lib/gardenNavigation";
import type { WeatherKind } from "@/lib/weatherPresets";

const MAX_DPR = 1.5;
const [AERIAL] = VIEWPOINTS;
const CAMERA = { position: AERIAL.position, fov: 38, near: 0.15, far: 4000 };
const STAGE: AtmosphereStage = {
  center: { x: 0, z: 3 },
  shadowHalf: 58,
  sunDistance: 130,
  shadowBias: -0.0004,
  shadowNormalBias: 0.045,
  ground: [0.2, 0.185, 0.155],
  fill: { strength: 1.55, saturation: 0.55 },
  lamps: LAMPS,
};

export function CourtyardStage({ className, weather, children }: {
  className?: string;
  weather: WeatherKind;
  children: (shared: SharedUniforms) => ReactNode;
}) {
  const shared = useMemo(() => createSharedUniforms(), []);
  const [dpr, setDpr] = useState(MAX_DPR);

  useEffect(() => setActiveGardenScene("courtyard"), []);

  return (
    <Canvas
      className={className}
      shadows="percentage"
      dpr={[1, dpr]}
      camera={CAMERA}
      gl={{ antialias: false, alpha: false, stencil: false, toneMapping: THREE.NoToneMapping, powerPreference: "high-performance" }}
    >
      <PerformanceMonitor
        ms={400}
        iterations={8}
        bounds={() => [42, 57]}
        flipflops={3}
        onChange={({ factor }) => setDpr(1 + Math.round(factor * 4) * 0.125)}
      />
      <Suspense fallback={null}>
        <CottageAtmosphere weather={weather} shared={shared} stage={STAGE} />
      </Suspense>
      <Suspense fallback={null}>
        <CourtyardMaterialsProvider weather={weather}>{children(shared)}</CourtyardMaterialsProvider>
      </Suspense>
      <OrbitControls
        makeDefault
        enableDamping
        dampingFactor={0.07}
        minDistance={2}
        maxDistance={150}
        maxPolarAngle={Math.PI / 2 + 0.12}
        target={AERIAL.target}
      />
    </Canvas>
  );
}
