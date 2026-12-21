import { Environment, Lightformer, Sparkles } from "@react-three/drei";
import { Submersible } from "./Submersible";

export function AbyssScene({ lights }: { lights: boolean }) {
  return (
    <>
      <hemisphereLight args={["#c7edff", "#426787", 0.82]} />
      <directionalLight
        position={[-4, 7, 5]} intensity={2.45} color="#fff2da" castShadow
        shadow-mapSize={[1024, 1024]} shadow-normalBias={0.012} shadow-bias={-0.0002}
        shadow-camera-left={-3.4} shadow-camera-right={3.4}
        shadow-camera-top={3.4} shadow-camera-bottom={-3.4}
      />
      <directionalLight position={[2, 4, -4]} color="#55ddff" intensity={3.4} />
      <Environment resolution={256}>
        <color attach="background" args={["#163754"]} />
        <Lightformer intensity={4} position={[-4, 5, 4]} scale={[6, 2, 1]} />
        <Lightformer color="#74eaff" intensity={7} position={[-5, 3, -3]} scale={[2, 5, 1]} />
        <Lightformer color="#63daff" intensity={5} position={[2, 4, -4]} scale={[8, 2, 1]} />
        <Lightformer color="#bcecff" intensity={3} position={[4, 1, 4]} scale={[3, 4, 1]} />
        <Lightformer color="#3387b5" intensity={1.5} position={[0, -5, 0]} scale={[8, 2, 1]} />
      </Environment>
      <Sparkles count={1150} scale={[24, 15, 24]} speed={0.42} size={3.4} color="#b0f6ff" opacity={0.7} />
      <Submersible lights={lights} />
    </>
  );
}
