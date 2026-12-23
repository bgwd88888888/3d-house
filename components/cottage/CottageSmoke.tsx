"use client";

/** 东侧烟囱飘出的薄烟：一串面向镜头的软雾团，随风拉长变淡。 */
import { useMemo, useEffect } from "react";
import * as THREE from "three";
import type { SharedUniforms } from "@/lib/cottage/grass";
import { CHIMNEY_TOP } from "@/lib/cottage/house";

const PUFFS = 26;

const vertexShader = /* glsl */ `
  attribute float seed;
  uniform float uTime, uWind;
  varying vec2 vUv;
  varying float vAge;
  varying float vSeed;
  void main() {
    float age = fract(uTime * 0.052 + seed);
    vec3 at = vec3(${CHIMNEY_TOP.map((v) => v.toFixed(2)).join(", ")});
    float drift = pow(age, 1.35);
    at.y += 2.9 * age + 0.9 * drift;
    at.xz += vec2(0.86, 0.42) * drift * (2.6 + 2.2 * uWind);
    at.x += sin(age * 7.0 + seed * 40.0 + uTime * 0.2) * 0.26 * age;
    at.z += cos(age * 6.0 + seed * 31.0) * 0.26 * age;
    float size = 0.16 + 1.75 * age;
    float spin = seed * 40.0 + age * 1.4;
    vec2 corner = mat2(cos(spin), -sin(spin), sin(spin), cos(spin)) * position.xy * size;
    vec4 view = viewMatrix * vec4(at, 1.0);
    view.xy += corner;
    vUv = position.xy * 2.0;
    vAge = age;
    vSeed = seed;
    gl_Position = projectionMatrix * view;
  }
`;
const fragmentShader = /* glsl */ `
  uniform vec3 uTint;
  varying vec2 vUv;
  varying float vAge;
  varying float vSeed;
  float hash(vec2 p) { return fract(sin(dot(p, vec2(41.3, 289.1))) * 43758.5); }
  float noise(vec2 p) {
    vec2 i = floor(p), f = fract(p);
    f = f * f * (3.0 - 2.0 * f);
    return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1)), f.x), f.y);
  }
  void main() {
    float body = 1.0 - smoothstep(0.1, 1.0, length(vUv));
    float wisps = noise(vUv * 2.1 + vSeed * 50.0) * 0.6 + noise(vUv * 5.0 - vSeed * 30.0) * 0.4;
    float alpha = body * smoothstep(0.18, 0.8, wisps + body * 0.35) * smoothstep(0.0, 0.05, vAge) * pow(1.0 - vAge, 1.7) * 0.3;
    gl_FragColor = vec4(uTint, alpha);
  }
`;

export function CottageSmoke({ shared, brightness }: { shared: SharedUniforms; brightness: number }) {
  const mesh = useMemo(() => {
    const quad = new THREE.PlaneGeometry(1, 1);
    const geometry = new THREE.InstancedBufferGeometry();
    geometry.setIndex(quad.index);
    geometry.setAttribute("position", quad.getAttribute("position"));
    geometry.setAttribute("seed", new THREE.InstancedBufferAttribute(Float32Array.from({ length: PUFFS }, (_, i) => i / PUFFS), 1));
    geometry.instanceCount = PUFFS;
    const material = new THREE.ShaderMaterial({
      vertexShader, fragmentShader, transparent: true, depthWrite: false,
      uniforms: { uTime: shared.uTime, uWind: shared.uWind, uTint: { value: new THREE.Vector3(1, 1, 1) } },
    });
    const object = new THREE.Mesh(geometry, material);
    object.frustumCulled = false;
    return object;
  }, [shared]);

  useEffect(() => {
    (mesh.material.uniforms.uTint.value as THREE.Vector3).set(0.92, 0.95, 1).multiplyScalar(brightness);
  }, [brightness, mesh]);
  useEffect(() => () => {
    mesh.geometry.dispose();
    mesh.material.dispose();
  }, [mesh]);

  return <primitive object={mesh} />;
}
