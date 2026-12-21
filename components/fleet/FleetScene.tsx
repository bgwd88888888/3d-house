import { lazy, Suspense, type ComponentProps } from "react";
import { Canvas } from "@react-three/fiber";
import { Html } from "@react-three/drei";
import { AbyssScene } from "@/components/abyss/AbyssScene";
import { CarScene } from "./CarScene";
import { InspectionCamera } from "./InspectionCamera";
import styles from "./fleet.module.css";

const AircraftScene = lazy(() => import("./AircraftScene"));

type Props = ComponentProps<typeof InspectionCamera> & { lights: boolean };

export function FleetScene({ lights, ...cameraProps }: Props) {
  const { vehicle, rotating } = cameraProps;
  return (
    <Canvas
      shadows
      dpr={[1, 1.75]}
      frameloop={vehicle.id === "car" && !rotating ? "demand" : "always"}
      camera={{ fov: 25, near: 0.1, far: 2500 }}
      fallback={<p>请使用支持 WebGL 2 的设备查看载具。</p>}
    >
      <InspectionCamera key={vehicle.id} {...cameraProps} />
      <Suspense key={vehicle.id} fallback={<Html center><span className={styles.loading} role="status">正在加载{vehicle.label}…</span></Html>}>
        {vehicle.id === "car" && <CarScene />}
        {vehicle.id === "aircraft" && <AircraftScene />}
        {vehicle.id === "submarine" && <AbyssScene lights={lights} />}
      </Suspense>
    </Canvas>
  );
}
