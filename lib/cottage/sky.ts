/**
 * 小院天空：物理大气查找表 + 离线体积云全景 + 同源环境光。
 *
 * 大气只在天气变化时积分一次；云层由 scripts/prepare-cottage-sky.py 预先步进成贴图。
 * 环境光由同一片天空生成，窗玻璃、水面和背光面的颜色因此与天色一致。
 */
import * as THREE from "three";
import { FullScreenQuad } from "three/addons/postprocessing/Pass.js";
import {
  ATMOSPHERE_GLSL,
  SKY_MAPPING_GLSL,
  sunDirection,
  sunTransmittance,
  type CottageWeather,
} from "@/lib/cottage/atmosphere";

const CLOUD_DRIFT = 0.00006;

const domeVertex = /* glsl */ `
  varying vec3 vDir;
  void main() {
    vDir = position;
    vec4 clip = projectionMatrix * vec4(mat3(viewMatrix) * position, 1.0);
    gl_Position = clip.xyww;
  }
`;

const domeFragment = /* glsl */ `
  varying vec3 vDir;
  uniform sampler2D uSkyLut;
  uniform sampler2D uClouds;
  uniform float uDrift;
  uniform float uSunDisc;
  uniform vec3 uSunDir;
  uniform vec3 uSunColor;
  uniform vec3 uGround;
  uniform float uGroundMix;
  uniform float uFillSaturation;
  ${SKY_MAPPING_GLSL}
  void main() {
    vec3 d = normalize(vDir);
    vec3 col = texture2D(uSkyLut, skyDirToUv(vec3(d.x, max(d.y, 0.002), d.z))).rgb;
    float mu = dot(d, uSunDir);
    col += uSunColor * uSunDisc * (smoothstep(0.99988, 0.99994, mu) * 60.0 + pow(max(mu, 0.0), 900.0) * 0.45);
    vec2 uv = skyDirToUv(d);
    // 固定取最高一级，避免方位角首尾相接处的导数突变留下一条竖线。
    vec4 cloud = textureLod(uClouds, vec2(uv.x + uDrift, max(0.0, uv.y * 2.0 - 1.0)), 0.0);
    col = mix(col, cloud.rgb * cloud.rgb * 9.0, cloud.a * smoothstep(0.0, 0.01, d.y));
    // 只给环境光使用：地平线以下换成草地反光，墙根和檐底才有暖绿色的反射。
    col = mix(col, uGround, uGroundMix * smoothstep(0.02, -0.12, d.y));
    col = mix(vec3(dot(col, vec3(0.2126, 0.7152, 0.0722))), col, mix(1.0, uFillSaturation, uGroundMix));
    gl_FragColor = vec4(col, 1.0);
  }
`;

export function createCottageSky(renderer: THREE.WebGLRenderer) {
  const lut = new THREE.WebGLRenderTarget(512, 256, {
    type: THREE.HalfFloatType,
    depthBuffer: false,
    wrapS: THREE.RepeatWrapping,
  });
  const lutMaterial = new THREE.ShaderMaterial({
    vertexShader: "varying vec2 vUv; void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }",
    fragmentShader: /* glsl */ `
      varying vec2 vUv;
      ${SKY_MAPPING_GLSL}
      ${ATMOSPHERE_GLSL}
      void main() { gl_FragColor = vec4(skyRadiance(skyUvToDir(vUv)), 1.0); }
    `,
    uniforms: {
      uSunDir: { value: new THREE.Vector3(0, 1, 0) },
      uSunStrength: { value: 1 },
      uHaze: { value: 1 },
    },
    depthTest: false,
    depthWrite: false,
  });
  const uniforms = {
    uSkyLut: { value: lut.texture },
    uClouds: { value: null as THREE.Texture | null },
    uDrift: { value: 0 },
    uSunDisc: { value: 1 },
    uSunDir: { value: new THREE.Vector3(0, 1, 0) },
    uSunColor: { value: new THREE.Color() },
    uGround: { value: new THREE.Color() },
    uGroundMix: { value: 0 },
    uFillSaturation: { value: 1 },
  };
  const material = new THREE.ShaderMaterial({
    vertexShader: domeVertex,
    fragmentShader: domeFragment,
    uniforms,
    side: THREE.BackSide,
    depthWrite: false,
    fog: false,
    toneMapped: false,
  });
  const geometry = new THREE.SphereGeometry(1, 64, 32);
  const makeDome = () => {
    const mesh = new THREE.Mesh(geometry, material);
    mesh.frustumCulled = false;
    // 天空最后画，只填没有被实体挡住的像素。
    mesh.renderOrder = 4;
    return mesh;
  };
  const dome = makeDome();
  const envScene = new THREE.Scene();
  envScene.add(makeDome());
  const pmrem = new THREE.PMREMGenerator(renderer);
  const quad = new FullScreenQuad(lutMaterial);
  let environment: THREE.WebGLRenderTarget | null = null;

  return {
    dome,
    lut: lut.texture,
    /** 切换天气并返回新的环境光贴图；调用方负责挂到场景上。 */
    apply(weather: CottageWeather, clouds: THREE.Texture, ground: readonly [number, number, number], fillSaturation: number): THREE.Texture {
      const direction = sunDirection(weather);
      const sun = sunTransmittance(weather).multiplyScalar(weather.sunStrength);
      lutMaterial.uniforms.uSunDir.value.copy(direction);
      lutMaterial.uniforms.uSunStrength.value = weather.sunStrength;
      lutMaterial.uniforms.uHaze.value = weather.haze;
      const target = renderer.getRenderTarget();
      renderer.setRenderTarget(lut);
      quad.render(renderer);
      renderer.setRenderTarget(target);

      uniforms.uClouds.value = clouds;
      uniforms.uSunDir.value.copy(direction);
      uniforms.uSunColor.value.copy(sun).multiplyScalar(weather.directScale);
      const lift = Math.max(direction.y, 0.08) * (0.25 + 0.75 * Math.min(1, weather.directScale));
      uniforms.uGround.value.setRGB(...ground).multiply(sun).multiplyScalar(lift * 0.45);

      uniforms.uFillSaturation.value = fillSaturation;
      uniforms.uSunDisc.value = 0;
      uniforms.uGroundMix.value = 1;
      const next = pmrem.fromScene(envScene, 0.01, 0.1, 10);
      uniforms.uSunDisc.value = 1;
      uniforms.uGroundMix.value = 0;
      environment?.dispose();
      environment = next;
      return next.texture;
    },
    drift(delta: number) {
      uniforms.uDrift.value = (uniforms.uDrift.value + delta * CLOUD_DRIFT) % 1;
    },
    dispose() {
      for (const item of [lut, lutMaterial, material, geometry, pmrem, quad]) item.dispose();
      environment?.dispose();
    },
  };
}
