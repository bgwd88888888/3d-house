import { BufferGeometry, DoubleSide, Float32BufferAttribute, Mesh, ShaderMaterial } from "three";
import type { Scenery } from "./scenery";

// A tiled weather volume stays fixed in the valley as the chase camera moves.
// Fade the outer layer so reappearing particles never pop at the tile edge.
export function weather({ id, root, animations, random }: Scenery) {
  if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  const leaf = id === "maple", snow = id === "frost";
  const position: number[] = [], seed: number[] = [];
  const corners = [[-1, -1], [1, -1], [1, 1], [-1, -1], [1, 1], [-1, 1]];
  for (let i = 0; i < (leaf ? 232 : snow ? 840 : 156); i++) {
    const x = random(), y = random(), z = random();
    for (const [u, v] of corners) {
      position.push(u, v, 0);
      seed.push(x, y, z);
    }
  }
  const geometry = new BufferGeometry();
  geometry.setAttribute("position", new Float32BufferAttribute(position, 3));
  geometry.setAttribute("seed", new Float32BufferAttribute(seed, 3));
  const clock = { value: 0 };
  const mat = new ShaderMaterial({
    uniforms: { clock }, transparent: true, side: DoubleSide, depthWrite: false, forceSinglePass: true,
    defines: { LEAF: +leaf, SNOW: +snow },
    vertexShader: `
      attribute vec3 seed;
      uniform float clock;
      varying vec2 st;
      varying float alpha, tone;
      void main(){
        float t=clock+seed.x*41., a=t*(1.2+seed.y);
        vec3 tile=vec3(69.,28.,69.);
        vec3 wind=vec3(1.8*sin(a)+1.3*t,(SNOW==1?-2.8:LEAF==1?-1.9:.51)*t,cos(t)*1.44);
        vec3 p=mod(seed*tile+wind-cameraPosition,tile)-tile*.5;
        vec4 v=viewMatrix*vec4(cameraPosition+p,1.);
        float size=LEAF==1?.196:SNOW==1?.045:.088;
        mat2 spin=mat2(cos(a),-sin(a),sin(a),cos(a));
        v.xy+=spin*(position.xy*vec2(LEAF==1?cos(t*2.1):1.,1.))*size;
        alpha=smoothstep(3.,9.,-v.z)*(1.-smoothstep(21.,33.,length(p)))*(1.-smoothstep(11.,14.,abs(p.y)));
        tone=seed.z;
        st=position.xy;
        gl_Position=projectionMatrix*v;
      }`,
    fragmentShader: `
      varying vec2 st;
      varying float alpha, tone;
      void main(){
        if (LEAF==1) {
          float a=atan(st.x,st.y);
          if(length(st)>.69+.23*cos(5.*a))discard;
          gl_FragColor=vec4(1.,.087+.48*tone,.013,.94*alpha);
        } else {
          float d=length(st);
          vec3 hue=SNOW==1?vec3(.9,.97,1.):vec3(1.,.63,.135);
          gl_FragColor=vec4(hue,(1.-smoothstep(.26,1.,d))*.83*alpha);
        }
        #include <colorspace_fragment>
      }`,
  });
  const mesh = new Mesh(geometry, mat);
  mesh.frustumCulled = false;
  root.add(mesh);
  animations.push(t => { clock.value = t; });
}
