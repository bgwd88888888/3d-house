import { Mesh, PlaneGeometry, ShaderMaterial } from "three";
import type { Scenery } from "./scenery";

export function ocean({ root, animations }: Scenery) {
  const surface = new ShaderMaterial({
    uniforms: { time: { value: 0 } },
    vertexShader: `
      varying vec3 world;
      void main(){
        world = (modelMatrix*vec4(position,1.)).xyz;
        gl_Position = projectionMatrix*viewMatrix*vec4(world,1.);
      }`,
    fragmentShader: `
      varying vec3 world;
      uniform float time;
      void main(){
        vec2 p = world.xz;
        vec3 v = cameraPosition-world;
        float d = length(v);
        float wave = sin(dot(p,vec2(.72,.33))+time)*.5+.5;
        float ripples = sin(1.62*p.y+.22*p.x+sin(p.x*.53+time)+wave+time)*.5+.5;
        float shine = smoothstep(.92,1.,ripples)*smoothstep(.53,.86,wave);
        float depth = .5+.5*sin(.068*p.x+cos(p.y*.051)*2.);
        vec3 water = mix(vec3(.005,.27,.61),vec3(.004,.74,.75),depth*.6+ripples*.12);
        water += shine*.46 * (1.-smoothstep(45.,166.,d));
        water += pow(1.-abs(v.y/d),6.)*vec3(.022,.11,.16);
        gl_FragColor = vec4(mix(water,vec3(.5,.82,1.),smoothstep(140.,455.,d)),1.);
        #include <colorspace_fragment>
      }`,
  });
  const plane = new Mesh(new PlaneGeometry(1800, 1800), surface);
  plane.rotation.x = -Math.PI / 2;
  plane.position.y = -1.6;
  root.add(plane);
  animations.push(time => { surface.uniforms.time.value = time; });
}
