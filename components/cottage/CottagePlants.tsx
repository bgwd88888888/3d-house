"use client";

/** 小院全部植物：近处大树、田野树篱、花境、藤蔓与草甸。 */
import { useTexture } from "@react-three/drei";
import { useFrame, useThree } from "@react-three/fiber";
import { useEffect, useMemo } from "react";
import * as THREE from "three";
import { createFoliageMaterial, disposeInstances } from "@/lib/cottage/foliage";
import type { SharedUniforms } from "@/lib/cottage/grass";
import { buildPlanting } from "@/lib/cottage/planting";
import { prepareTiledTextures } from "@/lib/cottage/textures";
import { buildCountryside, buildGardenTrees, createImpostorMaterial, updateCrowns } from "@/lib/cottage/trees";

const TEXTURES = {
  leaf: "/textures/cottage/foliage_color.webp",
  leafNormal: "/textures/cottage/foliage_normal.webp",
  trees: "/textures/cottage/trees_color.webp",
  treesNormal: "/textures/cottage/trees_normal.webp",
  bark: "/textures/cottage/bark_color.webp",
  barkNormal: "/textures/cottage/bark_normal.webp",
};

export function CottagePlants({ shared }: { shared: SharedUniforms }) {
  const gl = useThree((state) => state.gl);
  const loaded = useTexture(TEXTURES);
  const textures = useMemo(() => prepareTiledTextures(loaded, gl, ["leaf", "trees", "bark"]), [gl, loaded]);
  const materials = useMemo(() => ({
    foliage: createFoliageMaterial(shared, textures.leaf, textures.leafNormal),
    distant: createImpostorMaterial(shared, textures.trees, textures.treesNormal),
    bark: new THREE.MeshStandardMaterial({
      map: textures.bark, normalMap: textures.barkNormal, normalScale: new THREE.Vector2(1.3, 1.3), color: "#cfc6ba", roughness: 0.95,
    }),
  }), [shared, textures]);
  const { meshes, crowns } = useMemo(() => {
    const trees = buildGardenTrees(materials.bark, materials.foliage);
    const leaves = trees.crowns.flatMap((crown) => [...crown.near, ...crown.far]);
    return { crowns: trees.crowns, meshes: [...trees.wood, ...leaves, ...buildPlanting(materials.foliage)] };
  }, [materials]);
  useFrame(({ camera }) => updateCrowns(crowns, camera.position));

  const countryside = useMemo(() => buildCountryside(materials.distant), [materials]);

  useEffect(() => () => disposeInstances(meshes), [meshes]);
  useEffect(() => () => countryside.geometry.dispose(), [countryside]);
  useEffect(() => () => {
    for (const material of Object.values(materials)) material.dispose();
  }, [materials]);
  useEffect(() => () => {
    for (const texture of Object.values(textures)) texture.dispose();
  }, [textures]);

  return (
    <>
      <primitive object={countryside} />
      {meshes.map((mesh) => <primitive key={mesh.uuid} object={mesh} />)}
    </>
  );
}
