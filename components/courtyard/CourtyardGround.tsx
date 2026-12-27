"use client";

/** 院内铺地、后园花池与门前胡同。 */
import { useTexture } from "@react-three/drei";
import { useThree } from "@react-three/fiber";
import { useEffect, useMemo } from "react";
import { PartMeshes } from "@/components/courtyard/CourtyardMaterials";
import { prepareTiledTextures } from "@/lib/cottage/textures";
import { createEarthMaterial } from "@/lib/courtyard/landscape";
import { buildLanes, buildPaving } from "@/lib/courtyard/paving";

const TEXTURES = {
  soil: "/textures/ground-048/Ground048_1K-JPG_Color.jpg",
  soilNormal: "/textures/ground-048/Ground048_1K-JPG_NormalGL.jpg",
  grass: "/textures/grass-008/Grass008_1K-JPG_Color.jpg",
};

export function CourtyardGround() {
  const gl = useThree((state) => state.gl);
  const loaded = useTexture(TEXTURES);
  const textures = useMemo(() => prepareTiledTextures(loaded, gl, ["soil", "grass"]), [gl, loaded]);
  const material = useMemo(() => createEarthMaterial(textures), [textures]);
  const grounds = useMemo(() => [buildPaving(), buildLanes()].map(({ stone, earth }) => ({
    stone: stone.build(),
    earth: earth.build()[0].geometry,
  })), []);

  useEffect(() => () => {
    for (const { earth } of grounds) earth.dispose();
  }, [grounds]);
  useEffect(() => () => material.dispose(), [material]);
  useEffect(() => () => {
    for (const texture of Object.values(textures)) texture.dispose();
  }, [textures]);

  // 地面最后画，被房屋挡住的像素直接略过。
  return grounds.map(({ stone, earth }) => (
    <group key={earth.uuid}>
      <PartMeshes parts={stone} castShadow={false} renderOrder={3} />
      <mesh geometry={earth} material={material} receiveShadow renderOrder={3} />
    </group>
  ));
}
