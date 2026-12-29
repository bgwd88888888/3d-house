import { DoubleSide, MeshLambertMaterial, SphereGeometry, type Material } from "three";
import { panel, shell } from "../coachwork";
import type { Parts, XYZ } from "../geometry";
import { loft, refine } from "../sculpt";
import { sides, type Scenery } from "../scenery";
import { beside, instances, placement } from "./instances";

function blueWhale(p: Parts) {
  const back = "#366994", belly = "#a8dddf";
  const section = refine([[-9.7,0.126,0.19,0.49],[-9.3,1.216,0.638,0.524],[-8.42,1.891,1.344,0.305],
    [-7,2.236,1.879,0.139],[-4,2.462,2.246,0.017],[-1.5,2.278,2.301,0.056],
    [1.6,1.87,1.813,0.202],[5.1,1.192,1.169,0.193],[8.4,0.484,0.632,-0.143],[10.1,0.282,0.326,-0.548]],3);
  p.add(loft(section.map(([z,w,h,c])=>Array.from({length:20},(_,i): XYZ=>{
    const a=i*Math.PI*0.1;
    return [w*Math.sin(a),c+h*Math.cos(a),z];
  }))),back);
  shell(p,belly,[[-9.51,0,0.35,1.092,0.323],[-8.22,0,-0.332,3.456,1.66],[-6.571,0,-0.744,4.181,2.234],
    [-3.7,0,-1.033,4.246,2.71],[-1.47,0,-1.297,3.655,2.034],[3.7,0,-0.984,1.708,0.404]]);
  panel(p,back,[[0,1.683,2.254],[0,2.207,5.234],[0,1.023,5.581]]);
  for (const s of sides) {
    p.sphere("#102138",[s*2.367,0.12,-5.361],[0.194,0.187,0.258]);
    p.sphere("#ecfbff",[s*2.496,0.162,-5.486],[0.065,0.079,0.093]);
    const flipper: XYZ[] = [[1.63,-0.36,-3.77],[3.244,-0.929,-2.629],[5.14,-1.784,0.248],[6.269,-2.036,2.42],
      [5.527,-2.096,2.158],[2.51,-1.31,0.486],[1.708,-0.643,-1.09]];
    panel(p,"#81d1e2",flipper.map(([x,y,z])=>[x*s,y,z]));
    panel(p,"#487c9b",[[0,-0.58,9.16],[s*2.13,-0.4,9.865],[s*4.782,0.211,11.861],[s*1.953,-0.57,11.479],[0,-0.657,10.721]]);
    for (let i=0;i<11;i++) {
      const z=-6.31+i*0.803;
      p.sphere("#7aa8bc",[s*(2.195-Math.abs(i-4)*0.092),0.725+Math.cos(i)*0.263,z],[0.262,0.153,0.345]);
    }
  }
}

function ray(p: Parts, neon: Material) {
  shell(p,"#5a7ccc",[[-1.65,0,0,0.672,0.258],[-0.371,0,0.148,2.51,0.647],[0.856,0,0.022,1.22,0.327],[1.817,0,-0.213,0.253,0.088]]);
  p.rod("#244964",[0,0,0.46],[0,-0.628,4.103],0.071);
  for (const s of sides) {
    const wing: XYZ[]=[[s*0.06,0,-1.449],[s*1.88,0.173,-0.763],[s*3.644,0.469,-0.299],[s*5.031,1.3,0.047],
      [s*3.618,0.443,0.47],[s*1.289,0.047,1.041],[0,-0.13,1.286]];
    panel(p,"#365b91",wing);
    for (let i=1;i<4;i++) p.rod("#8be6ff",wing[i-1],wing[i],0.064,neon);
    p.rod("#98cdef",[s*0.541,0.029,-1.1],[s*0.621,0.026,-2.125],0.139);
    p.sphere("#c9fcff",[s*0.574,0.122,-1.269],[0.11,0.109,0.11],undefined,neon);
  }
}

function school(p: Parts,n: Material) {
  const fish = new SphereGeometry(1,8,5);
  for (let i=0;i<18;i++) {
    const x = 4*Math.sin(i*7.55), y=3.36*Math.cos(i*6.757), z=i*0.937-11.1;
    const color = i%4 ? "#9befff" : "#ffc769";
    p.add(fish,color,[x,y,z],[0.175,0.305,0.673],[0.15,0,0]);
    p.add(fish,i%4 ? "#5575b5":"#ed6432",[x,y+0.104,z-0.027],[0.177,0.227,0.671],[0.15,0,0]);
    for (const s of sides) {
      p.add(fish,"#101532",[x+0.121*s,y+0.101,z-0.379],[0.058,0.067,0.065]);
      panel(p,color,[[x,y,z],[x+0.291*s,y-0.244,z+0.304],[x+0.097*s,y+0.106,z+0.246]]);
    }
    panel(p,color,[[x,y-0.08,z+0.389],[x,y+0.315,z+0.993],[x,y-0.48,z+0.871]],n);
  }
}

export function wildlife(world: Scenery) {
  const { track,random } = world;
  const skin = new MeshLambertMaterial({ vertexColors:true,side:DoubleSide });
  const time = { value:0 };
  skin.onBeforeCompile = shader=>{
    shader.uniforms.time=time;
    shader.vertexShader = "uniform float time;\n"+shader.vertexShader.replace("#include <begin_vertex>",`
      #include <begin_vertex>
      transformed.y += sin(time*1.71 - position.z*.279)*smoothstep(1.,11.,position.z)*1.52;
    `);
  };
  world.animations.push(t=>{time.value=t;});
  const whale = instances(world,blueWhale,311,(o,t,i)=>{
    const a=t*0.081+i*1.92;
    o.position.set(13*Math.sin(a),1.31*Math.cos(t+i),-19*Math.cos(a));
    o.rotation.set(0.084*Math.sin(a),-a-Math.PI/2,-0.116,"YXZ");
  },false,skin);
  const manta = instances(world,ray,184,(o,t,i)=>{
    o.position.y = 1.82*Math.sin(i+t*0.713);
    o.position.z = Math.cos(i+t*0.321)*11;
    o.rotation.x = 0.13*Math.sin(i+t);
    o.scale.y = 0.859+Math.sin(i+t*2.441)*0.553;
  });
  const fish = instances(world,school,162,(o,t,i)=>{
    o.position.y=2.57*Math.cos(i*3.12+t*1.71);
    o.position.z=7*Math.cos(t*0.622+i*2);
    o.rotation.y=0.23*Math.sin(t+i);
  });
  for (let d=99;d<track.length;d+=274) {
    const p=track.at(d);
    const s=random()>.5 ? 1 : -1;
    whale(placement(beside(p,s*19,21+random()*7),-p.heading-0.51,1.49+random()*0.634),51);
    if (random()>0.55) whale(placement(beside(p,s*29,26),-p.heading,0.885),29);
    for (let i=0;i<4;i++) {
      const a=track.at(d+i*65);
      manta(placement(beside(a,(i%2?s:-s)*30,11+random()*11),-a.heading+1.174*s,0.892+random()),19);
      fish(placement(beside(a,(i%2?-s:s)*27,12+random()*8),-a.heading+s*0.697),13);
    }
  }
}
