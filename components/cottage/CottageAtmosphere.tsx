"use client";

/**
 * 小院的天空、日光、环境反射与最终合成。
 * 以 useFrame 优先级 1 接管渲染，场景先写入 HDR 缓冲，再由后期管线输出到屏幕。
 */
import { useTexture } from "@react-three/drei";
import { useFrame, useThree } from "@react-three/fiber";
import { useDeferredValue, useEffect, useLayoutEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import {
  COTTAGE_WEATHER,
  sunDirection,
  sunTransmittance,
} from "@/lib/cottage/atmosphere";
import { createCottageSky } from "@/lib/cottage/sky";
import type { SharedUniforms } from "@/lib/cottage/grass";
import { HOUSE, LANTERN_POSITION } from "@/lib/cottage/house";
import { createCottagePost } from "@/lib/cottage/postPipeline";
import { YARD_CENTER } from "@/lib/cottage/terrain";
import { WEATHER_KINDS, type WeatherKind } from "@/lib/weatherPresets";

const cloudUrl = (kind: WeatherKind) => `/textures/cottage/clouds_${kind}.webp`;
const SUN_DISTANCE = 90;
const SHADOW_HALF = 27;

export function CottageAtmosphere({
  weather: requested,
  shared,
}: {
  weather: WeatherKind;
  shared: SharedUniforms;
}) {
  const { camera, gl, scene } = useThree();
  // 新天气的云层贴图下载期间继续显示旧天空，不触发 Suspense 回退。
  const kind = useDeferredValue(requested);
  const weather = COTTAGE_WEATHER[kind];
  const clouds = useTexture(cloudUrl(kind));
  const sun = useRef<THREE.DirectionalLight>(null);
  const fade = useRef(0);
  const frame = useRef(0);
  const size = useMemo(() => new THREE.Vector2(), []);
  const sky = useMemo(() => createCottageSky(gl), [gl]);
  const post = useMemo(() => createCottagePost(gl, sky.lut), [gl, sky]);

  const lamps = useMemo(() => {
    const lantern = new THREE.PointLight("#ffb064", 0, 11, 2);
    lantern.position.set(LANTERN_POSITION[0], LANTERN_POSITION[1], LANTERN_POSITION[2] + 0.12);
    // 楼下两扇大窗漏到花境与草地上的暖光。
    const spill = new THREE.PointLight("#ff9f4e", 0, 9, 2);
    spill.position.set(-2.25, 1.5, HOUSE.halfZ + 0.75);
    return { group: new THREE.Group().add(lantern, spill), lantern, spill, level: 0 };
  }, []);

  useEffect(() => () => {
    scene.environment = null;
    post.dispose();
    sky.dispose();
  }, [post, scene, sky]);

  // 首屏就绪后再取另外两种天气的云层，切换时不必等待下载。
  useEffect(() => {
    const timer = setTimeout(() => {
      for (const other of WEATHER_KINDS) useTexture.preload(cloudUrl(other));
      // 灯只在黄昏参与光照；提前编译带灯的着色器，切换天气时不卡顿。
      const { visible } = lamps.group;
      lamps.group.visible = true;
      post.warm(scene, camera);
      lamps.group.visible = visible;
    }, 6000);
    return () => clearTimeout(timer);
  }, [camera, lamps, post, scene]);

  useLayoutEffect(() => {
    /* eslint-disable react-hooks/immutability -- 阴影贴图改为手动更新 */
    gl.shadowMap.autoUpdate = false;
    /* eslint-enable react-hooks/immutability */
  }, [gl]);

  useLayoutEffect(() => {
    const light = sun.current;
    if (!light) return;
    const direction = sunDirection(weather);
    const color = sunTransmittance(weather).multiplyScalar(weather.sunStrength * weather.directScale);
    const peak = Math.max(color.r, color.g, color.b);
    light.color.copy(color).multiplyScalar(1 / peak);
    light.intensity = peak;
    light.target.position.set(YARD_CENTER.x, 0, YARD_CENTER.z);
    light.position.copy(direction).multiplyScalar(SUN_DISTANCE).add(light.target.position);
    light.target.updateMatrixWorld();
    light.shadow.radius = weather.shadowSoftness;
    /* eslint-disable react-hooks/immutability -- three 的场景、贴图与共享 uniform 只能就地更新 */
    shared.uSunDirection.value.copy(direction);
    shared.uWind.value = weather.wind;
    scene.environmentIntensity = weather.ambient;
    post.setWeather(weather);
    clouds.wrapS = THREE.RepeatWrapping;
    clouds.generateMipmaps = false;
    clouds.minFilter = THREE.LinearFilter;
    clouds.colorSpace = THREE.NoColorSpace;
    clouds.needsUpdate = true;
    scene.environment = sky.apply(weather, clouds);
    /* eslint-enable react-hooks/immutability */
  }, [clouds, post, scene, shared, sky, weather]);

  useFrame((state, delta) => {
    const step = Math.min(delta, 0.05);
    /* eslint-disable react-hooks/immutability -- 逐帧推进共享时间与灯光 */
    shared.uTime.value += step;
    sky.drift(step);
    lamps.level = THREE.MathUtils.damp(lamps.level, weather.lampsLit ? 1 : 0, 1.6, step);
    lamps.group.visible = lamps.level > 0.01;
    lamps.lantern.intensity = lamps.level * 7.5;
    lamps.spill.intensity = lamps.level * 3.2;
    // 投影隔帧更新：只有风和行人在动，看不出差别。投影贴图还没建好时必须先画，否则整帧报错。
    frame.current += 1;
    gl.shadowMap.needsUpdate = frame.current % 2 === 0 || !sun.current?.shadow.map;
    /* eslint-enable react-hooks/immutability */
    fade.current = Math.min(1, fade.current + step * 1.4);
    gl.getDrawingBufferSize(size);
    post.setSize(size.x, size.y);
    post.render(state.scene, state.camera as THREE.PerspectiveCamera, state.clock.elapsedTime, fade.current);
  }, 1);

  return (
    <>
      <primitive object={sky.dome} />
      <primitive object={lamps.group} />
      <directionalLight
        ref={sun}
        castShadow
        shadow-mapSize={[4096, 4096]}
        shadow-camera-left={-SHADOW_HALF}
        shadow-camera-right={SHADOW_HALF}
        shadow-camera-top={SHADOW_HALF}
        shadow-camera-bottom={-SHADOW_HALF}
        shadow-camera-near={20}
        shadow-camera-far={170}
        shadow-bias={-0.0004}
        shadow-normalBias={0.035}
      />
    </>
  );
}
