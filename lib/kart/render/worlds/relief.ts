import { ConeGeometry, CylinderGeometry, IcosahedronGeometry, type Material } from "three";
import { panel } from "../coachwork";
import type { Parts, XYZ } from "../geometry";
import { sides } from "../scenery";
import { loft } from "../sculpt";
import { gradient } from "./detail";
import { ribbon, type Rail } from "./ribbon";

const dark="#20383b", stone="#738276", gold="#d59738", jade="#7bffd3";

function hewn(size: XYZ, bevel: number) {
  const [w,h,d]=size;
  return loft([[-d/2,0],[d/2-bevel,0],[d/2,bevel]].map(([z,b])=>{
    const x=w/2-b,y=h/2-b;
    return [[-.77*x,y,z],[.77*x,y,z],[x,.63*y,z],[x,-.65*y,z],
      [.63*x,-y,z],[-.63*x,-y,z],[-x,-.65*y,z],[-x,.63*y,z]];
  }));
}

export function guardian(p: Parts,n: Material) {
  const face=hewn([5.39,6.911,2.791],.37);
  p.add(face,gradient(face,"#3c5653","#afae89",i=>.5+.16*face.attributes.position.getY(i)),[0,2.923,1.143]);
  p.add(hewn([6.08,6.41,3.731],.41),dark,[0,2.41,0]);
  p.add(hewn([2.63,2.63,1.25],.26),gold,[0,4.982,2.976],[1,1,1],[0,0,.785]);
  p.add(hewn([1.36,1.36,.541],.19),jade,[0,4.98,3.69],[1,1,1],[0,0,.785],n);
  p.add(hewn([1.177,2.629,1.38],.213),"#53645c",[0,2.784,3.231]);
  p.add(hewn([1.722,.673,1.328],.132),gold,[0,1.398,3.263]);
  p.box(dark,[0,.218,2.868],[4.213,1.892,1.403]);
  p.add(hewn([4.185,.674,.697],.18),"#fbc358",[0,-.648,3.416]);
  const brow=hewn([2.992,1.269,1.649],.174), eye=hewn([2.376,1.214,1.289],.122);
  const disk=new CylinderGeometry(1,1,1,10);
  const fang=new ConeGeometry(.412,1.561,6);
  for(const s of sides) {
    p.add(brow,stone,[s*1.664,4.511,2.798],undefined,[0,0,.383*s]);
    p.add(eye,dark,[s*1.611,3.114,2.769],undefined,[0,0,.364*s]);
    p.add(eye,jade,[s*1.692,3.082,3.449],[.719,.485,.246],[0,0,.363*s],n);
    p.box(dark,[s*1.656,3.048,3.611],[.286,.638,.194]);
    p.add(fang,"#ffe0a4",[s*1.326,.254,3.711],undefined,[.268,0,3.142-.167*s]);
    p.add(disk,gold,[s*2.923,2.669,2.419],[.991,.663,.991],[1.571,0,0]);
    p.add(disk,dark,[s*2.923,2.669,2.845],[.781,.269,.781],[1.571,0,0]);
    p.add(disk,jade,[s*2.923,2.669,3.056],[.434,.172,.434],[1.571,0,0],n);
    for(let j=0;j<3;j++) {
      p.box(gold,[s*(1.272+.42*j),1.714+.159*j,2.598],[.182,1.124,.438],[0,0,s*.486]);
    }
  }
  for (let j=-3;j<=3;j++) {
    const h=2.694-Math.abs(j)*.263,a=-j*.162;
    p.box(j%2?gold:dark,[j,6.64,1.871],[.871,h,.962],[0,0,a]);
    p.box(j%2?dark:gold,[j,6.64,2.387],[.329,h*.741,.131],[0,0,a]);
  }
}

export function overgrowth(p: Parts) {
  const clump=new IcosahedronGeometry();
  for (let j=0;j<13;j++) {
    const x=(j-6)*2.794;
    if (Math.abs(x)<4) continue;
    const h=2.38+Math.abs(x)*.143+1.52*Math.cos(j*2.366);
    const top=18.027+.119*Math.sin(j);
    p.add(clump,j%3?"#8ba442":"#476e34",[x,top,2.72],[1.986,.816,1.489],[.28,j,.134]);
    const path=Array.from({length:7},(_,i): Rail=>[
      x+.27*Math.sin(j+i*.92),top-h*i/6,3.718+.253*Math.sin(i*1.7),.164-.021*i,i*.286,
    ]);
    p.add(ribbon(path,1),"#45713b");
    for (let i=1;i<7;i++) {
      const [u,y,z]=path[i], s=i%2?-1:1, w=.743-.061*i;
      const root: XYZ=[u,y,z], end: XYZ=[u+s*w,y-.776*w,z+.212];
      const vein: XYZ=[u+s*w*.421,y-.419*w,z+.31];
      panel(p,i%3?"#80b63c":"#548a39",[root,[u+s*w*.553,y+.163*w,z+.176],end,vein]);
      panel(p,i%3?"#4c8e39":"#9cb53b",[root,vein,end,[u+s*w*.213,y-.764*w,z-.037]]);
    }
  }
}
