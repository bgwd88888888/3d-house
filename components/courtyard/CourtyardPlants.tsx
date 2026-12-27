"use client";

/** 合院全部植物：院内外树木、竹丛、爬山虎、花池与盆栽。 */
import { useTexture } from "@react-three/drei";
import { useFrame, useThree } from "@react-three/fiber";
import { useEffect, useMemo } from "react";
import * as THREE from "three";
import { Assembly } from "@/components/courtyard/CourtyardMaterials";
import { createFoliageMaterial, disposeInstances } from "@/lib/cottage/foliage";
import type { SharedUniforms } from "@/lib/cottage/grass";
import { prepareTiledTextures } from "@/lib/cottage/textures";
import { updateCrowns } from "@/lib/cottage/trees";
import { buildBedEdging, buildBedSoil, buildCourtyardPlants, updateFineDetail } from "@/lib/courtyard/planting";

const TEXTURES = {
  leaf: "/textures/cottage/foliage_color.webp",
  leafNormal: "/textures/cottage/foliage_normal.webp",
  bark: "/textures/cottage/bark_color.webp",
  barkNormal: "/textures/cottage/bark_normal.webp",
  soil: "/textures/ground-048/Ground048_1K-JPG_Color.jpg",
  soilNormal: "/textures/ground-048/Ground048_1K-JPG_NormalGL.jpg",
};

export function CourtyardPlants({ shared }: { shared: SharedUniforms }) {
  const gl = useThree((state) => state.gl);
  const loaded = useTexture(TEXTURES);
  const textures = useMemo(() => prepareTiledTextures(loaded, gl, ["leaf", "bark", "soil"]), [gl, loaded]);
  const materials = useMemo(() => ({
    foliage: createFoliageMaterial(shared, textures.leaf, textures.leafNormal, { matte: true }),
    bark: new THREE.MeshStandardMaterial({
      map: textures.bark, normalMap: textures.barkNormal, normalScale: new THREE.Vector2(1.3, 1.3), color: "#c3bcb2", roughness: 0.95,
    }),
    stem: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.42 }),
    soil: new THREE.MeshStandardMaterial({ map: textures.soil, normalMap: textures.soilNormal, color: "#74868c", roughness: 1 }),
  }), [shared, textures]);
  const plants = useMemo(() => {
    const { woodland, stems, low, fine } = buildCourtyardPlants(materials.bark, materials.foliage);
    const leaves = woodland.crowns.flatMap((crown) => [...crown.near, ...crown.far]);
    return { crowns: woodland.crowns, stems, soil: buildBedSoil(), fine, meshes: [...woodland.wood, ...leaves, ...low, ...fine] };
  }, [materials]);
  useFrame(({ camera }) => {
    updateCrowns(plants.crowns, camera.position);
    updateFineDetail(plants.fine, camera.position.y);
  });

  useEffect(() => () => {
    disposeInstances(plants.meshes);
    plants.stems.dispose();
    plants.soil.dispose();
  }, [plants]);
  useEffect(() => () => {
    for (const material of Object.values(materials)) material.dispose();
  }, [materials]);
  useEffect(() => () => {
    for (const texture of Object.values(textures)) texture.dispose();
  }, [textures]);

  return (
    <>
      <Assembly build={buildBedEdging} />
      <mesh geometry={plants.soil} material={materials.soil} receiveShadow />
      <mesh geometry={plants.stems} material={materials.stem} castShadow receiveShadow />
      {plants.meshes.map((mesh) => <primitive key={mesh.uuid} object={mesh} />)}
    </>
  );
}
