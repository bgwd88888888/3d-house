import * as T from "three"
import type { Kit } from "./kit"

// A single pair of flowing ribbons runs along each side of the mane. In the
// sights the glow dies away before it can cross the player's line of fire.
export function cinders(k:Kit) {
  const clock={value:0}, power={value:0}, visibility={value:1}
  const flame=new T.ShaderMaterial({
    uniforms:{clock,power,visibility},transparent:true,depthWrite:false,
    blending:T.AdditiveBlending,side:T.DoubleSide,forceSinglePass:true,
    vertexShader:`
      uniform float clock,power;
      varying vec2 along;
      varying float phase;
      void main() {
        along=uv;
        float u=uv.x;
        phase=clock*6.0+sign(position.x)*1.9+position.z*12.0;
        vec3 p=position;
        p.x+=sign(p.x)*u*(.014*power+.006*sin(phase+8.0*u));
        p.y+=u*(.028*power+.012*sin(17.0*u-phase)+.008*cos(phase*1.73-28.0*u));
        gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
      }
    `,
    fragmentShader:`
      uniform float power,visibility;
      varying vec2 along;
      varying float phase;
      void main() {
        float u=along.x;
        float wave=sin(21.*u-phase*1.47)*.12+sin(43.*u-phase*2.21)*.065;
        float v=abs(along.y-.43-wave*u)/max(.06,1.-u);
        float fold=.76+.24*sin(27.*u-1.6*phase+v*9.);
        float core=1.-smoothstep(.015,.17,v);
        float glow=1.-smoothstep(.04,.46,v);
        float start=smoothstep(0.,.15,u)*(1.-smoothstep(.5,1.,u));
        float alpha=visibility*start*fold*(glow*.57+core*.43)*(.68+.56*power);
        gl_FragColor=vec4(1.,.20+core*.5,.025+power*core*.18,alpha);
      }`
  })
  for(const s of [-1,1]) for(const upper of [true,false]) {
    const g=new T.PlaneGeometry(1,1,36,1)
    const pos=g.getAttribute("position"),uv=g.getAttribute("uv")
    for(let j=0;j<pos.count;j++) {
      const t=uv.getX(j)
      const x=upper?.068+.058*t:.082+.063*t
      const y=upper?.063+t*.102:-.02+t*.061
      pos.setXYZ(j,s*x,y+(uv.getY(j)-.43)*.07,-.51+t*(upper?.238:.203))
    }
    k.add(g,[0,0,0],0xffffff,flame)
  }
  return (time:number,energy:number,ads:number)=>{
    clock.value=time
    power.value=energy
    visibility.value=1-ads
  }
}
