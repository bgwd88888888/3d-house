import { DepthTexture, ShaderMaterial, Vector2, WebGLRenderTarget, type PerspectiveCamera, type Scene, type WebGLRenderer } from "three";
import { FullScreenQuad } from "three/examples/jsm/postprocessing/Pass.js";

// Only the parked camera uses depth of field. Race rendering goes straight to the screen.
export function showroomPass() {
  const size = new Vector2();
  const target = new WebGLRenderTarget(1, 1, { samples: 2, depthTexture: new DepthTexture(1, 1) });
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
        float blur=smoothstep(focus+2.1,focus+11.,distance);
        vec3 base=texture2D(frame,point).rgb;
        vec3 color=base;
        if(blur>.005){
          vec2 r=vec2(.006*resolution.y/resolution.x,.006)*blur;
          vec2 dir=vec2(.34,.94);
          for(int i=0;i<15;i++){
            dir=mat2(-.7374,.6755,-.6755,-.7374)*dir;
            color+=texture2D(frame,point+r*dir*sqrt((float(i)+.5)/15.)).rgb;
          }
          color/=16.;
          color=mix(color,vec3(dot(color,vec3(.2126,.7152,.0722))),blur*.22);
        }
        color=pow(max(color,vec3(0.)),vec3(1.06))*1.08;
        gl_FragColor=vec4(color,1.);
        #include <colorspace_fragment>
      }`,
  });
  const quad = new FullScreenQuad(shader);
  return {
    draw(renderer: WebGLRenderer, scene: Scene, camera: PerspectiveCamera, focus: number) {
      renderer.getDrawingBufferSize(size);
      target.setSize(size.x, size.y);
      shader.uniforms.focus.value = focus;
      shader.uniforms.near.value = camera.near;
      shader.uniforms.far.value = camera.far;
      renderer.setRenderTarget(target);
      renderer.render(scene, camera);
      renderer.setRenderTarget(null);
      quad.render(renderer);
    },
    dispose() {
      target.dispose();
      shader.dispose();
      quad.dispose();
    },
  };
}
