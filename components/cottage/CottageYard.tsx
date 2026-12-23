"use client";

/** 院内陈设：石墙、院门、石径、陶盆、老皮卡、池塘，以及走动的人和鸡。 */
import { useTexture } from "@react-three/drei";
import { useFrame, useThree } from "@react-three/fiber";
import { useEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import { CottageGardenChickens } from "@/components/CottageGardenChickens";
import { CottageGardenPeople } from "@/components/CottageGardenPeople";
import { GardenPond } from "@/components/GardenPond";
import { ASHLAR_TONE, ROOF_WEATHER, weather, WOOD_WEATHER } from "@/lib/cottage/houseMaterials";
import { buildPickup, type PickupPart } from "@/lib/cottage/pickup";
import { prepareTiledTextures } from "@/lib/cottage/textures";
import { buildFlagstones, buildYard, layCopeStones, makeRubbleGeometry } from "@/lib/cottage/yard";
import { COTTAGE_PICKUP_POSITION } from "@/lib/cottageVehicleLayout";

const TEXTURES = {
  stone: "/textures/cottage/stone_color.webp",
  stoneNormal: "/textures/cottage/stone_normal.webp",
  stoneArm: "/textures/cottage/stone_arm.webp",
  ashlar: "/textures/concrete-033/Concrete033_1K-JPG_Color.jpg",
  ashlarNormal: "/textures/concrete-033/Concrete033_1K-JPG_NormalGL.jpg",
  rock: "/textures/sword-flight/rock_face_03_diff.webp",
  rockNormal: "/textures/sword-flight/rock_face_03_nor_gl.webp",
  wood: "/textures/wood-049/Wood049_1K-JPG_Color.jpg",
  woodNormal: "/textures/wood-049/Wood049_1K-JPG_NormalGL.jpg",
};

/** 露天干垒墙比房子更灰，顶部地衣、墙脚青苔都更重。 */
const FIELD_WALL = /* glsl */ `
  float broad = wFbm(wp * 0.9);
  float luma = dot(diffuseColor.rgb, vec3(0.3, 0.5, 0.2));
  diffuseColor.rgb = mix(diffuseColor.rgb, vec3(luma) * vec3(1.05, 1.0, 0.88), 0.62) * mix(0.62, 1.05, broad);
  float damp = 1.0 - smoothstep(0.0, 0.5, wp.y + (broad - 0.5) * 0.5);
  diffuseColor.rgb *= mix(vec3(1.0), vec3(0.55, 0.56, 0.46), damp);
  float moss = smoothstep(0.52, 0.7, wFbm(wp * 3.1 + 4.0) + step(0.5, worldN.y) * 0.07);
  diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.095, 0.11, 0.035), moss * 0.55);
  float lichen = smoothstep(0.6, 0.67, wFbm(wp * 21.0 + 21.0)) * smoothstep(0.3, 0.8, wp.y);
  diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.4, 0.39, 0.32), lichen * 0.5);
`;

/** 岩面贴图偏褐，换成与墙身一致的灰黄。 */
const COPE_TONE = /* glsl */ `
  diffuseColor.rgb = vec3(0.4, 0.345, 0.25) * clamp(dot(diffuseColor.rgb, vec3(0.35, 0.45, 0.2)) / 0.165, 0.35, 1.7);
`;

const FLAG_WEATHER = /* glsl */ `
  float grit = dot(diffuseColor.rgb / max(vColor.rgb, vec3(0.01)), vec3(0.333)) / 0.2;
  diffuseColor.rgb = vec3(0.46, 0.4, 0.3) * vColor.rgb * clamp(mix(0.75, grit, 0.7), 0.5, 1.5);
  float broad = wFbm(wp * 2.2);
  diffuseColor.rgb *= mix(0.7, 1.12, broad);
  float moss = smoothstep(0.56, 0.72, wFbm(wp * 4.0 + 12.0));
  diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.1, 0.115, 0.04), moss * 0.5);
`;

const BODY_DIRT = /* glsl */ `
  float mud = (1.0 - smoothstep(0.42, 0.95, wp.y + (wFbm(wp * 5.0) - 0.5) * 0.55));
  float dust = smoothstep(0.35, 0.8, wFbm(wp * 2.4)) * 0.16 + step(0.7, worldN.y) * 0.14;
  diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.2, 0.155, 0.1), clamp(mud * 0.75 + dust, 0.0, 0.85));
`;
const DIRT_ROUGH = "roughnessFactor = mix(roughnessFactor, 0.92, clamp(mud * 0.9 + dust * 2.0, 0.0, 1.0));";

function createPlate() {
  const canvas = document.createElement("canvas");
  canvas.width = 512;
  canvas.height = 112;
  const context = canvas.getContext("2d");
  if (context) {
    context.fillStyle = "#141414";
    context.fillRect(0, 0, 512, 112);
    context.fillStyle = "#c9c6bb";
    context.font = "700 88px 'Arial Narrow', Arial, sans-serif";
    context.textAlign = "center";
    context.textBaseline = "middle";
    context.fillText("GEO 07C", 256, 60);
  }
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

export function CottageYard() {
  const gl = useThree((state) => state.gl);
  const loaded = useTexture(TEXTURES);
  const people = useRef<THREE.Group>(null);
  const textures = useMemo(() => prepareTiledTextures(loaded, gl, ["stone", "ashlar", "rock", "wood"]), [gl, loaded]);
  const yard = useMemo(() => buildYard(), []);
  const path = useMemo(() => buildFlagstones(), []);
  const truck = useMemo(() => buildPickup(), []);
  const plate = useMemo(() => createPlate(), []);
  const materials = useMemo(() => {
    const ashlarMaps = { map: textures.ashlar, normalMap: textures.ashlarNormal };
    const make = (options: THREE.MeshStandardMaterialParameters) => new THREE.MeshStandardMaterial(options);
    return {
      rubble: weather(make({
        map: textures.stone, normalMap: textures.stoneNormal, normalScale: new THREE.Vector2(1.5, 1.5),
        aoMap: textures.stoneArm, roughnessMap: textures.stoneArm,
      }), "field-wall", FIELD_WALL),
      cope: weather(make({ map: textures.rock, normalMap: textures.rockNormal, roughness: 0.95 }), "field-cope", COPE_TONE + FIELD_WALL),
      ashlar: weather(make({ ...ashlarMaps, roughness: 0.94 }), "field-ashlar", ASHLAR_TONE + FIELD_WALL),
      flag: weather(make({ ...ashlarMaps, vertexColors: true, roughness: 0.86 }), "flagstone", FLAG_WEATHER),
      oak: weather(make({ map: textures.wood, normalMap: textures.woodNormal, roughness: 0.88 }), "oak", WOOD_WEATHER),
      clay: weather(make({ color: "#b06a45", roughness: 0.9, side: THREE.DoubleSide }), "clay", ROOF_WEATHER),
      soil: make({ color: "#2b2119", roughness: 1 }),
    };
  }, [textures]);
  const body = useMemo<Record<PickupPart, THREE.Material>>(() => {
    const paint = (color: string) => weather(new THREE.MeshPhysicalMaterial({ color, roughness: 0.42, clearcoat: 0.45, clearcoatRoughness: 0.22 }), "body", BODY_DIRT, DIRT_ROUGH);
    const plain = (options: THREE.MeshStandardMaterialParameters) => new THREE.MeshStandardMaterial(options);
    return {
      paint: paint("#4f6350"),
      roof: paint("#d8d2bd"),
      zinc: weather(plain({ color: "#a3a7a6", roughness: 0.42, metalness: 0.85 }), "body", BODY_DIRT, DIRT_ROUGH),
      rubber: weather(plain({ color: "#1a1a1a", roughness: 0.9 }), "body", BODY_DIRT),
      rim: weather(plain({ color: "#cfc8b0", roughness: 0.5, side: THREE.DoubleSide }), "body", BODY_DIRT, DIRT_ROUGH),
      glass: plain({ color: "#0b1210", roughness: 0.04, transparent: true, opacity: 0.42, envMapIntensity: 1.8 }),
      lamp: plain({ color: "#e9ece8", roughness: 0.08, metalness: 0.55, envMapIntensity: 1.6 }),
      amber: plain({ color: "#d9791a", roughness: 0.18 }),
      red: plain({ color: "#8f1712", roughness: 0.18 }),
      dark: plain({ color: "#17181a", roughness: 0.8, envMapIntensity: 0.35 }),
      wood: plain({ color: "#6f5a43", roughness: 0.9 }),
      seat: plain({ color: "#2b2622", roughness: 0.7 }),
      plate: plain({ map: plate, roughness: 0.4 }),
    };
  }, [plate]);
  const cope = useMemo(() => {
    const matrices = layCopeStones();
    const mesh = new THREE.InstancedMesh(makeRubbleGeometry(), materials.cope, matrices.length);
    const tint = new THREE.Color();
    matrices.forEach((matrix, i) => {
      mesh.setMatrixAt(i, matrix);
      const tone = 0.7 + ((i * 0.618034) % 1) * 0.5;
      mesh.setColorAt(i, tint.setRGB(tone, tone * 0.98, tone * 0.94));
    });
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    mesh.computeBoundingSphere();
    return mesh;
  }, [materials]);

  useEffect(() => () => {
    for (const geometry of [...Object.values(yard), ...Object.values(truck), path]) geometry.dispose();
  }, [path, truck, yard]);
  useEffect(() => () => {
    cope.geometry.dispose();
    cope.dispose();
  }, [cope]);
  useEffect(() => () => {
    for (const material of [...Object.values(materials), ...Object.values(body)]) material.dispose();
  }, [body, materials]);
  useEffect(() => () => plate.dispose(), [plate]);
  useEffect(() => () => {
    for (const texture of Object.values(textures)) texture.dispose();
  }, [textures]);

  // 角色组件默认不接收阴影（合院沿用）；小院里走进树荫时应当变暗。
  useFrame(() => {
    const group = people.current;
    if (!group || group.userData.shaded) return;
    let found = false;
    group.traverse((object) => {
      if (!(object instanceof THREE.Mesh)) return;
      object.receiveShadow = true;
      found = true;
    });
    group.userData.shaded = found;
  });

  return (
    <group>
      {(Object.keys(yard) as (keyof typeof yard)[]).map((key) => (
        <mesh key={key} geometry={yard[key]} material={materials[key]} castShadow receiveShadow />
      ))}
      <primitive object={cope} />
      <mesh geometry={path} material={materials.flag} receiveShadow />
      <group position={COTTAGE_PICKUP_POSITION}>
        {(Object.keys(truck) as PickupPart[]).map((key) => (
          <mesh key={key} geometry={truck[key]} material={body[key]} castShadow={key !== "glass"} receiveShadow />
        ))}
      </group>
      <GardenPond />
      <group ref={people}>
        <CottageGardenPeople />
        <CottageGardenChickens />
      </group>
    </group>
  );
}
