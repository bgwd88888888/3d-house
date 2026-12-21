import { useLayoutEffect, useRef, type RefObject } from "react";
import { CameraControls, CameraControlsImpl } from "@react-three/drei";
import { useFrame, useThree } from "@react-three/fiber";
import type { Vehicle, View } from "@/lib/fleet";

const { NONE, ROTATE, DOLLY, TOUCH_ROTATE, TOUCH_DOLLY } = CameraControlsImpl.ACTION;
const mouseButtons = { left: ROTATE, middle: DOLLY, wheel: DOLLY, right: NONE };
const touches = { one: TOUCH_ROTATE, two: TOUCH_DOLLY, three: NONE };

type Props = {
  camera: RefObject<CameraControls | null>;
  vehicle: Vehicle;
  focus: { view: View };
  rotating: boolean;
  stopRotation: () => void;
};

export function InspectionCamera({ camera, vehicle, focus, rotating, stopRotation }: Props) {
  const aspect = useThree(({ size }) => size.width / size.height);
  const initialized = useRef(false);
  const scale = Math.max(1, focus.view.fit / aspect);

  useLayoutEffect(() => {
    const controls = camera.current;
    if (!controls) return;
    const { target: [x, y, z], offset: [dx, dy, dz] } = focus.view;
    const animate = initialized.current && !window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    controls.normalizeRotations();
    void controls.setLookAt(x + dx * scale, y + dy * scale, z + dz * scale, x, y, z, animate);
    initialized.current = true;
  }, [camera, focus, scale]);

  useFrame((_, delta) => {
    if (rotating) void camera.current?.rotate(Math.min(delta, 0.05) * 0.26, 0);
  });

  return (
    <CameraControls
      ref={camera}
      mouseButtons={mouseButtons}
      touches={touches}
      minDistance={vehicle.id === "submarine" && focus.view !== vehicle.views[0] ? 5 : 3.4}
      maxPolarAngle={vehicle.id === "car" ? Math.PI / 2 : Math.PI}
      maxDistance={23 * scale}
      smoothTime={0.35}
      onControlStart={stopRotation}
    />
  );
}
