import {
  BufferGeometry, DoubleSide, Float32BufferAttribute, Mesh, ShaderMaterial, TorusGeometry, Vector3, type Material,
} from "three";
import { type Track } from "../../track";
import type { Parts } from "../geometry";
import { align } from "../road";
import { sides, type Scenery } from "../scenery";
import { instances } from "./instances";

function sweep(track: Track, from: number, to: number, radius: number) {
  const segments = Math.ceil((to-from)/3), steps = 24;
  const pos: number[] = [], normals: number[] = [], uv: number[] = [], indices: number[] = [];
  const point = new Vector3();
  for (let i=0;i<=segments;i++) {
    const at = from+(to-from)*i/segments, frame = align(track.at(at));
    for (let j=0;j<=steps;j++) {
      const angle = j/steps*Math.PI, x = Math.cos(angle), y = Math.sin(angle);
      const k = i*(steps+1)+j;
      pos.push(...point.set(x*radius,y*radius,0).applyMatrix4(frame).toArray());
      normals.push(...point.set(-x,-y,0).transformDirection(frame).toArray());
      uv.push((at-from)/13,j/steps);
      if (i && j) indices.push(k-steps-2,k-1,k,k,k-steps-1,k-steps-2);
    }
  }
  const geo = new BufferGeometry();
  geo.setAttribute("position",new Float32BufferAttribute(pos,3));
  geo.setAttribute("normal",new Float32BufferAttribute(normals,3));
  geo.setAttribute("uv",new Float32BufferAttribute(uv,2));
  geo.setIndex(indices);
  return geo;
}

function glass(space: boolean) {
  return new ShaderMaterial({
    transparent:true, depthWrite:false, forceSinglePass:true, side:DoubleSide, uniforms:{ clock:{value:0} },
    vertexShader:`
      varying vec2 st;
      varying float rim, depth;
      void main(){
        st=uv;
        vec4 p=modelViewMatrix*vec4(position,1.);
        rim=1.-abs(dot(normalize(-p.xyz),normalize(normalMatrix*normal)));
        depth=-p.z;
        gl_Position=projectionMatrix*p;
      }`,
    fragmentShader:`
      varying vec2 st;
      varying float rim, depth;
      uniform float clock;
      void main(){
        float h=sin(st.y*3.1415927);
        float ray=sin(st.y*17.+st.x*.69+sin(st.x*2.-clock*.55)*.5);
        float shine=smoothstep(.89,1.,ray)*(.23+.77*h);
        float seam=1.-smoothstep(.006,.022,abs(fract(st.y*12.+.5)-.5));
        float runner=1.-smoothstep(.026,.095,abs(fract(st.x*.31-clock*.35)-.5));
        vec3 hue=${space ? "vec3(.131,.066,.59)" : "vec3(.016,.304,.516)"};
        vec3 tint=mix(hue,vec3(.44,.96,1.),min(1.,shine*.93+seam*.45+runner*.31));
        float alpha=.06+rim*rim*.216+seam*.34+shine*.174+runner*.13;
        gl_FragColor=vec4(tint,alpha*(1.-smoothstep(51.,174.,depth)));
        #include <colorspace_fragment>
      }`,
  });
}

function ring(p: Parts, neon: Material, size: number, space: boolean, portal: boolean) {
  const arch = (r: number,t: number,z: number,paint: string,lit = false) =>
    p.add(new TorusGeometry(r,t,5,36,Math.PI),paint,[0,0,z],undefined,undefined,lit ? neon : p.solid);
  const steel = space ? "#514680" : "#26577d", light = space ? "#b886ff" : "#55fcff";
  arch(size,portal ? 0.862 : 0.315,0,steel);
  arch(size-0.232,portal ? 0.205 : 0.106,portal ? 0.817 : 0.274,light,true);
  if (portal) {
    arch(size+1.106,0.478,0,"#a3ccd8");
    arch(size+1.503,0.148,0,"#ffffff",true);
    arch(size-0.721,0.171,0.31,"#a8f9ff",true);
  }
  for (const s of sides) {
    const x=s*size;
    p.box(steel,[x,0,0],[1.264,5,1.569]);
    p.box("#d4feff",[x,1.349,0.817],[0.691,1.515,0.145],undefined,neon);
    p.box(steel,[(size+12.194)*s/2,-1.133,0],[size-10.513,1.241,1.16]);
    if (!portal) continue;
    for (let j=0;j<7;j++) {
      const a=j*0.211+0.109;
      const point = (r: number): [number,number,number] => [Math.cos(a)*r*s,Math.sin(a)*r,0.712];
      p.box("#122951",point(size+0.23),[1.969,1.614,0.638],[0,0,a*s]);
      p.box(j%3 ? light : "#fff5e6",point(size+0.427).map((v,i)=>i===2 ? 1.046 : v) as [number,number,number],
        [0.954,0.353,0.057],[0,0,a*s],neon);
    }
  }
}

export function corridor(world: Scenery) {
  const { track, root, animations } = world;
  const space = world.id === "orbit";
  const radius = 13.8;
  const shield = glass(space);
  const brace = instances(world,(p,n)=>ring(p,n,radius,space,false),263);
  const portal = instances(world,(p,n)=>ring(p,n,radius,space,true),331);
  for (const [a,b] of track.circuit.tunnels) {
    const start = a*track.length, end=b*track.length;
    const count = Math.ceil((end-start)/17);
    root.add(new Mesh(sweep(track,start,end,radius),shield));
    for (let i=0;i<=count;i++) {
      const at = start+(end-start)*i/count;
      (i === 0 || i === count ? portal : brace)(align(track.at(at)));
    }
  }
  animations.push(t=>{shield.uniforms.clock.value = t;});
}
