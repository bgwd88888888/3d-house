"use client";

/** 合院外的街坊、树冠、郊野与远山。 */
import { useTexture } from "@react-three/drei";
import { useThree } from "@react-three/fiber";
import { useEffect, useMemo } from "react";
import * as THREE from "three";
import { Assembly, PartMeshes } from "@/components/courtyard/CourtyardMaterials";
import type { SharedUniforms } from "@/lib/cottage/grass";
import { prepareTiledTextures } from "@/lib/cottage/textures";
import { createImpostorMaterial } from "@/lib/cottage/trees";
import { buildDagoba, buildLand, buildTrees, createLandMaterial, createTreeDepthMaterial, paintCityMask, placeTrees } from "@/lib/courtyard/landscape";
import { buildNeighbourhood } from "@/lib/courtyard/neighbourhood";

const TEXTURES = {
  trees: "/textures/cottage/trees_color.webp",
  treesNormal: "/textures/cottage/trees_normal.webp",
  strip: "/textures/courtyard/strip_color.webp",
};

export function CourtyardSurroundings({ shared }: { shared: SharedUniforms }) {
  const gl = useThree((state) => state.gl);
  const loaded = useTexture(TEXTURES);
  const textures = useMemo(() => prepareTiledTextures(loaded, gl, ["trees", "strip"]), [gl, loaded]);
  const scene = useMemo(() => {
    const neighbourhood = buildNeighbourhood();
    const trees = placeTrees(neighbourhood.trees);
    const chunks = neighbourhood.chunks.map(({ key, builder, cast }) => ({ key, parts: builder.build(), cast }));
    return { chunks, trees, mask: paintCityMask(neighbourhood, trees), land: buildLand() };
  }, []);
  const material = useMemo(() => ({
    tree: Object.assign(createImpostorMaterial(shared, textures.trees, textures.treesNormal), { shadowSide: THREE.DoubleSide }),
    depth: createTreeDepthMaterial(textures.trees),
    land: createLandMaterial(shared, scene.mask, textures.strip),
  }), [scene, shared, textures]);
  const woods = useMemo(() => buildTrees(scene.trees, material.tree, material.depth), [material, scene]);

  useEffect(() => () => {
    scene.mask.dispose();
    scene.land.dispose();
  }, [scene]);
  useEffect(() => () => woods.geometry.dispose(), [woods]);
  useEffect(() => () => {
    for (const each of Object.values(material)) each.dispose();
  }, [material]);
  useEffect(() => () => {
    for (const texture of Object.values(textures)) texture.dispose();
  }, [textures]);

  return (
    <>
      {scene.chunks.map(({ key, parts, cast }) => <PartMeshes key={key} parts={parts} castShadow={cast} />)}
      <Assembly build={buildDagoba} castShadow={false} />
      <primitive object={woods} />
      <mesh geometry={scene.land} material={material.land} receiveShadow renderOrder={4} />
    </>
  );
}
