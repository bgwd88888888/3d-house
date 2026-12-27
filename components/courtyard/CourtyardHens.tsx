"use client";

/** 后园散养的三只母鸡。模型各自加载，不拖住场景。 */
import { useFrame } from "@react-three/fiber";
import { Suspense, useRef, type ReactNode } from "react";
import type { Group } from "three";
import { GardenChicken, type GardenChickenProps } from "@/components/GardenChicken";
import { BUFF, CHESTNUT, SPECKLED } from "@/lib/cottage/plumage";
import { yardHeight } from "@/lib/courtyard/paving";

/** 模型高约 12.6，scale 0.035 对应 0.44 米，与真实母鸡相当。活动半径避开水井与墙根杂物。 */
const HENS: readonly (GardenChickenProps & { id: string })[] = [
  { id: "speckled", coat: SPECKLED, position: [-2.6, 0, -25.6], rotation: 0.4, scale: 0.036, animationOffset: 0.12, animationSpeed: 1.05, wanderSeed: 71, homeRadius: 5 },
  { id: "buff", coat: BUFF, position: [-1.4, 0, -29.6], rotation: -1.1, scale: 0.034, animationOffset: 0.48, animationSpeed: 0.95, wanderSeed: 88, homeRadius: 4.5 },
  { id: "chestnut", coat: CHESTNUT, position: [-9.8, 0, -25.4], rotation: 2.2, scale: 0.035, animationOffset: 0.22, animationSpeed: 1.08, wanderSeed: 64, homeRadius: 5 },
];

/** 寻路只管平面坐标，这里再把鸡抬到后园的坡面上。 */
function OnSlope({ children }: { children: ReactNode }) {
  const ref = useRef<Group>(null);
  useFrame(() => {
    const hen = ref.current?.children[0];
    if (hen) ref.current?.position.setY(yardHeight(hen.position.x, hen.position.z));
  });
  return <group ref={ref}>{children}</group>;
}

export function CourtyardHens() {
  return (
    <group>
      {HENS.map(({ id, ...hen }) => (
        <Suspense key={id} fallback={null}>
          <OnSlope><GardenChicken {...hen} /></OnSlope>
        </Suspense>
      ))}
    </group>
  );
}
