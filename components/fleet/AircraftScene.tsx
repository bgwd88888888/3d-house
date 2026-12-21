import { Clone, useGLTF } from "@react-three/drei";
import { FlightClouds } from "@/components/sword-flight/FlightClouds";
import { FlightSky } from "@/components/sword-flight/FlightSky";
import { useAircraftHover } from "@/hooks/useAircraftHover";
import { FLIGHT_FOG_COLOR, FLIGHT_FOG_NEAR, FLIGHT_FOG_FAR } from "@/lib/flightAtmosphereSpec";

export default function AircraftScene() {
  const { scene, animations } = useGLTF("/models/fleet/vela-02.glb");
  const aircraft = useAircraftHover(animations[0]);

  return (
    <>
      <fog attach="fog" args={[FLIGHT_FOG_COLOR, FLIGHT_FOG_NEAR, FLIGHT_FOG_FAR]} />
      <hemisphereLight args={["#e5edf1", "#66748a", 0.85]} />
      <directionalLight position={[-5, 7, 2]} color="#ffedd6" intensity={2.1} />
      <FlightSky />
      <FlightClouds />
      <Clone ref={aircraft} object={scene} scale={0.46} />
    </>
  );
}
