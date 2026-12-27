import { BufferGeometry, Color, DoubleSide, Float32BufferAttribute, Mesh, ShaderMaterial } from "three";
import { RACERS } from "../racers";
import { blinkAt, faceDepth } from "./portrait";

function eyelids(soft: boolean) {
  const open: number[] = [], shut: number[] = [], data: number[] = [], triangles: number[] = [];
  const steps = 32;
  for (const s of [-1,1]) {
    for (let i = 0; i <= steps; i++) {
      const t = i / steps, u = -Math.cos(t * Math.PI), arc = Math.sin(t * Math.PI);
      const x = s * (0.157+0.093*u);
      const line = -0.004 + (soft ? 0.016 : 0.027)*u;
      const top = line + arc*(soft ? 0.069 : 0.047)*(1+0.13*u);
      const bottom = line - arc*(soft ? 0.062 : 0.049);
      const closed = line - arc*0.026;
      const rim = (0.002 + arc*0.018) * (0.64+t*0.84);
      const vertex = (at: number, rest: number, v: number, ink: number, relief: number) => {
        const k = open.length/3;
        open.push(x,at,faceDepth(x,at)-0.006-relief);
        shut.push(x,rest,faceDepth(x,rest)-0.006);
        data.push(s,v,ink);
        if (i && v !== -1) triangles.push(k-11,k-1,k-10,k-10,k-1,k);
      };
      // The lid edges and cornea share the same meridians. The iris stays
      // circular as the opening closes over it.
      vertex(bottom-0.005*arc,closed-rim*0.18,-1,1,0);
      vertex(bottom,closed,0,1,0);
      for (let j=0;j<=6;j++) {
        const v = j/6;
        vertex(bottom+(top-bottom)*v,closed,v,0,arc*Math.sin(v*Math.PI)*0.018);
      }
      vertex(top+rim,closed+rim*0.74,1,1,0);
    }
    for (let i=0; i<(soft ? 2 : 1); i++) {
      const first = open.length/3;
      for (const [dx,dy] of [[0.215,0.04],[0.245,0],[0.276-i*0.012,0.04+i*0.026]]) {
        const x = dx*s, y = dy+(soft ? 0 : 0.011);
        open.push(x,y,faceDepth(x,y)-0.009);
        shut.push(x,y*0.45-0.004,faceDepth(x,y*0.45-0.004)-0.009);
        data.push(s,1,1);
      }
      triangles.push(first,first+1,first+2);
    }
  }
  const shape = new BufferGeometry();
  shape.setAttribute("position",new Float32BufferAttribute(open,3));
  shape.setAttribute("shut",new Float32BufferAttribute(shut,3));
  shape.setAttribute("detail",new Float32BufferAttribute(data,3));
  shape.setIndex(triangles);
  return shape;
}

export function eyes(racer: number) {
  const soft = !racer;
  const uniforms = {
    blink: { value: 0 }, gaze: { value: 0 }, shade: { value: new Color(soft ? "#3b1226" : "#141535") },
    iris: { value: new Color(RACERS[racer].iris) }, radius: { value: soft ? 0.06 : 0.052 },
  };
  const material = new ShaderMaterial({
    uniforms, side: DoubleSide,
    vertexShader: `
      uniform float blink;
      attribute vec3 shut, detail;
      varying vec2 point;
      varying vec2 band;
      void main(){
        vec3 p = mix(position,shut,blink);
        p.z -= blink*(1.-blink)*.036;
        point = vec2(p.x-detail.x*.145,p.y-.003);
        band = detail.yz;
        gl_Position = projectionMatrix*modelViewMatrix*vec4(p,1.);
      }`,
    fragmentShader: `
      varying vec2 point, band;
      uniform float radius,gaze,blink;
      uniform vec3 iris,shade;
      void main(){
        vec2 p = (point-vec2(gaze,0.))/vec2(radius,radius*1.19);
        float r = length(p);
        float a = atan(p.y,p.x);
        float rays = .067*sin(37.*a + r*3.) + .045*sin(53.*a);
        vec3 sclera = mix(vec3(1.,.965,.933),vec3(.48,.38,.5),smoothstep(.61,1.,band.x));
        vec3 dark = vec3(.006,.009,.042);
        vec3 color = mix(dark,iris*1.62,(1.-smoothstep(-.85,.55,p.y)));
        color += iris*rays*smoothstep(.44,.7,r);
        color += vec3(.27,.71,.87)*smoothstep(.45,.91,-p.y)*(1.-smoothstep(.81,.93,r));
        color = mix(color,dark,1.-smoothstep(.4,.498,length(p*vec2(1.08,.87))));
        color = mix(color,shade,smoothstep(.843,.98,r));
        color = mix(color,sclera,smoothstep(.99,1.044,r));
        float gloss = 1.-smoothstep(.173,.213,length(p-vec2(.298,.357)));
        gloss += 1.-smoothstep(.063,.093,length(p+vec2(.47,.302)));
        gloss += 1.-smoothstep(.035,.069,length(p-vec2(-.06,.482)));
        color = mix(color,vec3(1.),gloss);
        color = mix(color,shade,max(smoothstep(.04,.28,band.y),smoothstep(.89,.99,blink)));
        gl_FragColor=vec4(color,1.);
        #include <colorspace_fragment>
      }`,
  });
  return {
    mesh: new Mesh(eyelids(soft),material),
    animate(time: number,turn: number) {
      uniforms.blink.value = blinkAt(time,racer);
      uniforms.gaze.value = turn*0.018 + Math.sin(time*1.51)*0.0028;
    },
  };
}
