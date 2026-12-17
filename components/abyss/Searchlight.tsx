import { AdditiveBlending } from "three";

const vertexShader = `
  varying vec2 coords;
  varying float edge;
  void main() {
    coords = uv;
    vec4 p = modelViewMatrix * vec4(position, 1.);
    edge = abs(dot(normalMatrix * normal, normalize(p.xyz)));
    gl_Position = projectionMatrix * p;
  }
`;

const beam = `
  varying vec2 coords;
  varying float edge;
  void main() {
    float strength = pow(coords.y, 3.) * smoothstep(0., .55, edge);
    gl_FragColor = vec4(.62, .9, 1., .31 * strength);
  }
`;

const halo = `
  varying vec2 coords;
  void main() {
    float strength = pow(max(0., 1. - 2. * distance(coords, vec2(.5))), 3.);
    gl_FragColor = vec4(1., .94, .72, strength);
  }
`;

const glow = { vertexShader, transparent: true, depthWrite: false, blending: AdditiveBlending };

export function Searchlight({ side }: { side: number }) {
  return (
    <group position={[-1.78, -0.74, side * 0.93]}>
      <mesh position={[-2.5, 0, 0]} rotation-z={Math.PI / 2}>
        <cylinderGeometry args={[0.132, 1.28, 5, 48, 1, true]} />
        <shaderMaterial {...glow} fragmentShader={beam} />
      </mesh>
      <mesh position-x={-0.02} rotation-y={-Math.PI / 2}>
        <planeGeometry args={[1.85, 1.85]} />
        <shaderMaterial {...glow} fragmentShader={halo} />
      </mesh>
    </group>
  );
}
