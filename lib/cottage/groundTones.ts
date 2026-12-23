/** 把草地用到的几层噪声一次性画进贴图，草叶顶点与地面像素都只需取样，不再逐帧计算。 */
import * as THREE from "three";
import { FullScreenQuad } from "three/addons/postprocessing/Pass.js";
import { NOISE_GLSL, TONE_SIZE_METERS } from "@/lib/cottage/terrain";

const RESOLUTION = 1024;

export function bakeGroundTones(renderer: THREE.WebGLRenderer): THREE.WebGLRenderTarget {
  const target = new THREE.WebGLRenderTarget(RESOLUTION, RESOLUTION, {
    depthBuffer: false, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter,
    // 超出范围后镜像延续，边界没有接缝。
    wrapS: THREE.MirroredRepeatWrapping, wrapT: THREE.MirroredRepeatWrapping,
  });
  const material = new THREE.ShaderMaterial({
    depthTest: false, depthWrite: false, toneMapped: false,
    vertexShader: "varying vec2 vUv; void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }",
    fragmentShader: /* glsl */ `
      varying vec2 vUv;
      ${NOISE_GLSL}
      void main() {
        vec2 wp = (vUv - 0.5) * ${TONE_SIZE_METERS.toFixed(1)};
        gl_FragColor = vec4(gFbm(wp * 0.085 + 3.7), gFbm(wp * 0.42 - 9.0), gFbm(wp * 0.95 + 31.0), gNoise(wp * 0.7));
      }
    `,
  });
  const quad = new FullScreenQuad(material);
  const previous = renderer.getRenderTarget();
  renderer.setRenderTarget(target);
  quad.render(renderer);
  renderer.setRenderTarget(previous);
  quad.dispose();
  material.dispose();
  return target;
}
