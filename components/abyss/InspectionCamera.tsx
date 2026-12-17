import { useLayoutEffect, useRef, type RefObject } from "react";
import { CameraControls, CameraControlsImpl } from "@react-three/drei";
import { useFrame, useThree } from "@react-three/fiber";
import type { View } from "@/hooks/abyss/useAbyssViewer";

const poses = {
  overview: { target: [0.16, -0.05, 0], offset: [-7.6, 3.15, 12.2] },
  dome: { target: [-1.55, 0, 0], offset: [-6.3, 1.15, 3.9] },
  rotor: { target: [1.85, 0, 0], offset: [6.1, 1.35, 3.1] },
};
const { NONE, ROTATE, DOLLY, TOUCH_ROTATE, TOUCH_DOLLY } = CameraControlsImpl.ACTION;
const mouseButtons = { left: ROTATE, middle: DOLLY, wheel: DOLLY, right: NONE };
const touches = { one: TOUCH_ROTATE, two: TOUCH_DOLLY, three: NONE };

type Props = {
  camera: RefObject<CameraControls | null>;
  focus: { view: View };
  rotating: boolean;
  stopRotation: () => void;
};

export function InspectionCamera({ camera, focus, rotating, stopRotation }: Props) {
  const aspect = useThree(({ size }) => size.width / size.height);
  const initialized = useRef(false);
  const scale = Math.max(1, (focus.view === "rotor" ? 1.1 : 0.94) / aspect);

  useLayoutEffect(() => {
    const controls = camera.current;
    if (!controls) return;
    const { target: [x, y, z], offset: [dx, dy, dz] } = poses[focus.view];
    const animate = initialized.current && !window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    controls.normalizeRotations();
    void controls.setLookAt(x + dx * scale, y + dy * scale, z + dz * scale, x, y, z, animate);
    initialized.current = true;
  }, [camera, focus, scale]);

  useFrame((_, delta) => {
    if (rotating) void camera.current?.rotate(delta * 0.26, 0);
  });

  return (
    <CameraControls
      ref={camera}
      mouseButtons={mouseButtons}
      touches={touches}
      minDistance={focus.view === "overview" ? 3.4 : 5}
      maxDistance={23 * scale}
      smoothTime={0.35}
      onControlStart={stopRotation}
    />
  );
}
