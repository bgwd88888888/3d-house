"use client";

/**
 * 四进合院根 Canvas：天空、天气、草地与建筑。西式小院使用 components/cottage/CottageCanvas。
 */
import { Canvas, useThree } from "@react-three/fiber";
import { Environment, OrbitControls } from "@react-three/drei";
import { Suspense, useEffect, useLayoutEffect, useRef } from "react";
import * as THREE from "three";
import {
  DEFAULT_WEATHER,
  WEATHER_PRESETS,
  type WeatherKind,
} from "@/lib/weatherPresets";
import { setActiveGardenScene } from "@/lib/gardenNavigation";
import { COMPOUND_HALF_X, COMPOUND_HALF_Z } from "@/lib/geoCompound";
import { CourtyardCompound } from "./CourtyardCompound";
import { GrassGround } from "./GrassGround";
import { PrairieSky } from "./PrairieSky";
import { SkyClouds } from "./SkyClouds";
import { ChineseGardenFeatures } from "./ChineseGardenFeatures";
import { CourtyardEntrance } from "./CourtyardEntrance";
import { CourtyardWallMurals } from "./CourtyardWallMurals";
import { GardenPeople } from "./GardenPeople";
import { GardenChickens } from "./GardenChickens";
import { GardenTrees } from "./GardenTrees";

type CityCanvasProps = {
  className?: string;
  weather?: WeatherKind;
};

/**
 * 阴影只罩院子：正交半宽略大于建筑/外树，近远裁在日光到地面这一段。
 * 草地接影半径比视锥略小，避开 PCF 在阴影图边缘打出的黑块。
 */
const SHADOW = {
  frustum: Math.ceil(Math.max(COMPOUND_HALF_X, COMPOUND_HALF_Z) + 28),
  near: 20,
  far: 240,
  grass: Math.ceil(Math.max(COMPOUND_HALF_X, COMPOUND_HALF_Z) + 20),
} as const;

/** 默认机位约 110m 外俯视，雾要相应推远，否则整座院子会泡在白雾里。 */
const FOG_OFFSET = { near: 70, far: 115 } as const;

function WeatherAtmosphere({ weather }: { weather: WeatherKind }) {
  const preset = WEATHER_PRESETS[weather];
  const { gl } = useThree();
  const sunRef = useRef<THREE.DirectionalLight>(null);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/immutability -- Three.js 渲染器通过命令式赋值同步天气曝光。
    gl.toneMappingExposure = preset.exposure;
  }, [gl, preset.exposure]);

  useLayoutEffect(() => {
    const light = sunRef.current;
    if (!light) return;
    const cam = light.shadow.camera;
    cam.left = -SHADOW.frustum;
    cam.right = SHADOW.frustum;
    cam.top = SHADOW.frustum;
    cam.bottom = -SHADOW.frustum;
    cam.near = SHADOW.near;
    cam.far = SHADOW.far;
    cam.updateProjectionMatrix();
    light.shadow.needsUpdate = true;
  }, []);

  return (
    <>
      <color attach="background" args={[preset.background]} />
      <fog
        attach="fog"
        args={[preset.fogColor, preset.fogNear + FOG_OFFSET.near, preset.fogFar + FOG_OFFSET.far]}
      />

      <PrairieSky weather={weather} />

      <Suspense fallback={null}>
        <SkyClouds preset={preset} heightScale={1} />
      </Suspense>

      <hemisphereLight
        intensity={preset.hemiIntensity}
        color={preset.hemiSky}
        groundColor={preset.hemiGround}
      />
      <directionalLight
        ref={sunRef}
        castShadow
        intensity={preset.sunIntensity}
        color={preset.sunColor}
        position={preset.sunPosition}
        shadow-mapSize={[2048, 2048]}
        shadow-camera-near={SHADOW.near}
        shadow-camera-far={SHADOW.far}
        shadow-camera-left={-SHADOW.frustum}
        shadow-camera-right={SHADOW.frustum}
        shadow-camera-top={SHADOW.frustum}
        shadow-camera-bottom={-SHADOW.frustum}
        // 灯光意图：缩小 PCF 模糊半径，投影边缘更清晰但仍保留柔边，避免生硬锯齿
        shadow-radius={3.5}
        shadow-bias={-0.00012}
        shadow-normalBias={0.04}
      />
      <directionalLight
        intensity={preset.fillIntensity}
        color={preset.fillColor}
        position={[-40, 32, -22]}
      />
      <directionalLight
        intensity={preset.faceFillIntensity}
        color={preset.faceFillColor}
        position={[12, 22, 70]}
      />
    </>
  );
}

function SceneNavSync() {
  useEffect(() => {
    setActiveGardenScene("courtyard");
  }, []);
  return null;
}

function CourtyardDecor() {
  return (
    <>
      <Suspense fallback={null}>
        <ChineseGardenFeatures />
      </Suspense>
      <Suspense fallback={null}>
        <CourtyardEntrance />
      </Suspense>
      <Suspense fallback={null}>
        <CourtyardWallMurals />
      </Suspense>
      <Suspense fallback={null}>
        <GardenPeople />
      </Suspense>
      <Suspense fallback={null}>
        <GardenChickens />
      </Suspense>
      <Suspense fallback={null}>
        <GardenTrees />
      </Suspense>
    </>
  );
}

const DEFAULT_CAMERA = {
  position: [0, 26, 108] as [number, number, number],
  fov: 42,
  near: 0.2,
  far: 2500,
};

const ORBIT_TARGET: [number, number, number] = [0, 1.2, 0];

export function CityCanvas({
  className,
  weather = DEFAULT_WEATHER,
}: CityCanvasProps) {
  const preset = WEATHER_PRESETS[weather];

  return (
    <Canvas
      className={className}
      shadows="percentage"
      dpr={[1, 1.5]}
      camera={DEFAULT_CAMERA}
      gl={{
        antialias: true,
        alpha: false,
        toneMapping: THREE.ACESFilmicToneMapping,
        toneMappingExposure: preset.exposure,
      }}
    >
      <SceneNavSync />
      <WeatherAtmosphere weather={weather} />

      <Suspense fallback={null}>
        <Environment
          frames={1}
          preset="park"
          environmentIntensity={preset.envIntensity}
        />
        <Suspense fallback={null}>
          <CourtyardCompound />
        </Suspense>
      </Suspense>

      <Suspense fallback={null}>
        <GrassGround shadowRadius={SHADOW.grass} />
      </Suspense>

      <CourtyardDecor />

      <OrbitControls
        makeDefault
        enableDamping
        dampingFactor={0.08}
        maxPolarAngle={Math.PI / 2 - 0.02}
        minDistance={10}
        maxDistance={320}
        target={ORBIT_TARGET}
      />
    </Canvas>
  );
}
