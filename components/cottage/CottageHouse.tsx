"use client";

/** 石砌小屋：合并后的墙体构件、逐片铺设的陶瓦、门廊灯与可点击的入户门。 */
import { useTexture } from "@react-three/drei";
import { useFrame, useThree } from "@react-three/fiber";
import { useEffect, useLayoutEffect, useMemo } from "react";
import * as THREE from "three";
import { useDoorNavigation } from "@/hooks/useDoorNavigation";
import { COTTAGE_WEATHER } from "@/lib/cottage/atmosphere";
import {
  buildHouse, HOUSE, LANTERN_POSITION, layRidgeTiles, layRoofTiles, makeRidgeTileGeometry, makeTileGeometry,
  type HousePart, type TileLayout,
} from "@/lib/cottage/house";
import { createHouseMaterials, type HouseUniforms } from "@/lib/cottage/houseMaterials";
import { prepareTiledTextures } from "@/lib/cottage/textures";
import type { WeatherKind } from "@/lib/weatherPresets";

const TEXTURES = {
  stone: "/textures/cottage/stone_color.webp",
  stoneNormal: "/textures/cottage/stone_normal.webp",
  stoneArm: "/textures/cottage/stone_arm.webp",
  ashlar: "/textures/concrete-033/Concrete033_1K-JPG_Color.jpg",
  ashlarNormal: "/textures/concrete-033/Concrete033_1K-JPG_NormalGL.jpg",
  wood: "/textures/wood-049/Wood049_1K-JPG_Color.jpg",
  woodNormal: "/textures/wood-049/Wood049_1K-JPG_NormalGL.jpg",
};
const NO_SHADOW = new Set<HousePart>(["glass"]);
const LAMP_FADE = 1.6;

function createInstances(geometry: THREE.BufferGeometry, material: THREE.Material, layout: TileLayout) {
  const mesh = new THREE.InstancedMesh(geometry, material, layout.matrices.length);
  layout.matrices.forEach((matrix, i) => {
    mesh.setMatrixAt(i, matrix);
    mesh.setColorAt(i, layout.colors[i]);
  });
  mesh.receiveShadow = true;
  mesh.computeBoundingSphere();
  return mesh;
}

function createPlaque(number: string): THREE.CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = 256;
  canvas.height = 176;
  const context = canvas.getContext("2d");
  if (context) {
    // 旧搪瓷门牌：墨绿底、奶白字，边角有磕碰露出的铁锈。
    context.fillStyle = "#1e352d";
    context.fillRect(0, 0, 256, 176);
    context.strokeStyle = "#ddd6c0";
    context.lineWidth = 6;
    context.strokeRect(13, 13, 230, 150);
    context.fillStyle = "#e6dfca";
    context.font = "600 116px Georgia, serif";
    context.textAlign = "center";
    context.textBaseline = "middle";
    context.fillText(number, 128, 95);
    context.fillStyle = "#5b3420";
    for (const [x, y, r] of [[5, 7, 9], [251, 171, 12], [250, 4, 6], [22, 172, 5]]) {
      context.beginPath();
      context.arc(x, y, r, 0, Math.PI * 2);
      context.fill();
    }
  }
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 4;
  return texture;
}

export function CottageHouse({ weather }: { weather: WeatherKind }) {
  const gl = useThree((state) => state.gl);
  const loaded = useTexture(TEXTURES);
  const textures = useMemo(() => prepareTiledTextures(loaded, gl, ["stone", "ashlar", "wood"]), [gl, loaded]);
  const uniforms = useMemo<HouseUniforms>(() => ({ uLamps: { value: 0 }, uInterior: { value: 0.2 } }), []);
  const materials = useMemo(() => createHouseMaterials(textures, uniforms), [textures, uniforms]);
  const parts = useMemo(() => buildHouse(), []);
  const roof = useMemo(() => {
    const tile = createInstances(makeTileGeometry(), materials.tile, layRoofTiles());
    const ridge = createInstances(makeRidgeTileGeometry(), materials.tile, layRidgeTiles());
    ridge.castShadow = true;
    return [tile, ridge];
  }, [materials]);
  const plaque = useMemo(() => createPlaque("07"), []);
  const bulb = useMemo(() => new THREE.MeshStandardMaterial({ color: "#d8cdb0", emissive: "#ffab57", emissiveIntensity: 0, roughness: 0.3 }), []);
  const door = useDoorNavigation("/room");
  const settings = COTTAGE_WEATHER[weather];

  useLayoutEffect(() => {
    // 室内亮度约为室外漫射光的十分之一。
    /* eslint-disable react-hooks/immutability -- uniform 就地更新 */
    uniforms.uInterior.value = 0.015 * settings.sunStrength * Math.max(settings.directScale, 0.4) * (settings.lampsLit ? 0.08 : 1);
    /* eslint-enable react-hooks/immutability */
  }, [settings, uniforms]);
  useEffect(() => () => {
    for (const geometry of Object.values(parts)) geometry?.dispose();
  }, [parts]);
  useEffect(() => () => {
    for (const mesh of roof) {
      mesh.geometry.dispose();
      mesh.dispose();
    }
  }, [roof]);
  useEffect(() => () => {
    for (const material of Object.values(materials)) material.dispose();
  }, [materials]);
  useEffect(() => () => {
    for (const texture of Object.values(textures)) texture.dispose();
  }, [textures]);
  useEffect(() => () => {
    plaque.dispose();
    bulb.dispose();
  }, [bulb, plaque]);

  useFrame(({ clock }, delta) => {
    const target = settings.lampsLit ? 1 : 0;
    const lamps = THREE.MathUtils.damp(uniforms.uLamps.value, target, LAMP_FADE, Math.min(delta, 0.05));
    /* eslint-disable react-hooks/immutability -- 逐帧更新灯光强度 */
    uniforms.uLamps.value = lamps;
    // 烛焰般的轻微起伏。
    const t = clock.elapsedTime;
    const flicker = 1 + Math.sin(t * 7.3) * 0.02 + Math.sin(t * 12.7 + 1.4) * 0.015;
    bulb.emissiveIntensity = lamps * 11 * flicker;
    /* eslint-enable react-hooks/immutability */
  });

  return (
    <group>
      {(Object.keys(parts) as HousePart[]).map((key) => (
        <mesh
          key={key}
          geometry={parts[key]}
          material={materials[key]}
          castShadow={!NO_SHADOW.has(key)}
          receiveShadow
        />
      ))}
      {roof.map((mesh, i) => <primitive key={i} object={mesh} />)}
      <mesh position={LANTERN_POSITION} material={bulb}>
        <boxGeometry args={[0.1, 0.18, 0.1]} />
      </mesh>
      <mesh position={[HOUSE.doorX - 0.86, 1.72, HOUSE.halfZ + 0.012]} castShadow>
        <boxGeometry args={[0.2, 0.138, 0.012]} />
        <meshStandardMaterial map={plaque} roughness={0.32} />
      </mesh>
      <mesh position={[HOUSE.doorX, HOUSE.floor + 1.07, HOUSE.halfZ - 0.05]} {...door.events}>
        <boxGeometry args={[1.12, 2.16, 0.2]} />
        <meshBasicMaterial colorWrite={false} depthWrite={false} transparent opacity={0} />
      </mesh>
    </group>
  );
}
