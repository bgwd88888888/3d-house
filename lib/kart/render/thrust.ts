import { AdditiveBlending, DoubleSide, Mesh, PlaneGeometry, ShaderMaterial } from "three";
import { jetPower } from "./boostMotion";
import type { Driver } from "../grid";

// Both nozzles share one transparent sheet. The core breaks into shock diamonds at full boost.
export function exhaust() {
  const material = new ShaderMaterial({
    blending: AdditiveBlending, transparent: true, side: DoubleSide, depthWrite: false,
    uniforms: { phase: { value: 0 }, power: { value: 0 } },
    vertexShader: `
      varying vec2 st;
      void main() {
        st = uv;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.);
      }`,
    fragmentShader: `
      varying vec2 st;
      uniform float phase, power;
      void main() {
        float v = 1. - st.y;
        float x = abs(st.x - .5) * 2.16 - .39;
        float wave = .5 + .5 * sin(41. * v - phase);
        float radius = max(.003, (.15 + wave * .047 + power * .023) * (1. - v * v));
        float d = abs(x + sin(v * 25. - phase * .5) * .021 * v) / radius;
        float diamond = max(0., 1. - 1.65 * d - 2. * abs(fract(v * 5. - phase * .034) - .5));
        float core = exp(-5. * d * d) * (1. - v) + diamond * .68;
        float glow = exp(-.73 * d * d) * (1. - v * .79);
        vec3 hue = mix(vec3(.01,.7,1.), vec3(.35,.08,1.), smoothstep(.6,1.,power));
        hue = mix(hue,vec3(1.,.17,.54),smoothstep(1.,1.38,power));
        vec3 rgb = hue * glow + vec3(.54,1.,1.) * core;
        gl_FragColor = vec4(rgb, (1. - smoothstep(.68,1.,v)) * smoothstep(0.,.042,v));
        #include <colorspace_fragment>
      }`,
  });
  const geometry = new PlaneGeometry(2.16, 1).translate(0, -0.5, 0).rotateX(-Math.PI / 2);
  const mesh = new Mesh(geometry, material);
  mesh.position.set(0, 0.507, 1.625);
  mesh.visible = false;
  function animate(time: number, car?: Driver, preview = 0) {
    mesh.visible = car ? car.boostTime > 0 || car.miniTime > 0 : preview > 0.01;
    if (!mesh.visible) return;
    const power = car ? jetPower(car) : preview;
    material.uniforms.phase.value = time * 51;
    material.uniforms.power.value = power;
    const length = power * 2.92 + (car?.doubleTime ? 0.5 : 0);
    mesh.scale.z = length * (1 + 0.072 * Math.sin(time * 51));
  }
  return { mesh, animate };
}
