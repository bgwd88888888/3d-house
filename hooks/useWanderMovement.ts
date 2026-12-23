"use client";

/**
 * 庭院随机走动：把 lib/gardenWander 的结果写到场景节点上。
 * 返回 groupRef（驱动位置朝向）与 isMovingRef（切动画用）。
 */
import { useFrame } from "@react-three/fiber";
import { useEffect, useRef } from "react";
import type { Group } from "three";
import { DEFAULT_AGENT_RADIUS, DEFAULT_HOME_RADIUS } from "@/lib/gardenNavigation";
import { createWanderer, stepWanderer, type Wanderer } from "@/lib/gardenWander";

type WanderOptions = {
  homeX: number;
  homeZ: number;
  initialRotation: number;
  /** 移动速度（场景单位/秒） */
  speed?: number;
  homeRadius?: number;
  agentRadius?: number;
  seed?: number;
};

/** 当前场景里所有走动的人和鸡，用来互相让路 */
const crowd = new Set<Wanderer>();

export function useWanderMovement({
  homeX,
  homeZ,
  initialRotation,
  speed = 1.35,
  homeRadius = DEFAULT_HOME_RADIUS,
  agentRadius = DEFAULT_AGENT_RADIUS,
  seed = 1,
}: WanderOptions) {
  const groupRef = useRef<Group>(null);
  const isMovingRef = useRef(false);
  const wandererRef = useRef<Wanderer | null>(null);

  useEffect(() => {
    const wanderer = createWanderer({
      x: homeX, z: homeZ, facing: initialRotation, homeRadius, agentRadius, speed, seed,
    });
    wandererRef.current = wanderer;
    crowd.add(wanderer);
    groupRef.current?.position.set(wanderer.x, 0, wanderer.z);
    groupRef.current?.rotation.set(0, wanderer.facing, 0);
    return () => {
      crowd.delete(wanderer);
    };
  }, [homeX, homeZ, initialRotation, homeRadius, agentRadius, speed, seed]);

  useFrame((_, delta) => {
    const group = groupRef.current;
    const wanderer = wandererRef.current;
    if (!group || !wanderer) return;
    stepWanderer(wanderer, Math.min(delta, 0.05), crowd);
    group.position.x = wanderer.x;
    group.position.z = wanderer.z;
    group.rotation.y = wanderer.facing;
    isMovingRef.current = wanderer.moving;
  });

  return { groupRef, isMovingRef };
}
