import { useRef, useState } from "react";
import type { CameraControls } from "@react-three/drei";

export type View = "overview" | "dome" | "rotor";

export function useAbyssViewer() {
  const camera = useRef<CameraControls>(null);
  const [focus, setFocus] = useState<{ view: View }>({ view: "overview" });
  const [rotating, setRotating] = useState(false);
  const [lights, setLights] = useState(true);

  function selectView(view: View) {
    setRotating(false);
    setFocus({ view });
  }

  function zoom(factor: number) {
    const controls = camera.current;
    if (controls) void controls.dolly(controls.distance * factor, true);
  }

  return {
    camera, focus, rotating, lights, selectView, zoom,
    stopRotation: () => setRotating(false),
    toggleRotation: () => setRotating((active) => !active),
    toggleLights: () => setLights((active) => !active),
  };
}
