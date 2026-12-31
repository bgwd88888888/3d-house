import * as T from "three"

// Serrated lobes, central fold and a short stem. The leaf tumbles in world
// space so turning around also reveals the warmer underside.
export function leafShape() {
  const outline=[
    [0,1],[.119,.611],[.207,.686],[.149,.387],[.322,.541],[.337,.442],
    [.678,.699],[.547,.312],[.641,.332],[.366,.062],[.692,.153],
    [.641,.049],[.982,.118],[.719,-.121],[.814,-.16],[.464,-.228],
    [.629,-.457],[.365,-.415],[.275,-.592],[.104,-.468],[0,-.352]
  ]
  const positions:number[]=[],indices:number[]=[]
  for(const s of [-1,1]) {
    const start=positions.length/3
    positions.push(0,-.238,0)
    for(const [x,y] of outline)positions.push(s*x,y,x*.242+y*y*.117)
    for(let i=1;i<outline.length;i++) {
      if (s>0)indices.push(start,start+i+1,start+i)
      else indices.push(start,start+i,start+i+1)
    }
  }
  const stem=positions.length/3
  positions.push(-.017,-.237,.015,.017,-.237,.015,.085,-.859,.027,.062,-.871,.027)
  indices.push(stem,stem+2,stem+1,stem,stem+3,stem+2)
  const shape=new T.InstancedBufferGeometry()
  shape.setAttribute("position",new T.Float32BufferAttribute(positions,3))
  shape.setIndex(indices)
  return shape
}

export function airborne(autumn:boolean,snow:boolean) {
  return {
    defines:{ MAPLE:autumn, SNOW:snow },
    vertexShader:`
      uniform float seconds;
      attribute vec4 seed;
      varying vec2 st;
      varying vec4 tint;
      mat2 turn(float a) {
        float c=cos(a),s=sin(a);
        return mat2(c,s,-s,c);
      }
      void main() {
        st=position.xy;
        float phase=seed.z*6.283;
        float speed=.63+.64*seed.w;
        float t=seconds*speed+phase;
        float flutter=sin(t*2.14+seed.y);
        float rise=.129*flutter;
        #if defined(SNOW) || defined(MAPLE)
          float height=8.*(1.-fract(seed.z+seconds*speed*.135));
        #else
          float height=8.*fract(seed.z+seconds*speed*.032);
        #endif
        vec3 p=vec3(seed.x+.43*sin(t*.75)+.198*flutter,height+rise*smoothstep(.0,.51,height),seed.y+.46*cos(t*.91));
        float depth=length(cameraPosition-p);
        float lens=max(1.,projectionMatrix[1][1]*.67);
        float fade=smoothstep(.0,.41,height)*(1.-smoothstep(6.9,8.,height))
                  *smoothstep(.67*lens,2.*lens,depth)*(1.-smoothstep(12.,35.,depth));
        vec4 eye=viewMatrix*vec4(p,1.);
        #ifdef MAPLE
          vec3 v=position*(.067+.046*seed.w);
          v.z+=.016*flutter*abs(position.x);
          v.xy=turn(t*1.97)*v.xy;
          v.yz=turn(.71+flutter*1.24)*v.yz;
          v.xz=turn(t*1.51)*v.xz;
          eye+=viewMatrix*vec4(v,0.);
          vec3 base=mix(vec3(.48,.018,.005),vec3(1.,.33,.026),seed.w);
          tint=vec4(base*(.86+.16*flutter),fade*.93);
        #else
          #ifdef SNOW
            float size=.013+.031*seed.w*seed.w;
            size=max(size,.0021*depth);
            eye.xy+=turn(phase+t*.46)*st*size;
            tint=vec4(.91,.97,1.,fade*(.49+.36*seed.w)*(.82+.17*flutter));
          #else
            eye.xy+=st*(.009+.017*seed.w);
            tint=vec4(1.,.78,.5,fade*.33);
          #endif
        #endif
        gl_Position=projectionMatrix*eye;
      }
    `,
    fragmentShader:`
      varying vec2 st;
      varying vec4 tint;
      void main() {
        vec4 color=tint;
        #ifdef MAPLE
          vec2 q=vec2(abs(st.x),st.y+.239);
          float vein=min(q.x,min(abs(q.x*.73-q.y*.68),abs(q.x*.323-q.y*.947)));
          color.rgb*=gl_FrontFacing ? 1. : .74;
          color.rgb+=vec3(.32,.158,.01)*(1.-smoothstep(.002,.035,vein));
        #else
          float d=length(st);
          #ifdef SNOW
            float detail=1.-smoothstep(.087,.34,fwidth(d));
            float lobes=.5+.5*cos(6.*atan(st.y,st.x+.00001));
            float shape=mix(.86,.51+lobes*.44,detail);
            color.a*=1.-smoothstep(.074,shape,d);
          #else
            color.a*=1.-smoothstep(.01,1.,d);
          #endif
        #endif
        gl_FragColor=color;
        #include <colorspace_fragment>
      }
    `
  }
}
