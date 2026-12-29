import { BufferGeometry, DoubleSide, Float32BufferAttribute, Mesh, ShaderMaterial } from "three";
import type { Scenery } from "./scenery";

// A tiled weather volume stays fixed in the valley as the chase camera moves.
// Fade the outer layer so reappearing particles never pop at the tile edge.
export function weather({ id, root, animations, random }: Scenery) {
  if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  const petal = id === "celestial", ash = id === "caldera", dust = id === "orbit";
  const leaf = id === "maple" || petal, snow = id === "frost", bubbles = id === "abyss";
  const rain = id === "metro", sand = id === "mesa";
  const amount = { maple:232, frost:840, celestial:232, abyss:413, caldera:408, metro:869, mesa:327 };
  const count = amount[id as keyof typeof amount] ?? 156;
  const position: number[] = [], seed: number[] = [];
  const corners = [[-1, -1], [1, -1], [1, 1], [-1, -1], [1, 1], [-1, 1]];
  for (let i = 0; i < count; i++) {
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
    defines: { LEAF: +leaf, SNOW: +snow, BUBBLES: +bubbles, PETAL: +petal, ASH: +ash, DUST: +dust, RAIN: +rain, SAND: +sand },
    vertexShader: `
      attribute vec3 seed;
      uniform float clock;
      varying vec2 st;
      varying float alpha, tone;
      void main(){
        float t=clock+seed.x*41., a=t*(1.2+seed.y);
        vec3 tile=vec3(69.,28.,69.);
        vec3 wind=vec3(1.8*sin(a)+1.3*t,(SNOW==1?-2.8:LEAF==1?-1.9:BUBBLES==1?1.51:ASH==1?2.8:.51)*t,cos(t)*1.44);
        if(RAIN==1)wind=vec3(1.992*t,-18.*t,0.);
        if(SAND==1)wind=vec3(8.66*t,-1.89*sin(t),-2.44*t);
        vec3 p=mod(seed*tile+wind*(DUST==1?.16:1.)-cameraPosition,tile)-tile*.5;
        vec4 v=viewMatrix*vec4(cameraPosition+p,1.);
        float size=ASH==1?.081:PETAL==1?.114:LEAF==1?.196:SNOW==1?.045:BUBBLES==1?.037+seed.x*.113:.088;
        mat2 spin=mat2(cos(a),-sin(a),sin(a),cos(a));
        if(RAIN==1) v.xy+=vec2(position.x*.015+position.y*.062,position.y*.279);
        else v.xy+=spin*(position.xy*vec2(LEAF==1?cos(t*2.1):1.,ASH==1?2.35:1.))*size;
        if(SAND==1) v.x+=position.x*.181;
        alpha=smoothstep(3.,9.,-v.z)*(1.-smoothstep(21.,33.,length(p)))*(1.-smoothstep(11.,14.,abs(p.y)));
        tone=seed.z;
        st=position.xy;
        gl_Position=projectionMatrix*v;
      }`,
    fragmentShader: `
      varying vec2 st;
      varying float alpha, tone;
      void main(){
        if (RAIN==1) {
          gl_FragColor=vec4(.58,.74,1.,.31*alpha*(1.-abs(st.y))*(1.-abs(st.x)));
        } else if(SAND==1) {
          gl_FragColor=vec4(1.,.573,.17,.36*alpha*(1.-smoothstep(.09,1.,length(st))));
        } else if (PETAL==1) {
          if (length(st*vec2(1.61,1.11))>.9) discard;
          gl_FragColor=vec4(1.,.31+.46*tone,.52+.25*tone,.91*alpha);
        } else if (LEAF==1) {
          float a=atan(st.x,st.y);
          if(length(st)>.69+.23*cos(5.*a))discard;
          gl_FragColor=vec4(1.,.087+.48*tone,.013,.94*alpha);
        } else if(BUBBLES==1) {
          float d=length(st);
          float gloss=1.-smoothstep(.04,.32,distance(st,vec2(-.38,.38)));
          float ring=smoothstep(.51,.82,d)*(1.-smoothstep(.851,1.,d));
          gl_FragColor=vec4(.44,.92,1.,alpha*(.57*ring+.88*gloss));
        } else {
          float d=length(st);
          vec3 hue=DUST==1?vec3(.52,.75,1.):ASH==1?vec3(1.,.11+.46*tone,.012):SNOW==1?vec3(.9,.97,1.):vec3(1.,.63,.135);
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
