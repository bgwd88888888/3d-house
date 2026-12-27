import {
  DepthTexture, LinearMipmapLinearFilter, ShaderMaterial, SRGBColorSpace, Vector2, Vector3, WebGLRenderTarget,
  type Object3D, type PerspectiveCamera, type Scene, type WebGLRenderer,
} from "three";
import { FullScreenQuad } from "three/examples/jsm/postprocessing/Pass.js";

// Defocus distant scenery using the actual depth buffer. The streak direction
// follows the projected racing line so the next apex stays readable in a drift.
export function boostLens(touch: boolean) {
  const taps = touch ? 5 : 12;
  const size = new Vector2();
  const frame = new WebGLRenderTarget(1, 1, {
    depthTexture: new DepthTexture(1, 1), colorSpace: SRGBColorSpace, samples: touch ? 2 : 4,
    generateMipmaps: true, minFilter: LinearMipmapLinearFilter,
  });
  const shader = new ShaderMaterial({
    depthWrite: false, depthTest: false,
    uniforms: {
      image: { value: frame.texture }, depth: { value: frame.depthTexture },
      focus: { value: new Vector2() }, clip: { value: new Vector2() },
      aspect: { value: 1 }, strength: { value: 0 },
      exhaust: { value: new Vector3() }, plume: { value: new Vector3() }, clock: { value: 0 },
    },
    vertexShader: `
      varying vec2 point;
      void main() {
        point = uv;
        gl_Position = vec4(position.xy, 0., 1.);
      }`,
    fragmentShader: `
      uniform sampler2D image, depth;
      uniform vec2 focus, clip;
      uniform float aspect, strength, clock;
      uniform vec3 exhaust, plume;
      varying vec2 point;

      vec3 expose() {
        // Refract just the hot air directly behind the nozzles, including
        // when the kart is sideways. Leave the rest of the cockpit sharp.
        vec2 uv = point;
        if (point.y < .48 && strength > .05) {
          vec2 scale = vec2(aspect, 1.);
          vec2 jet = (plume.xy - exhaust.xy) * scale;
          vec2 delta = (point - exhaust.xy) * scale;
          float t = clamp(dot(jet, delta) / max(.0001, dot(jet, jet)), 0., 1.);
          float heat = (1. - smoothstep(.02, .146, length(delta - t * jet))) * t;
          uv += sin(point.yx * vec2(250., 179.) + clock * vec2(28., 17.)) * heat * .004 * strength / scale;
        }
        vec3 base = textureLod(image, uv, 0.).rgb;
        float z = texture2D(depth, point).r;
        float metres = clip.x * clip.y / (clip.y - z * (clip.y - clip.x));
        vec2 ray = point - focus;
        float screen = length(ray * vec2(1.24, .94));
        float edge = smoothstep(.17, .65, screen);
        // Preserve the cockpit, exhausts and the road underneath the player.
        float flank = smoothstep(.19, .38, abs(point.x - .5) * min(aspect, 1.5));
        float mask = max(flank, smoothstep(.43, .62, point.y));
        float subject = mix(mask, 1., smoothstep(13., 25., metres));
        float nearBlur = 1. - smoothstep(3., 11., metres);
        float plane = mix(68., 29., strength);
        float farBlur = smoothstep(plane, plane + 73., metres);
        float coc = (nearBlur * flank + farBlur * mix(.46, 1., edge)) * strength;
        float streak = edge * strength * subject;
        if (max(streak, coc) < .025) return base;

        vec2 travel = ray * streak * (.095 + .072 * (1. - smoothstep(6., 48., metres)));
        vec2 aperture = vec2(1. / aspect, 1.) * (.0068 * coc);
        // Cover the gaps between taps instead of repeating sharp silhouettes at high speed.
        vec2 pixels = vec2(textureSize(image, 0));
        float footprint = max(length(travel * pixels) / ${taps + 2}., aperture.y * pixels.y * .42);
        float lod = log2(clamp(footprint, 1., 10.));
        vec2 petal = vec2(.372, .928);
        vec3 sum = base;
        float weight = 1.;
        for (int i = 0; i < ${taps}; i++) {
          float t = (float(i) + .5) / ${taps}.;
          petal = mat2(-.73737, .67549, -.67549, -.73737) * petal;
          vec2 at = point + travel * (.27 - t) + aperture * petal * sqrt(t);
          vec3 tap = textureLod(image, at, lod).rgb;
          float w = 1. + .78 * max(tap.r, max(tap.g, tap.b)) * coc;
          sum += tap * w;
          weight += w;
        }
        vec3 color = mix(base, sum / weight, smoothstep(.025, .39, max(streak, coc)));
        color += vec3(.024, .055, .095) * streak * streak;
        return color;
      }

      void main() {
        gl_FragColor = vec4(expose(), 1.);
        #include <colorspace_fragment>
      }`,
  });
  const quad = new FullScreenQuad(shader);
  return {
    draw(renderer: WebGLRenderer, scene: Scene, camera: PerspectiveCamera, focus: Vector2, strength: number, warmup: Object3D | undefined, time: number, body?: Object3D) {
      // Allocate multisample storage and compile the lens on the grid, before the first launch.
      if (strength <= 0.02 && !warmup) {
        renderer.render(scene, camera);
        return;
      }
      renderer.getDrawingBufferSize(size);
      frame.setSize(size.x, size.y);
      shader.uniforms.clock.value = time;
      const start = shader.uniforms.exhaust.value;
      const end = shader.uniforms.plume.value;
      if (body) {
        body.localToWorld(start.set(0, 0.51, 1.86)).project(camera).multiplyScalar(0.5).addScalar(0.5);
        body.localToWorld(end.set(0, 0.51, 4.7)).project(camera).multiplyScalar(0.5).addScalar(0.5);
      } else end.copy(start);
      shader.uniforms.focus.value.copy(focus);
      shader.uniforms.clip.value.set(camera.near, camera.far);
      shader.uniforms.strength.value = strength;
      shader.uniforms.aspect.value = camera.aspect;
      renderer.setRenderTarget(frame);
      if (warmup) renderer.compile(warmup, camera, scene);
      renderer.render(scene, camera);
      renderer.setRenderTarget(null);
      quad.render(renderer);
    },
    release() {
      frame.setSize(1, 1);
    },
    dispose() {
      frame.dispose();
      shader.dispose();
      quad.dispose();
    },
  };
}
