import { Clone, useGLTF } from "@react-three/drei";
import { FlightClouds } from "@/components/sword-flight/FlightClouds";
import { FlightSky } from "@/components/sword-flight/FlightSky";
import { useAircraftHover } from "@/hooks/useAircraftHover";
import type { Aircraft } from "@/lib/fleet";
import { FLIGHT_FOG_COLOR, FLIGHT_FOG_NEAR, FLIGHT_FOG_FAR } from "@/lib/flightAtmosphereSpec";

function AircraftBody({ model }: { model: Aircraft }) {
  const { scene, animations } = useGLTF(`/models/fleet/${model.file}`);
  const aircraft = useAircraftHover(animations[0]);
  return <Clone ref={aircraft} object={scene} scale={model.scale} />;
}

export default function AircraftScene({ model }: { model: Aircraft }) {
  return (
    <>
      <fog attach="fog" args={[FLIGHT_FOG_COLOR, FLIGHT_FOG_NEAR, FLIGHT_FOG_FAR]} />
      <hemisphereLight args={["#e5edf1", "#66748a", 0.85]} />
      <directionalLight position={[-5, 7, 2]} color="#ffedd6" intensity={2.1} />
      <FlightSky />
      <FlightClouds />
      <AircraftBody key={model.file} model={model} />
    </>
  );
}
