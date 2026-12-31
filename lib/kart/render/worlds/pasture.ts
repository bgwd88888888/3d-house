import { CylinderGeometry, DoubleSide, MeshLambertMaterial } from "three";
import { panel } from "../coachwork";
import { canvasMap, type Parts, type XYZ } from "../geometry";
import { sides, type Scenery } from "../scenery";
import { animatedFinish } from "./detail";
import { instances } from "./instances";
import { mustang } from "./wildlife";

export function felt() {
  // Embroidered hems, roof ropes and stitched felt panels in one wrap.
  const map=canvasMap(1024,128,c=>{
    const wool=c.createLinearGradient(0,0,0,128);
    wool.addColorStop(0,"#ac8660"); wool.addColorStop(.27,"#fff6dc");
    wool.addColorStop(.72,"#f7e5c0"); wool.addColorStop(1,"#b9936c");
    c.fillStyle=wool; c.fillRect(0,0,1024,128);
    for(let i=0;i<=16;i++) {
      const x=i*64;
      c.fillStyle="#7751246b"; c.fillRect(x-1.5,0,3,128);
      c.fillStyle="#fffce0"; c.fillRect(x+1.5,0,1,128);
      c.save(); c.translate(x,59); c.rotate(Math.PI/4);
      for (const [j,color] of ["#145783","#ffe9af","#b9371f","#fff1a4"].entries()) {
        const r=[17,14,11,5][j];
        c.fillStyle=color; c.fillRect(-r,-r,2*r,2*r);
      }
      c.restore();
    }
    for (const y of [8,90]) {
      c.fillStyle="#125982"; c.fillRect(0,y,1024,16);
      c.fillStyle="#ac301e"; c.fillRect(0,y+17,1024,3);
      c.strokeStyle="#ffdb76"; c.lineWidth=2;
      c.beginPath();
      for (let x=0;x<1024;x+=32) {
        c.moveTo(x,y+12); c.lineTo(x+24,y+12); c.lineTo(x+24,y+4); c.lineTo(x+7,y+4); c.lineTo(x+7,y+8); c.lineTo(x+17,y+8);
      }
      c.stroke();
    }
  });
  return new MeshLambertMaterial({map,side:DoubleSide});
}

function wildflowers(p: Parts) {
  const small=matchMedia("(pointer: coarse)").matches;
  const disk=new CylinderGeometry(0.058,0.091,0.047,5,1,true);
  for (let i=0;i<(small?16:23);i++) {
    const x=1.71*Math.sin(i*2.236), z=2.19*Math.cos(i*2.813);
    const h=0.76+0.303*Math.sin(i*1.74);
    for (let k=0;k<4;k++) {
      const a=i*2.17+k*1.61, w=0.092+0.042*Math.cos(a*2);
      const u=Math.sin(a), v=Math.cos(a), r=k===0?0:0.43;
      const base: XYZ=[x-w*v,-0.36,z+w*u], lip: XYZ=[x+w*v,-0.36,z-w*u];
      const tip: XYZ=[x+u*r,h*(k===0?1:0.68),z+v*r];
      panel(p,["#639939","#cad952","#8fbe3d","#639536"][k],[base,lip,tip]);
    }
    if (i%3===1) continue;
    const color=["#fffadd","#ff9160","#ffc82d","#fffaff","#ab94f0"][i%5];
    p.add(disk,"#f69d21",[x,h,z]);
    for (let j=0;j<5;j++) {
      const a=i+j*1.257,u=Math.cos(a),v=Math.sin(a);
      const petal: XYZ=[x+0.176*u,h+0.077+0.045*v,z+0.176*v];
      panel(p,color,[[x,h-0.029,z],[x+0.104*u+0.083*v,h+0.021,z+0.104*v-0.083*u],petal,
        [x+0.104*u-0.083*v,h+0.021,z+0.104*v+0.083*u]]);
    }
  }
}

export function blossoms(world: Scenery) {
  const wind=animatedFinish(world,"pasture",`
    float sway=clock*2.65+phase+position.x*.53+position.z*.33;
    float tip=smoothstep(-.18,1.,position.y);
    transformed.xz+=vec2(.156*sin(sway)+.083*sin(sway*1.43),.092*cos(sway))*tip;
    vColor.rgb*=.52+.52*tip;
  `);
  return instances(world,wildflowers,99,undefined,false,wind);
}

export function herd(world: Scenery) {
  const skin=animatedFinish(world,"mustang",`
    float flick=sin(clock*3.36+phase)*smoothstep(.92,1.92,position.z);
    transformed.x+=flick*.355;
    float lower=.5+.5*sin(clock*.84+phase);
    float a=-.78*lower*smoothstep(.61,1.36,-position.z)*smoothstep(1.12,1.89,position.y);
    vec2 neck=position.yz-vec2(1.45,-.72);
    transformed.yz=vec2(1.45,-.72)+mat2(cos(a),sin(a),-sin(a),cos(a))*neck;
  `);
  return ["#b76c38","#f5e8cf","#633925"].map(coat=>instances(world,p=>mustang(p,coat),177,undefined,true,skin));
}

export function door(p: Parts) {
  for (const s of sides) {
    const x=s*.313;
    p.box("#a63b20",[x,1.102,5.087],[.579,2.179,.106]);
    for (let j=0;j<3;j++) {
      const y=.49+j*.672;
      p.box("#6d2528",[x,y,5.146],[.448,.513,.037]);
      p.box("#e79c2a",[x,y,5.171],[.24,.24,.038],[0,0,.785]);
      p.box("#154c6e",[x,y,5.194],[.145,.145,.026],[0,0,.785]);
    }
    p.rod("#ffd56e",[s*.096,.81,5.251],[s*.096,1.32,5.251],.043);
  }
}
