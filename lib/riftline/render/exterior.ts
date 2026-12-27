import * as T from "three"
import type { Arena } from "../battle/maps"
import { Kit, seeded } from "./kit"

export const seaShader = `
  float ripple(vec2 p) {
    vec2 a = floor(p), w = fract(p);
    w = w * w * (3.0 - 2.0 * w);
    vec4 k = dot(a, vec2(1.0, 157.0)) + vec4(0.,1.,157.,158.);
    vec4 v = fract(sin(mod(k,6143.0))*4375.5453);
    return mix(mix(v.x,v.y,w.x),mix(v.z,v.w,w.x),w.y);
  }
  vec3 sea(vec3 ray, float u) {
    float slope = max(.004,-ray.y);
    vec2 surface = cameraPosition.xz + ray.xz*(cameraPosition.y+2.1)/slope;
    float t = seconds*.41;
    float waves = ripple(surface*vec2(1.2,3.7)+vec2(.6*t,t))*.58
                + ripple(surface*vec2(3.6,8.7)-vec2(t,.4*t))*.42;
    float flicker = smoothstep(.01,.21,slope);
    float tintAmount = (waves-.5) * (.65+flicker);
    float horizon = row == 0. ? .089 : .037;
    float band = horizon * clamp(1.0 - (.2+waves*.8)*flicker, .15, .95);
    vec3 reflected = texture2D(atlas,vec2(clamp(u+tintAmount*.04,.01,.99),(row+band)/3.)).rgb;
    vec3 deep = row == 0. ? vec3(.009,.024,.066) : vec3(.009,.15,.216);
    vec3 foam = mix(reflected,deep,flicker*.73) * (1. + tintAmount*.62);
    float column = row==0. ? exp(-40.*abs(u-.696)) : pow(1.-u,4.);
    float spark = smoothstep(.59,.89,waves);
    foam += column * (spark + .04) * (row==0. ? vec3(2.,.69,.16) : vec3(1.));
    return foam;
  }
`

function snowfield(kit:Kit, map:Arena) {
  const geo=new T.PlaneGeometry(220,220,112,112).rotateX(-Math.PI/2)
  const position=geo.getAttribute("position")
  const rand=seeded(705)
  for(let i=0;i<position.count;i++) {
    const x=position.getX(i), z=position.getZ(i)
    const distance=Math.max(Math.abs(x)-map.w/2,Math.abs(z)-map.d/2)
    const height = Math.sin(x*.18+z*.1)*.65 + Math.sin(z*.05-x*.26)*.8 + rand()*.44
    position.setY(i,distance<2 ? -.63 : Math.max(-.25,height*.52 + (height+1.9)*Math.min(.05*Math.max(0,distance-7),4)))
  }
  geo.computeVertexNormals()
  const surface = kit.add(geo,[0,0,0],0xe3f2ff,kit.palette.surface("concrete",true))
  kit.tile(surface,220,220,220,4.8)
}

function quay(kit:Kit, x:number, z:number, w:number, d:number) {
  const surface=kit.box(x,-1.7,z,w,3.4,d,0x9b9890,kit.palette.surface("concrete",true))
  kit.tile(surface,w,3.4,d,4)
  for(const side of [-1,1]) {
    for(let i=0;i<d;i+=3) {
      kit.box(x+side*w/2,-1.12,z+i-d/2+.7,.31,2.44,.53,0x282e36)
    }
  }
}

function freighter(kit:Kit,x:number,z:number) {
  const dark = 0x173045
  kit.box(x,-.94,z,7,2.77,32,dark)
  kit.box(x,-1.87,z,7.1,1.29,32.14,0x9e381e)
  kit.box(x,.52,z,7.2,.29,32.23,0x625c52)
  const s = Math.sign(x)
  for (let j=0;j<3;j++) {
    kit.box(x,1.58+j*1.85,z+11*s,5.7,1.85,5.3,0xefece7)
    kit.box(x,2+j*1.85,z+11*s,5.86,.63,5.4,0x13253b,"glass")
    kit.box(x,2.48+j*1.85,z+11*s,6.25,.15,5.73,0xf8f5dd)
  }
  kit.tube(x,8.85,z+11*s,.1,7,0x555055)
  kit.box(x,10,z+11*s,.13,.11,3.2,0x696052)
  kit.box(x,6,z+13.7*s,1.76,4,1.59,0x9a392a)
  for(let i=0;i<4;i++) for(let j=0;j<(i===1 ? 1 : 2);j++) {
    const px=x-s*1.45, pz=z+(i-2)*5.53*s, y=1.53+1.79*j
    kit.box(px,y,pz,2.8,1.78,5.52,0x4b5461)
    kit.panel(px-s*1.41,y,pz,5.5,1.78,-s*Math.PI/2,"sides",(i+j)%3)
  }
}

export function exterior(kit:Kit, map:Arena) {
  if (map.index===2) snowfield(kit,map)
  if (map.index!==0 && map.index!==5) return
  for (const s of [-1,1]) {
    if (map.index===0) {
      quay(kit,s*28,-s*7,11,11)
      quay(kit,0,33*s,77,12)
      freighter(kit,s*52,s*3)
    } else {
      const rand=seeded(s===1 ? 46 : 325)
      for (let i=0;i<17;i++) {
        const size=3+rand()*4
        const g=new T.DodecahedronGeometry(size,0).scale(1,1.3,1.12)
        kit.add(g,[s*26.5,-size*1.36,(i-8)*3.45],0x7c6553,"matte",[.2,rand()*3,.1])
      }
      quay(kit,s*25.1,0,5.2,map.d)
    }
  }
}
