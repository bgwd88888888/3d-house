"use client";

/**
 * 庭院鸡群：前草坪三只写实鸡，随机走动并避障。
 */
import {
  GardenChicken,
  type GardenChickenProps,
} from "./GardenChicken";
import type { HenCoat } from "@/lib/cottage/plumage";

const CHESTNUT: HenCoat = { dye: [0, 0, 0], strength: 0, bars: 0 };
const BUFF: HenCoat = { dye: [0.42, 0.22, 0.075], strength: 0.85, bars: 0.12 };
const SPECKLED: HenCoat = { dye: [0.4, 0.38, 0.34], strength: 0.95, bars: 0.85 };

type GardenHen = GardenChickenProps & {
  id: string;
};

/** 模型高度约 12.6；scale≈0.035 → 约 0.44m，与真实母鸡相当 */
const GARDEN_CHICKENS: readonly GardenHen[] = [
  {
    id: "front-lawn-a",
    coat: SPECKLED,
    position: [-6.8, -0.02, 10.2],
    rotation: 0.4,
    scale: 0.037,
    animationOffset: 0.12,
    animationSpeed: 1.05,
    wanderSeed: 71,
  },
  {
    id: "front-lawn-b",
    coat: BUFF,
    position: [-3.2, -0.02, 11.4],
    rotation: -1.1,
    scale: 0.034,
    animationOffset: 0.48,
    animationSpeed: 0.95,
    wanderSeed: 88,
  },
  {
    id: "path-edge",
    coat: CHESTNUT,
    position: [3.6, -0.02, 10.8],
    rotation: Math.PI * 0.7,
    scale: 0.035,
    animationOffset: 0.22,
    animationSpeed: 1.08,
    wanderSeed: 64,
  },
];

export function CottageGardenChickens() {
  return (
    <group>
      {GARDEN_CHICKENS.map(({ id, ...hen }) => (
        <GardenChicken key={id} {...hen} />
      ))}
    </group>
  );
}
