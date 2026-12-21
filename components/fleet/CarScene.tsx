import { Clone, ContactShadows, Environment, Lightformer, useGLTF } from "@react-three/drei";

export function CarScene() {
  const { scene } = useGLTF("/models/fleet/vela-01.glb");
  return (
    <>
      <hemisphereLight args={["#eaf2ff", "#6c6574", 0.7]} />
      <directionalLight position={[-4, 6, 5]} color="#fff2e0" intensity={1.75} />
      <directionalLight position={[3, 4, -3]} color="#d5eaff" intensity={2.2} />
      <Environment resolution={256}>
        <color attach="background" args={["#353c4b"]} />
        <Lightformer position={[0, 5, 0]} intensity={3} scale={[8, 3, 1]} />
        <Lightformer position={[-4, 2, 0]} intensity={2.5} scale={[4, 1, 1]} />
        <Lightformer position={[0, 2, 5]} intensity={3.5} scale={[9, 0.65, 1]} />
        <Lightformer position={[0, 3, -4]} color="#c6ddff" intensity={5} scale={[8, 1, 1]} />
        <Lightformer position={[5, 1, 1]} color="#ffe0bd" intensity={2} scale={[4, 2, 1]} />
      </Environment>
      <Clone object={scene} />
      <ContactShadows frames={1} scale={6.6} resolution={512} blur={2.3} opacity={0.92} far={1.4} />
      <group rotation-x={-Math.PI / 2} position-y={-0.01}>
        <mesh>
          <circleGeometry args={[3.4, 160]} />
          <meshStandardMaterial color="#343a44" roughness={0.46} metalness={0.38} />
        </mesh>
        <mesh position-z={0.002}>
          <ringGeometry args={[3.23, 3.242, 160]} />
          <meshBasicMaterial color="#ff9258" transparent opacity={0.55} />
        </mesh>
      </group>
    </>
  );
}
