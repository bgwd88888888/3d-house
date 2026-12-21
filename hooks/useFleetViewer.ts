import { useRef, useState } from "react";
import type { CameraControls } from "@react-three/drei";
import { vehicles, type Vehicle, type View } from "@/lib/fleet";

export function useFleetViewer() {
  const camera = useRef<CameraControls>(null);
  const [vehicle, setVehicle] = useState<Vehicle>(vehicles[0]);
  const [focus, setFocus] = useState<{ view: View }>({ view: vehicle.views[0] });
  const [rotating, setRotating] = useState(false);
  const [lights, setLights] = useState(true);

  function selectView(view: View) {
    setRotating(false);
    setFocus({ view });
  }

  function selectVehicle(next: Vehicle) {
    setVehicle(next);
    selectView(next.views[0]);
  }

  function zoom(factor: number) {
    const controls = camera.current;
    if (controls) void controls.dolly(controls.distance * factor, true);
  }

  return {
    camera, vehicle, focus, rotating, lights, selectVehicle, selectView, zoom,
    stopRotation: () => setRotating(false),
    toggleRotation: () => setRotating((active) => !active),
    toggleLights: () => setLights((active) => !active),
  };
}
