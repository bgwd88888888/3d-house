import { CylinderGeometry, IcosahedronGeometry, OctahedronGeometry, Quaternion, Vector3 } from "three";
import type { Parts, XYZ } from "../geometry";
import type { Scenery } from "../scenery";
import { surfaceMap } from "../surfaceMap";
import { animatedFinish, gradient } from "./detail";
import { instances } from "./instances";
import { ribbon, type Rail } from "./ribbon";

// A shelf catches the moving caustics but adjacent clusters share the same
// world projection. Keep the drift in the vertex stage and reuse the rock map.
export function reefStone(world: Scenery) {
  const material=animatedFinish(world,"caustics",`
    vec3 reef=(instanceMatrix*vec4(position,1.)).xyz;
    vPool=reef.xz*.61+reef.y*vec2(.267,.317)+vec2(.29,-.19)*clock;
    vPool+=.42*sin(reef.zx*.73+clock*.86);
  `);
  material.map=surfaceMap("basalt");
  const motion=material.onBeforeCompile;
  material.onBeforeCompile=(shader,renderer)=>{
    motion(shader,renderer);
    const pool="varying vec2 vPool;\n";
    shader.vertexShader=pool+shader.vertexShader;
    shader.fragmentShader=pool+shader.fragmentShader.replace("#include <color_fragment>",`
      #include <color_fragment>
      float focus=sin(vPool.x+vPool.y*.48)+sin(vPool.y-vPool.x*.17)+sin(vPool.x*.71-vPool.y);
      float ray=1.-smoothstep(.014,.23,abs(focus));
      diffuseColor.rgb+=vec3(.043,.49,.61)*ray*ray;
    `);
  };
  return material;
}

function fan(p: Parts, tone: string, variation: number) {
  const base=new IcosahedronGeometry();
  const tip=new OctahedronGeometry();
  const stalk=new CylinderGeometry(.63,1,1,5,1,true);
  const tint=gradient(stalk,tone,"#ffdbce",i=>(stalk.attributes.position.getY(i)+.5)*.26);
  const up=new Vector3(0,1,0), direction=new Vector3(), orient=new Quaternion();
  function sprig(a: XYZ,b: XYZ,r: number) {
    direction.set(b[0]-a[0],b[1]-a[1],b[2]-a[2]);
    const size: XYZ=[r,direction.length(),r];
    orient.setFromUnitVectors(up,direction.normalize());
    p.add(stalk,tint,[(a[0]+b[0])/2,(a[1]+b[1])/2,(a[2]+b[2])/2],size,orient);
  }
  for(let k=0;k<3;k++) {
    const a=k*2.094+variation*.31;
    const pt=(x: number,y: number,depth: number): XYZ=>[
      Math.cos(a)*x-Math.sin(a)*depth,y,Math.sin(a)*x+Math.cos(a)*depth,
    ];
    const h=(k?6.27:8.99)+Math.sin(k*1.62+variation);
    const root=pt(0,0,1.66);
    p.add(base,k?"#215779":"#5763a0",root,[2.268,1.546,2.184]);
    let previous=root;
    for(let j=1;j<=5;j++) {
      const x=Math.sin(j*1.48+k)*.44;
      const y=h*j*.2;
      const joint=pt(x,y,1.71+.21*Math.sin(j*1.44));
      sprig(previous,joint,.575-j*.081);
      const s=j%2 ? 1 : -1;
      const reach=s*(1.57+Math.sin(j*.78)*1.194);
      const fork=pt(reach,y+.25,1.74);
      const end=pt(reach*1.22,y+1.46,1.56);
      sprig(previous,fork,.262);
      sprig(fork,end,.167);
      for(let l=0;l<3;l++) {
        const coral=pt(reach*1.22+(l-1)*.534,y+2.281-.347*Math.abs(l-1),1.56+.38*Math.sin(l+j));
        sprig(end,coral,.118);
        p.add(tip,l?"#fff0c4":"#ff91db",coral,[.174,.226,.174]);
      }
      previous=joint;
    }
  }
  const cup=new CylinderGeometry(1,.66,1,9,1,true);
  const mouth=new CylinderGeometry(.942,.7,.103,9);
  const rim=new CylinderGeometry(1.052,1,.117,9,1,true);
  for (let j=0;j<6;j++) {
    const x=2.96*Math.sin(j*2.41), z=3.04*Math.cos(j*2.41);
    const r=.37+.269*Math.cos(j*2.11), h=1.95+Math.sin(j+variation);
    p.add(cup,"#f2855a",[x,h*.5,z],[r,h,r]);
    p.add(mouth,"#702459",[x,h-.099,z],[r,1,r]);
    p.add(rim,"#ffdc8a",[x,h-.036,z],[r,1,r]);
  }
}

export function colonies(world: Scenery) {
  const glow=animatedFinish(world,"coral",`
    float tip=smoothstep(.68,.87,color.r)*smoothstep(.41,.87,color.g);
    vColor.rgb+=vec3(.25,.29,.39)*tip*(.73+.27*sin(clock*1.58+phase+position.y));
  `);
  return ["#ff4758","#ff9942","#b745ea"].map((tone,i)=>instances(world,p=>fan(p,tone,i),168,undefined,false,glow));
}

export function kelp(world: Scenery) {
  const current=animatedFinish(world,"kelp",`
    float bend=smoothstep(-.3,13.,position.y);
    float tide=clock*1.21+phase+position.y*.32+position.z*.347;
    transformed.xz+=vec2(1.09*sin(tide),.61*cos(tide*.86))*bend;
    vColor.rgb*=.83+.29*(1.-abs(uv.x*2.-1.));
  `);
  const mobile=matchMedia("(pointer: coarse)").matches;
  return instances(world,p=>{
    for (let j=0;j<13;j++) {
      const x=Math.cos(j)*1.83,z=Math.sin(j)*2.09,h=.639+.354*Math.sin(j*2.73);
      const stem=Array.from({length:9},(_,i): Rail=>[
        x+Math.sin(i*1.147+j*2.32)*.762+i*x*.144,i*2.36*h-.78,z+Math.cos(i)*.752,
        i===8 ? .014 : .184+.486*Math.sin(i*.413),j*1.617+Math.sin(i*.83)*1.336,
      ]);
      const blade=ribbon(stem,mobile?1:2);
      p.add(blade,gradient(blade,"#064e69",["#68f4c2","#8dda77","#2db6db"][j%3],i=>blade.attributes.uv.getY(i)));
    }
  },149,undefined,false,current);
}
