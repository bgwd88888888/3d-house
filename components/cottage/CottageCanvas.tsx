"use client";

/**
 * 西式小院根画布。与四进合院分开：小院走自己的 HDR 天空、立体草地和后期管线。
 */
import { OrbitControls, PerformanceMonitor } from "@react-three/drei";
import { Canvas } from "@react-three/fiber";
import { Suspense, useEffect, useMemo, useState } from "react";
import * as THREE from "three";
import { CottageAtmosphere } from "@/components/cottage/CottageAtmosphere";
import { CottageGround } from "@/components/cottage/CottageGround";
import { CottagePlants } from "@/components/cottage/CottagePlants";
import { CottageHouse } from "@/components/cottage/CottageHouse";
import { CottageSmoke } from "@/components/cottage/CottageSmoke";
import { CottageYard } from "@/components/cottage/CottageYard";
import { createSharedUniforms } from "@/lib/cottage/grass";
import { setActiveGardenScene } from "@/lib/gardenNavigation";
import type { WeatherKind } from "@/lib/weatherPresets";

const CAMERA = {
  position: [13.6, 2.3, 22.8] as [number, number, number],
  fov: 38,
  near: 0.15,
  far: 4000,
};
const TARGET: [number, number, number] = [2.9, 2.7, 1.5];
const MAX_DPR = 1.5;
/** 薄烟不参与光照，亮度按各天气的天光给定。 */
const SMOKE_BRIGHTNESS: Record<WeatherKind, number> = { sunny: 1.5, cloudy: 1.1, dusk: 0.55 };

export function CottageCanvas({ className, weather }: { className?: string; weather: WeatherKind }) {
  const shared = useMemo(() => createSharedUniforms(), []);
  const [dpr, setDpr] = useState(MAX_DPR);

  useEffect(() => setActiveGardenScene("cottage"), []);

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
        <CottageAtmosphere weather={weather} shared={shared} />
      </Suspense>
      <Suspense fallback={null}>
        <CottageGround shared={shared} />
      </Suspense>
      <Suspense fallback={null}>
        <CottageHouse weather={weather} />
        <CottageSmoke shared={shared} brightness={SMOKE_BRIGHTNESS[weather]} />
      </Suspense>
      <Suspense fallback={null}>
        <CottagePlants shared={shared} />
      </Suspense>
      <Suspense fallback={null}>
        <CottageYard />
      </Suspense>
      <OrbitControls
        makeDefault
        enableDamping
        dampingFactor={0.07}
        minDistance={3}
        maxDistance={62}
        minPolarAngle={0.35}
        maxPolarAngle={Math.PI / 2 - 0.045}
        target={TARGET}
      />
    </Canvas>
  );
}
