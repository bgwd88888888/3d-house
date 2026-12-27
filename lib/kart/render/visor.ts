import { Color, ShaderMaterial } from "three";

// A convex, coated visor. Its reflected light strips move with the view direction.
export function visor(tint: string, opaque: boolean) {
  return new ShaderMaterial({
    transparent: !opaque,
    depthWrite: opaque,
    uniforms: { tint: { value: new Color(tint) }, smoked: { value: opaque ? 1 : 0 } },
    vertexShader: `
      varying vec3 n, eye;
      varying vec2 st;
      void main() {
        vec4 p = modelViewMatrix * vec4(position,1.);
        n = normalMatrix * normal;
        eye = -p.xyz;
        st = uv;
        gl_Position = projectionMatrix * p;
      }`,
    fragmentShader: `
      uniform vec3 tint;
      uniform float smoked;
      varying vec3 n, eye;
      varying vec2 st;
      void main() {
        vec3 normal = normalize(n);
        vec3 ray = normalize(eye);
        vec3 r = reflect(-ray,normal);
        float fresnel = pow(1.-clamp(dot(normal,ray),0.,1.),2.);
        float edge = pow(abs(st.x * 2. - 1.),3.);
        float horizon = smoothstep(.07,.22,r.y+.19*r.x);
        vec3 glass = mix(vec3(.014,.019,.046),vec3(.061,.147,.238),horizon);
        glass += tint * (.14*edge + .19*fresnel + .12*st.y*st.y);
        float softbox = abs(r.x + r.y*.32 + .71);
        float reflection = (1.-smoothstep(.035,.057,softbox))*smoothstep(.18,.61,r.y);
        float rail = (1.-smoothstep(.003,.023,abs(r.y+.27-.17*r.x)))*pow(abs(r.x),3.);
        glass += vec3(.75,.9,1.)*(reflection*.87 + rail*.71);
        float rim = smoothstep(.88,.99,abs(st.y*2.-1.));
        glass += tint*(pow(st.y,9.)*.29 + rim*.17 + rail*.48);
        if (smoked > .5) {
          vec2 q = vec2(abs(st.x-.5)*2.,st.y-.5);
          float line = q.y-.195*q.x+.03;
          float cell = fract(q.x*14.);
          float ticks = step(.54,q.x)*step(.21,cell)*(1.-smoothstep(.012,.026,abs(line+.101)));
          float sweep = 1.-smoothstep(.0,.22,abs(line));
          float lens = 1.-smoothstep(.023,.036,abs(line)*(.62+pow(abs(q.x-.46),2.)*6.));
          float contour = smoothstep(.69,.71,q.x)*(1.-smoothstep(.003,.009,abs(line-.09)));
          glass *= .36 + .64*pow(q.x,3.);
          glass += tint*(sweep*.31+ticks*.71+contour*.8+lens*1.35);
          glass += vec3(.88,.95,1.)*(1.-smoothstep(.004,.012,abs(line)))*smoothstep(.14,.4,q.x);
        }
        float alpha = .036 + edge*.58 + fresnel*.4 + .37*pow(st.y,5.) + .36*reflection + .28*rail + .21*rim;
        gl_FragColor = vec4(glass,mix(min(.88,alpha),1.,smoked));
        #include <colorspace_fragment>
      }`,
  });
}
