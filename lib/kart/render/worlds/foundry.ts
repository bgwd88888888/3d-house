import { CylinderGeometry, Matrix4, TorusGeometry, type Material } from "three";
import type { Parts } from "../geometry";
import { align } from "../road";
import { sides, type Scenery } from "../scenery";
import { beside, crossingClear, instances, placement } from "./instances";

const gold = "#ffac26", red = "#e73e0e", iron = "#28243b", rim = "#72677a";

function furnace(p: Parts,n: Material) {
  const cylinder=new CylinderGeometry(1,1,1,12);
  p.add(cylinder,iron,[0,-7,0],[7.23,62,7.23]);
  p.add(cylinder,"#ba4b22",[0,22.3,0],[8.161,3.1,8.161]);
  p.add(cylinder,"#ffa310",[0,24.374,0],[8.16,1.236,8.161],undefined,n);
  p.add(cylinder,iron,[0,26.381,0],[8.71,2.876,8.713]);
  for (const y of [1.66,9.38,13.77,18.71,22.29]) {
    p.add(cylinder,rim,[0,y,0],[8.591,1.314,8.591]);
    p.add(cylinder,"#ff6319",[0,y-0.34,0],[8.612,0.299,8.612],undefined,n);
  }
  for (let i=0;i<12;i++) {
    const a=i*Math.PI/6;
    p.box(iron,[Math.sin(a)*7.412,12.979,Math.cos(a)*7.412],[1.116,29.7,1.267],[0,a,0]);
    p.box(i%2 ? gold : "#ff3f17",[Math.sin(a)*7.882,6.3,Math.cos(a)*7.882],[0.669,13.638,0.464],[0,a,0],n);
  }
  for (const s of sides) {
    p.rod(rim,[0,4.9,0],[s*11.927,4.9,0],1.192);
    p.rod(rim,[s*11.927,4.9,0],[s*11.927,-18,0],1.274);
    p.rod(iron,[s*11.927,3.152,0],[s*11.927,6.071,0],1.62);
    p.add(cylinder,gold,[s*11.927,1.985,0],[1.298,0.87,1.298],undefined,n);
  }
}

function rotor(p: Parts,n: Material) {
  p.add(new TorusGeometry(7.11,0.997,7,36),iron);
  p.add(new TorusGeometry(6.179,0.21,5,36),red,[0,0,0.821],undefined,undefined,n);
  p.add(new TorusGeometry(5.83,0.092,5,36),gold,[0,0,0.731],undefined,undefined,n);
  p.rod(rim,[0,0,-1.832],[0,0,1.191],2.176);
  p.rod(red,[0,0,1.187],[0,0,1.542],1.668,n);
  p.rod(iron,[0,0,1.523],[0,0,1.865],1.285);
  for (let i=0;i<20;i++) {
    p.root.makeRotationZ(i*Math.PI/10);
    p.box(rim,[0,7.893,0],[1.44,1.623,1.638]);
    if (!(i%2)) p.box("#544352",[0,3.463,0],[1.618,6.418,0.926],[0,0,0.221]);
    p.box(i%5 ? red : gold,[0,7.328,1.019],[0.767,0.517,0.073],undefined,n);
  }
}

function vent(p: Parts,n: Material) {
  for (const s of sides) {
    p.box(iron,[s*12.466,3.092,0],[2.219,20.296,2.851]);
    p.box(rim,[s*12.413,10.263,0],[3.23,8.517,3.229]);
    p.box("#612c30",[s*9.911,11.548,0],[2.384,8.56,3.212],[0,0,-s*0.96]);
    for (let j=0;j<4;j++) p.box(j%2 ? gold : iron,[s*12.414,7.774+j*1.627,1.666],
      [2.99,0.64,0.189],[0,0,s*0.392],j%2 ? n : undefined);
    p.box(red,[s*11.056,5.909,0],[0.364,11.737,1.43],undefined,n);
  }
  p.box(iron,[0,14.056,0],[27.981,3.882,2.836]);
  p.box(rim,[0,15.965,0],[28.691,0.511,3.46]);
  p.box(gold,[0,12.092,0],[24.121,0.226,2.936],undefined,n);
  for (let j=-4;j<=4;j++) p.box(j%3 ? red : gold,[j*2.084,14.177,1.515],[1.819,0.688,0.156],undefined,n);
}

export function foundry(world: Scenery) {
  const { random,track }=world;
  const tower = instances(world,furnace,329);
  const wheel = instances(world,rotor,326,(o,t,i)=>{o.rotation.z=t*(i%2 ? -0.541 : 0.414);});
  const venting = instances(world,vent,319,undefined,true);
  for (let d=83;d<track.length;d+=137) {
    const p=track.at(d), s=random()>0.5?1:-1;
    const pos=beside(p,s*(32+random()*32), -10+random()*6);
    if (!world.clear(pos.x,pos.z,13.2)) continue;
    const frame=placement(pos,-p.heading-s*0.964,0.843+random()*0.557);
    tower(frame);
    wheel(frame.clone().multiply(new Matrix4().makeTranslation(0,13,7.561)));
    if (track.inTunnel(d) || !crossingClear(track,d)) continue;
    if (random()<0.41) venting(align(p));
  }
}
