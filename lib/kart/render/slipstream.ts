import { AdditiveBlending, BufferGeometry, Float32BufferAttribute, Mesh, ShaderMaterial, type Group } from "three";
import { clamp } from "../track";
import { randomSource } from "./geometry";

// Thin fans occupy only the outer edges of the display. Cruising at speed
// needs no full-screen pass or intermediate render target.
export function slipstream(root: Group) {
  const random = randomSource(152);
  const vertices: number[] = [], seeds: number[] = [];
  for (let i = 0; i < 38; i++) {
    const side = i % 2 ? -1 : 1;
    const height = random() * 2.6 - 1.38;
    const seed = random();
    for (const [x, y] of [[0, 0], [1, -side], [1, side]]) {
      vertices.push(x, y, side);
      seeds.push(height, seed);
    }
  }
  const geometry = new BufferGeometry();
  geometry.setAttribute("position", new Float32BufferAttribute(vertices, 3));
  geometry.setAttribute("seed", new Float32BufferAttribute(seeds, 2));
  const phase = { value: 0 }, power = { value: 0 };
  const rays = new Mesh(geometry, new ShaderMaterial({
    transparent: true, depthWrite: false, depthTest: false, blending: AdditiveBlending,
    uniforms: { phase, power },
    vertexShader: `
      attribute vec2 seed;
      uniform float phase, power;
      varying float opacity;
      void main(){
        float p = fract(phase * (.76 + seed.y * .62) + seed.y * 53.);
        float r = .58 + p * .54 + position.x * (.08 + power * .16);
        vec2 xy = vec2(position.z, seed.x) * r;
        xy.y += .13 + position.y * (.0013 + seed.y * .0018);
        opacity = sin(p * 3.14159) * power * (.12 + .17 * seed.y);
        gl_Position = vec4(xy, 0., 1.);
      }`,
    fragmentShader: `
      varying float opacity;
      void main(){
        gl_FragColor = vec4(.52, .84, 1., opacity);
        #include <colorspace_fragment>
      }`,
  }));
  rays.frustumCulled = false;
  rays.renderOrder = 8;
  root.add(rays);
  return (dt: number, speed: number, boost: number) => {
    const fast = clamp((speed - 42) / 26, 0, 1);
    phase.value += speed * dt * 0.055;
    power.value = Math.min(1, fast * (0.52 + boost * 0.55));
    rays.visible = power.value > 0.02;
  };
}
