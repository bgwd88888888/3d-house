import {
  AdditiveBlending, BufferGeometry, Color, DoubleSide, Float32BufferAttribute, Group,
  Mesh, PlaneGeometry, ShaderMaterial,
} from "three";
import { jetPower } from "../boostMotion";
import type { Driver } from "../../grid";
import type { Edition } from "../../series";
import { aura } from "./aura";
import { impellers } from "./turbines";

// Build one view-facing ribbon per pipe. The flare and the turbulent core share the same origin.
function flameGeometry(spec: Edition) {
  const position: number[] = [], uv: number[] = [], jets: number[] = [], index: number[] = [];
  for (const [i, [x, y, z, radius, length]] of spec.ports.entries()) {
    for (let j=0; j<=18; j++) {
      const k = position.length / 3;
      for (const s of [-1, 1]) {
        position.push(x, y, z + 0.012);
        uv.push(s, j/18);
        jets.push(radius, length, (i + 1) * 11.7);
      }
      if (j) index.push(k-2,k-1,k,k-1,k+1,k);
    }
  }
  const geometry = new BufferGeometry();
  geometry.setAttribute("position", new Float32BufferAttribute(position,3));
  geometry.setAttribute("uv", new Float32BufferAttribute(uv,2));
  geometry.setAttribute("jet", new Float32BufferAttribute(jets,3));
  geometry.setIndex(index);
  return geometry;
}

const patterns = { falcon: 0, zero: 1, thunder: 3, phoenix: 0, glacier: 1, eclipse: 2, regent: 3 };

export function flameBank(spec: Edition, detailed: boolean) {
  const mesh = new Group();
  const rotors = detailed && impellers(spec);
  if (rotors) mesh.add(rotors.mesh);
  const uniforms = {
    plume: { value: new Color(spec.plume) }, core: { value: new Color(spec.core) },
    time: { value: 0 }, power: { value: 0 }, extra: { value: 0 }, style: { value: patterns[spec.id] },
  };
  const flame = new Mesh(flameGeometry(spec), new ShaderMaterial({
    uniforms, side: DoubleSide, transparent: true, depthWrite: false, forceSinglePass: true,
    vertexShader: `
      attribute vec3 jet;
      uniform float time, power, extra, style;
      varying vec3 coord;
      void main(){
        float v = uv.y;
        float pulse = .94 + .043*sin(time*31. + jet.z) + .036*sin(time*19. - jet.z);
        float distance = (power*3.39 + extra*.68)*v*jet.y*pulse;
        vec3 p = position;
        float spread = style>2.5 && position.y>.7 ? .37 : .154;
        p.x += distance*(position.x*spread+.014*v*sin(v*14.-time*15.+jet.z));
        p.y += distance*(.33*(position.y-.47)+.016*sin(v*19.-time*25.+jet.z)*v);
        p.z += distance;
        vec3 axis = normalize(vec3(spread*position.x,.33*(position.y-.47),1.));
        vec3 eye = (vec4(-modelViewMatrix[3].xyz,0.)*modelViewMatrix).xyz;
        vec3 across = normalize(cross(axis,eye-p)+vec3(.0001,0.,0.));
        p += across*uv.x*jet.x*2.27;
        coord = vec3(uv.x*2.27,v,jet.z);
        gl_Position = projectionMatrix * modelViewMatrix * vec4(p,1.);
      }`,
    fragmentShader: `
      uniform float time,power,extra,style;
      uniform vec3 core,plume;
      varying vec3 coord;
      float hash(vec2 p) {
        vec3 q = fract(p.xyx * vec3(.1031,.0937,.0973));
        q += dot(q,q.yzx+33.33);
        return fract((q.x+q.z)*q.y);
      }
      float noise(vec2 p){
        vec2 i=floor(p), u=fract(p);
        u=u*u*(3.-2.*u);
        return mix(mix(hash(i),hash(i+vec2(1.,0.)),u.x),mix(hash(i+vec2(0.,1.)),hash(i+1.),u.x),u.y);
      }
      void main() {
        float v=coord.y, t=time*7.3+coord.z;
        float x=coord.x;
        float wave=sin(v*25.-t*2.4);
        vec2 flow=vec2(x*3.+coord.z+wave*.25, v*6.-t);
        float rough=noise(flow)*.64 + noise(flow*2.58)*.36;
        float taper=1.-v;
        float len=v + (rough-.49)*v*.64;
        float broad=.73 + .17*sin(v*3.14159);
        float pulse=abs(fract(v*4.5-t*.116)-.5);
        float flare=sin(v*17.-t*1.23);
        if(style<.5) {
          x += .25*v*wave;
          broad += (rough-.5)*.77;
        } else if(style<1.5) {
          broad += .24*(.42-pulse);
          len += abs(x)*.15;
        } else if(style<2.5) {
          x += .33*flare*sin(v*3.14159);
          broad += .094*wave;
        } else {
          broad += .17*sign(wave)*v;
          x += .12*wave*v;
        }
        float width=max(.058, broad*pow(max(0.,1.-len),.68));
        float d=abs(x)/width;
        float flame=(1.-smoothstep(.28,1.22,d))*smoothstep(.0,.068,taper);
        float halo=exp(-1.12*x*x)*(1.-smoothstep(.01,.93,len));
        float heart=(1.-smoothstep(.05,.54,d))*(1.-smoothstep(.18,.88,len));
        float edge=1.-smoothstep(.006,.119,abs(abs(x)-width*(1.1+wave*.15)));
        float shock=max(0.,1.-d*1.77-pulse*2.66);
        float sparks=smoothstep(.72,.93,noise(vec2(x*8.-wave,v*16.-t*4.))) * sin(v*3.14159);
        float fringe=exp(-47.*pow(abs(abs(x)-width*1.32-.47*rough),2.))*taper;
        float beam=pow(max(0.,1.-d),3.)*.37;
        vec3 color=mix(plume,core,clamp(flame*.98+beam,0.,1.));
        color += vec3(1.,.96,.9)*(heart*(.73+extra*.34)+shock+beam*.46);
        color += core*edge*(.76+extra)*taper;
        color += core*sparks + plume*fringe;
        color += vec3(.57,.21,.42)*extra*(shock+edge+halo*.26);
        float alpha=clamp(halo*.69+flame+edge*.57*taper+.56*fringe+.83*sparks,0.,1.)*(1.-smoothstep(.88,1.,v));
        alpha *= 1.-smoothstep(1.72,2.27,abs(x));
        gl_FragColor=vec4(color,alpha*min(1.,power*4.6)*smoothstep(0.,.058,v));
        #include <colorspace_fragment>
      }`,
  }));
  flame.frustumCulled = false;
  flame.renderOrder = 4;
  mesh.add(flame);
  const ignition = detailed && aura(spec.ports.map(([x,y,z,r]) => [x,y,z+0.063,r*2.43]), spec.core);
  let spill: Mesh | undefined;
  if (ignition) {
    mesh.add(ignition.mesh);
    spill = new Mesh(new PlaneGeometry(4.25,7.8), new ShaderMaterial({
      uniforms, transparent: true, blending: AdditiveBlending, depthWrite: false,
      vertexShader: `
        varying vec2 st;
        void main(){
          st = uv;
          gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.);
        }`,
      fragmentShader: `
        varying vec2 st;
        uniform vec3 plume,core;
        uniform float power,time;
        void main() {
          vec2 p=vec2((st.x-.5)*4.25, (.5-st.y)*7.8+1.74);
          float pool=exp(-1.14*p.x*p.x-.415*p.y*p.y);
          vec2 uv=vec2(abs(p.x)-.56,(p.y-1.84)/(1.+1.23*power));
          float hot=exp(-1.9*uv.x*uv.x-2.4*uv.y*uv.y);
          float light=hot*power*(.78+.086*sin(time*39.))+.46*pool;
          gl_FragColor=vec4(mix(plume,core,hot*.64),light);
          #include <colorspace_fragment>
        }`,
    }));
    spill.rotation.x = -Math.PI/2;
    spill.position.set(0,0.073,1.74);
    spill.renderOrder = 1;
  }
  function animate(time: number, car?: Driver, preview = 0) {
    const power = (car && jetPower(car)) || preview ||
      (car && car.speed > 18 && detailed ? 0.097 : 0);
    uniforms.time.value = time;
    uniforms.power.value = power;
    uniforms.extra.value = car?.doubleTime ? 1 : 0;
    if (rotors) rotors.spin(time, power);
    if (ignition) ignition.gain.value = 0.176 + (0.9 + 0.103*Math.sin(39*time))*power;
    flame.visible = power > 0.012;
    mesh.visible = detailed || flame.visible;
    if (spill) spill.visible = !car?.height;
  }
  return { mesh, spill, animate };
}
