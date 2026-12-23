"use client";

/** 小院地形与立体草地。 */
import { useTexture } from "@react-three/drei";
import { useFrame, useThree } from "@react-three/fiber";
import { useEffect, useLayoutEffect, useMemo } from "react";
import * as THREE from "three";
import { createGrassField, type SharedUniforms } from "@/lib/cottage/grass";
import { bakeGroundTones } from "@/lib/cottage/groundTones";
import { createGroundMaterial } from "@/lib/cottage/groundMaterial";
import { buildGroundMask, buildTerrainGeometry } from "@/lib/cottage/terrain";
import { prepareTiledTextures } from "@/lib/cottage/textures";

const TEXTURES = {
  grass: "/textures/grass-008/Grass008_1K-JPG_Color.jpg",
  grassNormal: "/textures/grass-008/Grass008_1K-JPG_NormalGL.jpg",
  soil: "/textures/ground-048/Ground048_1K-JPG_Color.jpg",
  soilNormal: "/textures/ground-048/Ground048_1K-JPG_NormalGL.jpg",
  gravel: "/textures/sword-flight/aerial_rocks_01_diff.webp",
  gravelNormal: "/textures/sword-flight/aerial_rocks_01_nor_gl.webp",
};

export function CottageGround({ shared }: { shared: SharedUniforms }) {
  const gl = useThree((state) => state.gl);
  const loaded = useTexture(TEXTURES);
  const textures = useMemo(
    () => prepareTiledTextures(loaded, gl, ["grass", "soil", "gravel"]),
    [gl, loaded],
  );
  const geometry = useMemo(() => buildTerrainGeometry(), []);
  const mask = useMemo(() => buildGroundMask(), []);
  const material = useMemo(() => createGroundMaterial(shared, textures), [shared, textures]);
  const field = useMemo(() => createGrassField(shared), [shared]);

  useLayoutEffect(() => {
    /* eslint-disable react-hooks/immutability -- 共享 uniform 就地更新 */
    shared.uGroundMask.value = mask;
    /* eslint-enable react-hooks/immutability */
  }, [mask, shared]);
  // 渲染目标销毁后不会自动重画，所以生成与销毁放在同一个副作用里。
  useLayoutEffect(() => {
    const tones = bakeGroundTones(gl);
    /* eslint-disable react-hooks/immutability -- 共享 uniform 就地更新 */
    shared.uGroundTones.value = tones.texture;
    /* eslint-enable react-hooks/immutability */
    return () => tones.dispose();
  }, [gl, shared]);
  useEffect(() => () => geometry.dispose(), [geometry]);
  useEffect(() => () => mask.dispose(), [mask]);
  useEffect(() => () => material.dispose(), [material]);
  useEffect(() => () => field.dispose(), [field]);
  useEffect(() => () => {
    for (const texture of Object.values(textures) as THREE.Texture[]) texture.dispose();
  }, [textures]);

  useFrame(({ camera }) => field.update(camera.position, 1));

  return (
    <>
      {/* 地面着色最贵，放到其他实体之后画，被挡住的像素直接略过。 */}
      <mesh geometry={geometry} material={material} receiveShadow renderOrder={3} />
      <primitive object={field.group} />
    </>
  );
}
