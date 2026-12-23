/**
 * 小院后期：多重采样 HDR 主画面 → 半分辨率环境遮蔽 → 泛光 → 合成。
 *
 * 合成阶段统一处理空气透视、遮蔽、曝光、AgX 色调映射与轻度胶片调色，
 * 场景内的材质因此只需要输出线性辐射亮度。
 */
import * as THREE from "three";
import { FullScreenQuad } from "three/addons/postprocessing/Pass.js";
import { SKY_MAPPING_GLSL, type CottageWeather } from "@/lib/cottage/atmosphere";

const BLOOM_LEVELS = 5;

const quadVertex = /* glsl */ `
  varying vec2 vUv;
  void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }
`;

const VIEW_GLSL = /* glsl */ `
  uniform highp sampler2D tDepth;
  uniform mat4 uProjInv;
  vec3 viewAt(vec2 uv) {
    float depth = textureLod(tDepth, uv, 0.0).r;
    vec4 p = uProjInv * vec4(vec3(uv, depth) * 2.0 - 1.0, 1.0);
    return p.xyz / p.w;
  }
  float ign(vec2 p) { return fract(52.9829189 * fract(dot(p, vec2(0.06711056, 0.00583715)))); }
`;

const aoFragment = /* glsl */ `
  varying vec2 vUv;
  uniform vec2 uTexel;
  uniform float uProjScale;
  ${VIEW_GLSL}
  void main() {
    vec3 p = viewAt(vUv);
    if (p.z < -140.0) { gl_FragColor = vec4(1.0, -p.z, 0.0, 1.0); return; }
    vec3 l = viewAt(vUv - vec2(uTexel.x, 0.0)), r = viewAt(vUv + vec2(uTexel.x, 0.0));
    vec3 d = viewAt(vUv - vec2(0.0, uTexel.y)), u = viewAt(vUv + vec2(0.0, uTexel.y));
    vec3 dx = abs(r.z - p.z) < abs(p.z - l.z) ? r - p : p - l;
    vec3 dy = abs(u.z - p.z) < abs(p.z - d.z) ? u - p : p - d;
    vec3 n = normalize(cross(dx, dy));
    float spin = ign(gl_FragCoord.xy) * 6.2831853;
    float sum = 0.0;
    // 两档半径：小半径刻画砖缝叶丛，大半径压暗檐下和墙根。
    for (int i = 0; i < 14; i++) {
      float f = (float(i) + 0.5) / 14.0;
      float radius = i % 2 == 0 ? 0.32 : 1.25;
      float px = min(radius * uProjScale / -p.z, 150.0) * sqrt(f);
      float a = float(i) * 2.39996 + spin;
      vec3 v = viewAt(vUv + vec2(cos(a), sin(a)) * px * uTexel) - p;
      float dd = dot(v, v);
      float fall = clamp(1.0 - dd / (radius * radius), 0.0, 1.0);
      sum += max(0.0, dot(v, n) / sqrt(dd + 1e-5) - 0.12) * fall * fall;
    }
    float ao = clamp(1.0 - sum * 2.4 / 14.0, 0.0, 1.0);
    gl_FragColor = vec4(mix(ao, 1.0, smoothstep(70.0, 140.0, -p.z)), -p.z, 0.0, 1.0);
  }
`;

const aoBlurFragment = /* glsl */ `
  varying vec2 vUv;
  uniform sampler2D tAo;
  uniform vec2 uAxis;
  void main() {
    vec2 c = texture2D(tAo, vUv).rg;
    float sum = c.r, total = 1.0;
    for (int i = -3; i <= 3; i++) {
      if (i == 0) continue;
      vec2 s = texture2D(tAo, vUv + uAxis * float(i)).rg;
      float w = exp(-float(i * i) * 0.14) * exp(-abs(s.g - c.g) * 22.0 / (1.0 + c.g * 0.12));
      sum += s.r * w; total += w;
    }
    gl_FragColor = vec4(sum / total, c.g, 0.0, 1.0);
  }
`;

const bloomDownFragment = /* glsl */ `
  varying vec2 vUv;
  uniform sampler2D tInput;
  uniform vec2 uTexel;
  uniform float uFirst;
  vec3 tap(vec2 o) {
    vec3 c = min(texture2D(tInput, vUv + o * uTexel).rgb, vec3(60.0));
    // 首层做 Karis 加权，抑制高光闪烁。
    return uFirst > 0.5 ? c / (1.0 + dot(c, vec3(0.25))) : c;
  }
  void main() {
    vec3 c = tap(vec2(0.0)) * 0.25;
    c += (tap(vec2(-1.0, -1.0)) + tap(vec2(1.0, -1.0)) + tap(vec2(-1.0, 1.0)) + tap(vec2(1.0, 1.0))) * 0.125;
    c += (tap(vec2(-2.0, 0.0)) + tap(vec2(2.0, 0.0)) + tap(vec2(0.0, -2.0)) + tap(vec2(0.0, 2.0))) * 0.0625;
    gl_FragColor = vec4(c, 1.0);
  }
`;

const bloomUpFragment = /* glsl */ `
  varying vec2 vUv;
  uniform sampler2D tInput;
  uniform vec2 uTexel;
  void main() {
    vec3 c = texture2D(tInput, vUv).rgb * 0.25;
    for (int x = -1; x <= 1; x++) for (int y = -1; y <= 1; y++) {
      if (x == 0 && y == 0) continue;
      float w = (x == 0 || y == 0) ? 0.125 : 0.0625;
      c += texture2D(tInput, vUv + vec2(x, y) * uTexel).rgb * w;
    }
    gl_FragColor = vec4(c, 1.0);
  }
`;

const compositeFragment = /* glsl */ `
  varying vec2 vUv;
  uniform sampler2D tColor;
  uniform sampler2D tAo;
  uniform sampler2D tBloom;
  uniform sampler2D uSkyLut;
  uniform mat4 uViewInv;
  uniform vec2 uTexel;
  uniform float uFog;
  uniform float uExposure;
  uniform float uSaturation;
  uniform float uOvercast;
  uniform float uTime;
  uniform float uFade;
  ${VIEW_GLSL}
  ${SKY_MAPPING_GLSL}

  vec3 agxContrast(vec3 x) {
    vec3 x2 = x * x, x4 = x2 * x2;
    return 15.5 * x4 * x2 - 40.14 * x4 * x + 31.96 * x4 - 6.868 * x2 * x + 0.4298 * x2 + 0.1191 * x - 0.00232;
  }
  vec3 agx(vec3 color) {
    const mat3 toRec2020 = mat3(0.6274, 0.0691, 0.0164, 0.3293, 0.9195, 0.0880, 0.0433, 0.0113, 0.8956);
    const mat3 toSrgb = mat3(1.6605, -0.1246, -0.0182, -0.5876, 1.1329, -0.1006, -0.0728, -0.0083, 1.1187);
    const mat3 inset = mat3(0.856627153315983, 0.137318972929847, 0.11189821299995,
      0.0951212405381588, 0.761241990602591, 0.0767994186031903,
      0.0482516061458583, 0.101439036467562, 0.811302368396859);
    const mat3 outset = mat3(1.1271005818144368, -0.1413297634984383, -0.14132976349843826,
      -0.11060664309660323, 1.157823702216272, -0.11060664309660294,
      -0.016493938717834573, -0.016493938717834257, 1.2519364065950405);
    color = inset * (toRec2020 * color);
    color = clamp((log2(max(color, 1e-10)) + 12.47393) / (4.026069 + 12.47393), 0.0, 1.0);
    color = agxContrast(color);
    // 胶片式观感：略加反差与饱和，抵消 AgX 默认的平淡。
    // 阴天光比小，多加一点反差，暗部才沉得下去。
    color = pow(max(color, 0.0), vec3(1.42 + 0.2 * uOvercast)) * (1.13 + 0.09 * uOvercast);
    float luma = dot(color, vec3(0.2126, 0.7152, 0.0722));
    color = luma + (color - luma) * uSaturation * 1.12;
    color = outset * color;
    color = pow(max(color, 0.0), vec3(2.2));
    return clamp(toSrgb * color, 0.0, 1.0);
  }

  // 半分辨率遮蔽按深度上采样，避免叶缘和檐口出现光晕。
  float aoAt(vec2 uv, float depth) {
    vec2 size = vec2(textureSize(tAo, 0));
    vec2 base = floor(uv * size - 0.5) + 0.5;
    vec2 f = uv * size - base;
    float sum = 0.0, total = 1e-4;
    for (int x = 0; x < 2; x++) for (int y = 0; y < 2; y++) {
      vec2 s = texture2D(tAo, (base + vec2(x, y)) / size).rg;
      float w = (x == 0 ? 1.0 - f.x : f.x) * (y == 0 ? 1.0 - f.y : f.y);
      w = (w + 0.02) / (0.02 + abs(s.g - depth) / (0.2 + depth * 0.02));
      sum += s.r * w; total += w;
    }
    return sum / total;
  }

  void main() {
    vec3 color = texture2D(tColor, vUv).rgb;
    float raw = texture2D(tDepth, vUv).r;
    if (raw < 0.99999) {
      vec3 view = viewAt(vUv);
      // 阴天几乎只有天光，遮蔽对明暗的影响更大。
      float ao = pow(aoAt(vUv, -view.z), 1.0 + 0.75 * uOvercast);
      // 受遮蔽处偏暖，模拟邻近表面的多次反弹。
      color *= mix(vec3(ao), pow(vec3(ao), vec3(0.78, 0.9, 1.0)), 0.7);
      vec3 world = mat3(uViewInv) * view;
      float dist = length(world);
      vec3 dir = world / dist;
      vec3 air = texture2D(uSkyLut, skyDirToUv(normalize(vec3(dir.x, max(dir.y, 0.0) + 0.035, dir.z)))).rgb;
      air = mix(air, vec3(dot(air, vec3(0.3, 0.55, 0.15))) * vec3(0.96, 1.0, 1.05), uOvercast);
      vec3 through = exp(-dist * uFog * vec3(0.72, 0.95, 1.35));
      color = color * through + air * (1.0 - through) * 0.92;
    }
    color = mix(color, texture2D(tBloom, vUv).rgb / 5.0, 0.045);
    vec2 centered = (vUv - 0.5) * vec2(1.05, 0.9);
    color *= 1.0 - smoothstep(0.12, 0.62, dot(centered, centered) * 1.55) * 0.42;
    color = agx(color * uExposure);
    // 高光偏暖、暗部偏冷的极轻分离色调。
    float luma = dot(color, vec3(0.2126, 0.7152, 0.0722));
    color *= mix(vec3(0.985, 1.0, 1.02), vec3(1.012, 1.002, 0.985), smoothstep(0.02, 0.6, luma));
    vec4 encoded = vec4(color, 1.0);
    encoded = sRGBTransferOETF(encoded);
    float grain = fract(sin(dot(gl_FragCoord.xy + fract(uTime) * 71.0, vec2(12.9898, 78.233))) * 43758.5453) - 0.5;
    encoded.rgb += grain * 0.014;
    gl_FragColor = vec4(encoded.rgb * uFade, 1.0);
  }
`;

function pass(fragmentShader: string, uniforms: Record<string, THREE.IUniform>) {
  return new THREE.ShaderMaterial({
    vertexShader: quadVertex,
    fragmentShader,
    uniforms,
    depthTest: false,
    depthWrite: false,
    toneMapped: false,
  });
}

export function createCottagePost(renderer: THREE.WebGLRenderer, skyLut: THREE.Texture) {
  const half = { type: THREE.HalfFloatType, depthBuffer: false } as const;
  const scene = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, samples: 4 });
  scene.depthTexture = new THREE.DepthTexture(4, 4, THREE.UnsignedIntType);
  const ao = [0, 1].map(() => new THREE.WebGLRenderTarget(4, 4, {
    ...half,
    format: THREE.RGFormat,
    minFilter: THREE.NearestFilter,
    magFilter: THREE.NearestFilter,
  }));
  const bloom = Array.from({ length: BLOOM_LEVELS }, () => new THREE.WebGLRenderTarget(4, 4, half));

  const depth = { value: scene.depthTexture };
  const projInv = { value: new THREE.Matrix4() };
  const aoMaterial = pass(aoFragment, {
    tDepth: depth, uProjInv: projInv, uTexel: { value: new THREE.Vector2() }, uProjScale: { value: 1 },
  });
  const blurMaterial = pass(aoBlurFragment, { tAo: { value: null }, uAxis: { value: new THREE.Vector2() } });
  const downMaterial = pass(bloomDownFragment, {
    tInput: { value: null }, uTexel: { value: new THREE.Vector2() }, uFirst: { value: 0 },
  });
  const upMaterial = pass(bloomUpFragment, { tInput: { value: null }, uTexel: { value: new THREE.Vector2() } });
  upMaterial.blending = THREE.AdditiveBlending;
  upMaterial.transparent = true;
  const composite = pass(compositeFragment, {
    tColor: { value: scene.texture },
    tAo: { value: ao[0].texture },
    tBloom: { value: bloom[0].texture },
    tDepth: depth,
    uSkyLut: { value: skyLut },
    uProjInv: projInv,
    uViewInv: { value: new THREE.Matrix4() },
    uTexel: { value: new THREE.Vector2() },
    uFog: { value: 0.0005 },
    uExposure: { value: 0.4 },
    uSaturation: { value: 1 },
    uOvercast: { value: 0 },
    uTime: { value: 0 },
    uFade: { value: 0 },
  });
  const quad = new FullScreenQuad(composite);
  const materials = [aoMaterial, blurMaterial, downMaterial, upMaterial, composite];

  const draw = (material: THREE.Material, target: THREE.WebGLRenderTarget | null) => {
    quad.material = material;
    renderer.setRenderTarget(target);
    quad.render(renderer);
  };

  return {
    setSize(width: number, height: number) {
      const w = Math.max(4, Math.floor(width));
      const h = Math.max(4, Math.floor(height));
      if (scene.width === w && scene.height === h) return;
      scene.setSize(w, h);
      for (const target of ao) target.setSize(w >> 1, h >> 1);
      bloom.forEach((target, i) => target.setSize(Math.max(2, w >> (i + 1)), Math.max(2, h >> (i + 1))));
    },
    setWeather(weather: CottageWeather) {
      composite.uniforms.uFog.value = weather.fogDensity;
      composite.uniforms.uExposure.value = weather.exposure;
      composite.uniforms.uSaturation.value = weather.saturation;
      composite.uniforms.uOvercast.value = weather.overcast;
    },
    /** 以场景缓冲的输出格式预编译，避免首次使用时才链接着色器。 */
    warm(world: THREE.Scene, camera: THREE.Camera) {
      const target = renderer.getRenderTarget();
      renderer.setRenderTarget(scene);
      renderer.compile(world, camera);
      renderer.setRenderTarget(target);
    },
    render(world: THREE.Scene, camera: THREE.PerspectiveCamera, time: number, fade: number) {
      const autoClear = renderer.autoClear;
      renderer.autoClear = true;
      renderer.setRenderTarget(scene);
      renderer.render(world, camera);
      renderer.autoClear = false;

      projInv.value.copy(camera.projectionMatrixInverse);
      const aoTexel = aoMaterial.uniforms.uTexel.value as THREE.Vector2;
      aoTexel.set(1 / ao[0].width, 1 / ao[0].height);
      aoMaterial.uniforms.uProjScale.value = camera.projectionMatrix.elements[5] * 0.5 * ao[0].height;
      draw(aoMaterial, ao[0]);
      blurMaterial.uniforms.tAo.value = ao[0].texture;
      blurMaterial.uniforms.uAxis.value.set(aoTexel.x, 0);
      draw(blurMaterial, ao[1]);
      blurMaterial.uniforms.tAo.value = ao[1].texture;
      blurMaterial.uniforms.uAxis.value.set(0, aoTexel.y);
      draw(blurMaterial, ao[0]);

      let input: THREE.WebGLRenderTarget = scene;
      bloom.forEach((target, i) => {
        downMaterial.uniforms.tInput.value = input.texture;
        downMaterial.uniforms.uTexel.value.set(1 / input.width, 1 / input.height);
        downMaterial.uniforms.uFirst.value = i === 0 ? 1 : 0;
        draw(downMaterial, target);
        input = target;
      });
      for (let i = BLOOM_LEVELS - 1; i > 0; i -= 1) {
        upMaterial.uniforms.tInput.value = bloom[i].texture;
        upMaterial.uniforms.uTexel.value.set(1 / bloom[i].width, 1 / bloom[i].height);
        draw(upMaterial, bloom[i - 1]);
      }

      const u = composite.uniforms;
      u.uViewInv.value.copy(camera.matrixWorld);
      u.uTexel.value.set(1 / scene.width, 1 / scene.height);
      u.uTime.value = time;
      u.uFade.value = fade;
      draw(composite, null);
      renderer.autoClear = autoClear;
    },
    dispose() {
      scene.depthTexture?.dispose();
      for (const target of [scene, ...ao, ...bloom]) target.dispose();
      for (const material of materials) material.dispose();
      quad.dispose();
    },
  };
}
