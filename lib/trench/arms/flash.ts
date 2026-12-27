import { AdditiveBlending, Mesh, PlaneGeometry, ShaderMaterial } from "three";

// Radial gas jets with an irregular edge and a short-lived incandescent core.
export function muzzleFlash() {
  const material = new ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: AdditiveBlending,
    uniforms: { strength: { value: 0 }, phase: { value: 0 } },
    vertexShader: `
      varying vec2 coords;
      void main() {
        coords = uv * 2. - 1.;
        vec4 center = modelViewMatrix * vec4(0.,0.,0.,1.);
        center.xy += position.xy;
        gl_Position = projectionMatrix * center;
      }
    `,
    fragmentShader: `
      varying vec2 coords;
      uniform float phase, strength;
      void main() {
        float angle = atan(coords.y,coords.x) + phase;
        float r = length(coords);
        float flare = pow(abs(sin(angle*3. + cos(angle*5.)*.8)), 8.);
        float jets = .24 + .12 * sin(angle*7. + r*4.) + .34 * flare;
        float t = 1. - smoothstep(.0, jets + .09*sin(angle*26.+r*24.), r);
        float halo = pow(max(0., 1. - r), 3.);
        vec3 color = vec3(1.,.39,.08) + vec3(0.,.65,.9) * t;
        gl_FragColor = vec4(color, (t + halo * .62) * strength);
      }
    `,
  });
  const glow = new Mesh(new PlaneGeometry(480, 480), material);
  glow.frustumCulled = false;
  return glow;
}
