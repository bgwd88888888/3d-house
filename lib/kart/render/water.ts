import { Mesh, PlaneGeometry, ShaderMaterial } from "three";
import type { Scenery } from "./scenery";

export function ocean({ root, animations, id }: Scenery) {
  const inland = id === "bayan" || id === "ruins";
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
      #define INLAND ${+inland}
      void main(){
        vec2 p = world.xz;
        vec3 v = cameraPosition-world;
        float d = length(v);
        float wave = sin(dot(p,vec2(.72,.33))+time)*.5+.5;
        float ripples = sin(1.62*p.y+.22*p.x+sin(p.x*.53+time)+wave+time)*.5+.5;
        float shine = smoothstep(.92,1.,ripples)*smoothstep(.53,.86,wave);
        float depth = .5+.5*sin(.068*p.x+cos(p.y*.051)*2.);
        vec3 water = mix(vec3(.005,.27,.61),vec3(.004,.74,.75),depth*.6+ripples*.12);
        #if INLAND
          water = mix(vec3(.018,.16,.236),vec3(.101,.569,.448),depth*.7+ripples*.17);
          water += smoothstep(.49,1.,wave) * vec3(.051,.064,.068);
        #endif
        water += shine*.46 * (1.-smoothstep(45.,166.,d));
        water += pow(1.-abs(v.y/d),6.)*vec3(.022,.11,.16);
        gl_FragColor = vec4(mix(water,vec3(.5,.82,1.),smoothstep(140.,455.,d)),1.);
        #include <colorspace_fragment>
      }`,
  });
  const width = inland ? 4100 : 1800;
  const plane = new Mesh(new PlaneGeometry(width, width), surface);
  plane.rotation.x = -Math.PI / 2;
  plane.position.y = inland ? 5 : -1.6;
  root.add(plane);
  animations.push(time => { surface.uniforms.time.value = time; });
}
