import { BufferGeometry, Float32BufferAttribute, Mesh, ShaderMaterial, type IUniform } from "three";
import { roadPosition, type Track } from "../../track";

type Strip = { start: number; end: number; width: number; offset: number };

// The asphalt spans the full track in two triangles per sample. On a bank
// transition that diagonal stands above the interpolated centre by up to
// half a sample times half the road width times the change in cross-slope.
export function marking(track: Track, { start, end, width, offset }: Strip, material: ShaderMaterial, repeats = 1) {
  const positions: number[] = [], uv: number[] = [], faces: number[] = [];
  const steps = Math.ceil((end - start) / 1.2);
  const halfStep = track.length / track.samples.length / 2;
  for (let i = 0; i <= steps; i++) {
    const distance = start + (end - start) * i / steps;
    const p = track.at(distance);
    const slope = (track.at(distance + 1).bank - track.at(distance - 1).bank) / 2 + p.grade * p.bend;
    const lift = .028 + Math.max(0, -slope) * p.width * halfStep;
    for (const u of [0, 1]) {
      positions.push(...roadPosition(p, offset + (u - 0.5) * width, lift).toArray());
      uv.push(u, i / steps * repeats);
    }
    const k = i * 2;
    if (i) faces.push(k - 2, k - 1, k, k, k - 1, k + 1);
  }
  const geometry = new BufferGeometry();
  geometry.setAttribute("position", new Float32BufferAttribute(positions, 3));
  geometry.setAttribute("uv", new Float32BufferAttribute(uv, 2));
  geometry.setIndex(faces);
  return new Mesh(geometry, material);
}

export function paint(uniforms: Record<string, IUniform>, fragment: string) {
  return new ShaderMaterial({
    uniforms, transparent: true, depthWrite: false,
    polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -2,
    vertexShader: `
      varying vec2 mark;
      void main() {
        mark = uv;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.);
      }`,
    fragmentShader: `
      uniform float clock;
      varying vec2 mark;
      float inside(float d) {
        float feather = max(.003, fwidth(d) * .6);
        return 1. - smoothstep(-feather, feather, d);
      }
      ${fragment}`,
  });
}
