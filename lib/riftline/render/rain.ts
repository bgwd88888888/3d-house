// A streak, a surface ripple and a short crown of droplets share one instance.
// The three quads are distinguished by their local z, all touching at age zero.
export const rain={
  vertexShader:`
    uniform float seconds;
    attribute vec4 seed;
    varying vec2 st;
    varying vec4 tint;
    varying float kind;
    varying float progress;
    void main() {
      st=position.xy;
      kind=position.z;
      vec3 ground=vec3(seed.x,.014,seed.y);
      float rate=1.18+seed.w*.63;
      float sequence=seed.z+seconds*rate;
      float cycle=fract(sequence);
      // The current splash belongs to the preceding streak.
      float eventId=floor(sequence)+(kind<.5 ? 1. : 0.);
      ground.xz+=.11*sin(vec2(1.91,3.58)*eventId+seed.yx);
      float lens=max(1.,projectionMatrix[1][1]*.67);
      float t=cycle/rate;
      float flicker=.5+.5*sin(seed.x*.93-seed.y*.48);
      tint=vec4(mix(vec3(.33,.66,1.),vec3(.93,.6,.86),flicker),1.);
      vec3 p=ground;
      if (kind<.5) {
        float y=(1.-cycle)*9.;
        vec3 axis=vec3(-.043-.013*sin(seconds*1.15+seed.y),1.,.019);
        vec3 delta=cameraPosition-p;
        vec3 side=normalize(cross(axis,delta));
        float distanceToEye=length(delta-y*axis);
        float width=.005+.002*seed.w+.00091*min(distanceToEye,18.);
        float height=y+(.5+.5*st.y)*(.22+seed.w*.26);
        p+=axis*height+side*width*st.x;
        progress=0.;
        tint.a=(.23+seed.w*.23)*smoothstep(lens,3.*lens,distanceToEye)
            *(1.-smoothstep(6.,24.,distanceToEye))*(1.-smoothstep(8.,9.,y));
      } else {
        float distanceToEye=length(cameraPosition-ground);
        progress=t/(kind>1.5 ? .187 : .32);
        if (progress>=1. || distanceToEye>14.) {
          gl_Position=vec4(2.,2.,2.,1.);
          return;
        }
        float width=.12+seed.w*.075;
        if (kind>1.5) {
          vec3 right=vec3(viewMatrix[0][0],viewMatrix[1][0],viewMatrix[2][0]);
          p+=right*width*.59*st.x;
          p.y+=(st.y+1.)*width*.34;
        } else p.xz+=vec2(st.x,-st.y)*width;
        tint.a=.54*(1.-smoothstep(3.,14.,distanceToEye))*(1.-progress);
      }
      gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
    }
  `,
  fragmentShader:`
    varying vec2 st;
    varying vec4 tint;
    varying float kind;
    varying float progress;
    float bead(float s,float spread,float height) {
      vec2 local=vec2(st.x,st.y*.5+.5);
      vec2 center=vec2(s*spread*progress,height*progress*(1.-progress));
      return 1.-smoothstep(.043,.145,length(local-center));
    }
    void main() {
      float alpha=tint.a;
      if (kind<.5) {
        alpha*=(1.-smoothstep(.03,1.,abs(st.x)))*(1.-smoothstep(-.9,1.,st.y));
      } else if(kind<1.5) {
        float d=length(st);
        float aa=clamp(fwidth(d),.041,.24);
        float radius=.09+.83*sqrt(progress);
        alpha*=.47*(1.-smoothstep(.026,.037+aa,abs(d-radius)))*(.041/aa);
      } else {
        alpha*=min(1.,bead(-1.,.87,2.57)+bead(1.,.68,3.31)+bead(-1.,.11,1.45));
      }
      gl_FragColor=vec4(tint.rgb,alpha);
      #include <colorspace_fragment>
    }
  `
}
