import {
  DepthTexture, DirectionalLight, Light, ShaderMaterial, Vector2, WebGLRenderTarget,
  type Group, type PerspectiveCamera, type Scene, type WebGLRenderer,
} from "three";
import { FullScreenQuad } from "three/examples/jsm/postprocessing/Pass.js";

// Blur only the background. Draw the cockpit, metallic trim and jets into the native
// multisampled buffer so a depth discontinuity cannot smear their silhouettes.
export function showroomPass(touch: boolean) {
  const taps = touch ? 8 : 16;
  const size = new Vector2();
  const target = new WebGLRenderTarget(1, 1, { depthTexture: new DepthTexture(1, 1) });
  const foreground = 1;
  const key = new DirectionalLight("#fff5ed", 1.06);
  const rim = new DirectionalLight("#b2dfff", 1.28);
  key.layers.set(foreground);
  rim.layers.set(foreground);
  const shader = new ShaderMaterial({
    uniforms: {
      frame: { value: target.texture }, depth: { value: target.depthTexture },
      resolution: { value: size }, focus: { value: 7 }, near: { value: 0.09 }, far: { value: 620 },
    },
    depthWrite: false, depthTest: false,
    vertexShader: `
      varying vec2 point;
      void main(){ point=uv; gl_Position=vec4(position.xy,0.,1.); }`,
    fragmentShader: `
      uniform sampler2D frame,depth;
      uniform vec2 resolution;
      uniform float near,far,focus;
      varying vec2 point;
      void main(){
        float z=texture2D(depth,point).r;
        float distance=near*far/(far-z*(far-near));
        float blur=smoothstep(focus+1.6,focus+13.,distance);
        vec3 base=texture2D(frame,point).rgb;
        vec3 color=base;
        if(blur>.005){
          vec2 r=vec2(.004*resolution.y/resolution.x,.004)*blur;
          vec2 dir=vec2(.34,.94);
          for(int i=0;i<${taps - 1};i++){
            dir=mat2(-.7374,.6755,-.6755,-.7374)*dir;
            color+=texture2D(frame,point+r*dir*sqrt((float(i)+.5)/${taps - 1}.)).rgb;
          }
          color/=${taps}.;
          color=mix(color,vec3(dot(color,vec3(.2126,.7152,.0722))),blur*.22);
        }
        color=pow(max(color,vec3(0.)),vec3(1.06))*1.08;
        gl_FragColor=vec4(color,1.);
        #include <colorspace_fragment>
      }`,
  });
  const quad = new FullScreenQuad(shader);
  return {
    prepare(scene: Scene, car: Group) {
      scene.children.forEach(node => { if (node instanceof Light) node.layers.enable(foreground); });
      car.traverse(node => node.layers.set(foreground));
      scene.add(key, rim);
    },
    draw(renderer: WebGLRenderer, scene: Scene, camera: PerspectiveCamera, focus: number) {
      renderer.getDrawingBufferSize(size);
      const scale = Math.min(1, Math.sqrt((touch ? 940000 : 2400000) / (size.x * size.y)));
      target.setSize(Math.round(size.x * scale), Math.round(size.y * scale));
      shader.uniforms.focus.value = focus;
      shader.uniforms.near.value = camera.near;
      shader.uniforms.far.value = camera.far;
      renderer.setRenderTarget(target);
      renderer.render(scene, camera);
      renderer.setRenderTarget(null);
      quad.render(renderer);
      const background = scene.background;
      key.position.set(3, 4, 2).applyQuaternion(camera.quaternion);
      rim.position.set(-3, 2, -4).applyQuaternion(camera.quaternion);
      scene.background = null;
      renderer.autoClear = false;
      camera.layers.set(foreground);
      renderer.render(scene, camera);
      camera.layers.set(0);
      renderer.autoClear = true;
      scene.background = background;
    },
    release() {
      target.setSize(1, 1);
    },
    dispose() {
      target.dispose();
      shader.dispose();
      quad.dispose();
    },
  };
}
