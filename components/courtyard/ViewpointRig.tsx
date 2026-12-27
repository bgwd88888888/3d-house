"use client";

/** 机位切换：平滑飞到指定位置，用户一动手就交还控制；同时保证镜头不钻到地下。 */
import { useFrame, useThree } from "@react-three/fiber";
import { useEffect, useRef } from "react";
import * as THREE from "three";
import type { Viewpoint } from "@/lib/courtyard/layout";

/** serial 递增，重复点击同一机位也能回到原位。 */
export type ViewRequest = { point: Viewpoint; serial: number };

type Orbit = THREE.EventDispatcher<{ start: object }> & { target: THREE.Vector3; enabled: boolean; update: () => void };
type Flight = { elapsed: number; duration: number; from: THREE.Vector3; to: THREE.Vector3; targetFrom: THREE.Vector3; targetTo: THREE.Vector3; climb: boolean };

const MIN_HEIGHT = 0.45;
/** 飞行弧线越过屋脊，避免穿墙。 */
const CLEARANCE = 13;

export function ViewpointRig({ request }: { request: ViewRequest | null }) {
  const camera = useThree((state) => state.camera);
  const controls = useThree((state) => state.controls) as Orbit | null;
  const flight = useRef<Flight | null>(null);

  useEffect(() => {
    if (!request || !controls) return;
    const to = new THREE.Vector3(...request.point.position);
    const distance = camera.position.distanceTo(to);
    flight.current = {
      elapsed: 0,
      duration: THREE.MathUtils.clamp(1.2 + distance * 0.018, 1.2, 3),
      from: camera.position.clone(),
      to,
      targetFrom: controls.target.clone(),
      targetTo: new THREE.Vector3(...request.point.target),
      climb: distance >= 6,
    };
  }, [camera, controls, request]);

  useEffect(() => {
    if (!controls) return;
    const cancel = () => { flight.current = null; };
    controls.addEventListener("start", cancel);
    return () => controls.removeEventListener("start", cancel);
  }, [controls]);

  useFrame((_, delta) => {
    if (!controls) return;
    const { current: move } = flight;
    if (move) {
      move.elapsed = Math.min(move.duration, move.elapsed + Math.min(delta, 0.05));
      const progress = move.elapsed / move.duration;
      const t = THREE.MathUtils.smootherstep(progress, 0, 1);
      camera.position.lerpVectors(move.from, move.to, t);
      if (move.climb) {
        // 起落时先越过近处的屋檐，鸟瞰机位只在靠近低处的一端补足高度。
        const lift = THREE.MathUtils.smootherstep(Math.min(progress, 1 - progress), 0, 0.32);
        const high = THREE.MathUtils.lerp(Math.max(move.from.y, CLEARANCE), Math.max(move.to.y, CLEARANCE), t);
        camera.position.setY(THREE.MathUtils.lerp(camera.position.y, high, lift));
      }
      controls.target.lerpVectors(move.targetFrom, move.targetTo, t);
      controls.update();
      if (move.elapsed >= move.duration) flight.current = null;
    }
    if (camera.position.y < MIN_HEIGHT) {
      camera.position.setY(MIN_HEIGHT);
      camera.lookAt(controls.target);
    }
  });

  return null;
}
