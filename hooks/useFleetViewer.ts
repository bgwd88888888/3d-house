import { useRef, useState } from "react";
import type { CameraControls } from "@react-three/drei";
import { aircraftModels, getFleetModel, vehicles, type Aircraft, type Vehicle, type View } from "@/lib/fleet";

export function useFleetViewer() {
  const camera = useRef<CameraControls>(null);
  const [vehicle, setVehicle] = useState<Vehicle>(vehicles[0]);
  const [aircraft, setAircraft] = useState<Aircraft>(aircraftModels[0]);
  const model = getFleetModel(vehicle, aircraft);
  const [focus, setFocus] = useState<{ view: View }>({ view: model.views[0] });
  const [rotating, setRotating] = useState(false);
  const [lights, setLights] = useState(true);

  function selectView(view: View) {
    setRotating(false);
    setFocus({ view });
  }

  function selectVehicle(next: Vehicle) {
    setVehicle(next);
    selectView(getFleetModel(next, aircraft).views[0]);
  }

  function selectAircraft(next: Aircraft) {
    setAircraft(next);
    selectView(next.views[0]);
  }

  function zoom(factor: number) {
    const controls = camera.current;
    if (controls) void controls.dolly(controls.distance * factor, true);
  }

  return {
    camera, vehicle, aircraft, model, focus, rotating, lights, selectVehicle, selectAircraft, selectView, zoom,
    stopRotation: () => setRotating(false),
    toggleRotation: () => setRotating((active) => !active),
    toggleLights: () => setLights((active) => !active),
  };
}
