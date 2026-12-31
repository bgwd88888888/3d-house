import { CylinderGeometry, DoubleSide, Euler, IcosahedronGeometry, MeshLambertMaterial } from "three";
import { weather } from "../passWeather";
import type { Scenery } from "../scenery";
import { surfaceMap } from "../surfaceMap";
import { cascade, magma } from "./cascade";
import { foundry } from "./foundry";
import { beside, instances, placement } from "./instances";
import { landform } from "./landform";

export function caldera(world: Scenery) {
  const { track,random,clear } = world;
  const ground=landform(world,"basalt");
  magma(world);
  weather(world);
  foundry(world);
  const fall=cascade(world,ground);
  const rock = new MeshLambertMaterial({ map:surfaceMap("basalt"),side:DoubleSide,vertexColors:true });
  const spire=instances(world,(p,n)=>{
    const basalt=new CylinderGeometry(0.912,1,1,6);
    const stone=new IcosahedronGeometry();
    const cap=new CylinderGeometry(.72,.941,1,6);
    const seam=new CylinderGeometry(.946,.936,1,6,1,true);
    const pos=seam.attributes.position;
    for(let i=0;i<pos.count;i++) {
      const x=pos.getX(i),z=pos.getZ(i);
      pos.setY(i,pos.getY(i)+.249*x+.417*z*x);
    }
    for (let i=0;i<9;i++) {
      const x=4.382*Math.cos(i*2.49),z=5.44*Math.sin(i*1.078);
      const h=random()*12+7,r=2+random()*1.651;
      const color=["#473044","#5d3b49","#351f31"][i%3];
      p.root.makeRotationFromEuler(new Euler(.117*Math.cos(i),i*1.413,i*.011)).setPosition(x,h*.5-4,z);
      p.add(basalt,color,[0,0,0],[r,h+11,r]);
      if (i%2) {
        const top=(h+11)*.5;
        p.add(seam,i%3?"#fe530e":"#ffb62c",[0,top,0],[r,.877,r],undefined,n);
        p.add(cap,color,[0,top+1.414,0],[r,2.569,r],[.067,0,.059]);
      }
      p.root.identity();
      p.add(stone,color,[x*1.148,0.861,z*1.471],[4.65,4.21,4.6],[0,i,i]);
    }
  },317,undefined,true,rock);
  const ejecta=instances(world,(p,n)=>{
    const shard=new IcosahedronGeometry();
    for (let i=0;i<11;i++) {
      const x=Math.cos(i*1.61)*(i%3+0.97), h=random()*11.72;
      p.add(shard,i%3 ? "#ff3c0f" : "#ffcf29",[x,h,Math.sin(i*4.32)*2.23],
        [0.139+random()*0.414,0.624+random()*0.763,0.361],[0,i,i*0.29],n);
    }
  },267,(o,t,i)=>{
    const u=(t*0.317+i*0.481)%1;
    o.position.set(3.76*Math.sin(i)*u,u*(1-u)*72-2,3.9*Math.cos(i)*u);
    o.rotation.y=t*1.942+i;
    o.scale.setScalar(Math.sin(u*Math.PI));
  });
  for (let d=53;d<track.length;d+=13) {
    const p=track.at(d),s=random()<0.5 ? 1 : -1;
    const site=beside(p,s*(23.46+random()*19));
    if (!clear(site.x,site.z,9.43)) continue;
    site.y=Math.max(ground(site.x,site.z)-3,p.y-15.947);
    spire.outside(placement(site,random()*5.13,0.78+random()*0.461));
    if (random()<0.23) {
      site.y+=12;
      ejecta(placement(site,random()*6),24);
    }
    if ((d-53)%130===0) {
      const pos=beside(p,-s*(32.34+random()*11),-5+random()*14);
      if (clear(pos.x,pos.z,17)) fall(pos,-p.heading+s*1.003,0.853+random()*0.644);
    }
  }
}
