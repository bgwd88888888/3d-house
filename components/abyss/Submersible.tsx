import { useRef } from "react";
import { useGLTF } from "@react-three/drei";
import { useFrame } from "@react-three/fiber";
import { Group, Mesh } from "three";
import { Searchlight } from "./Searchlight";

export function Submersible({ lights }: { lights: boolean }) {
  const { nodes } = useGLTF("/models/abyss/abyss-07.glb");
  const body = useRef<Group>(null);
  const rotor = useRef<Group>(null);

  useFrame(({ clock }, delta) => {
    const t = clock.elapsedTime;
    if (rotor.current) rotor.current.rotation.x += Math.min(delta, 0.05) * 2.1;
    if (!body.current) return;
    body.current.position.y = Math.sin(t * 1.05) * 0.056;
    body.current.rotation.z = Math.sin(t * 0.78) * 0.018;
  });

  function renderParts(node: "Hull" | "Rotor") {
    return nodes[node].children.map((part) => {
      if (!(part instanceof Mesh)) return null;
      const lamp = part.material.name === "Lamp";
      return (
        <mesh
          key={part.uuid}
          geometry={part.geometry}
          material={lamp ? undefined : part.material}
          castShadow
          receiveShadow
        >
          {lamp && (
            <meshStandardMaterial
              color={lights ? part.material.color : "#334c5d"}
              emissive={part.material.emissive}
              emissiveIntensity={lights ? part.material.emissiveIntensity : 0}
            />
          )}
        </mesh>
      );
    });
  }

  return (
    <group ref={body}>
      {renderParts("Hull")}
      <group ref={rotor} position={nodes.Rotor.position}>{renderParts("Rotor")}</group>
      {lights && [-1, 1].map((side) => <Searchlight key={side} side={side} />)}
    </group>
  );
}
