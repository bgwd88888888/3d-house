import {
  DoubleSide, DodecahedronGeometry, Matrix4, MeshLambertMaterial,
} from "three";
import { inHelix } from "../../helix";
import { weather } from "../passWeather";
import { align } from "../road";
import type { Scenery } from "../scenery";
import { groundMap } from "../surfaceMap";
import { corridor } from "./corridor";
import { plating, shuttle } from "./hull";
import { beside, crossingClear, instances, placement } from "./instances";
import { accelerator, habitat, photovoltaic, satellite } from "./station";

export function orbit(world: Scenery) {
  const { track, random }=world;
  corridor(world);
  weather(world);
  const solar=photovoltaic(), hull=plating();
  const transport=instances(world,shuttle,367,(o,t,i)=>{
    const a=t*0.276+i*2.61;
    o.position.set(26*Math.cos(a),4.56*Math.cos(2*a),39*Math.sin(a));
    o.rotation.set(-.158*Math.cos(a),Math.PI-a,.285*Math.sin(a),"YXZ");
  },false,hull);
  const station=instances(world,habitat,671,(o,t,i)=>{
    o.rotation.z=t*0.097+i*0.721;
    o.rotation.x=Math.cos(t*0.267+i)*0.195;
  },false,hull);
  const wing=instances(world,(p,n)=>satellite(p,n,solar),417,(o,t,i)=>{
    o.rotation.z=t*0.183+i*0.83;
    o.rotation.y=0.451*Math.sin(t*0.18+i*2.645);
  },false,hull);
  const gate=instances(world,accelerator,311,(o,t,i)=>{o.rotation.z=i+t*0.291;},false,hull);
  const debris=instances(world,p=>{
    const chunk=new DodecahedronGeometry(1,1);
    for (let i=0;i<7;i++) {
      const r=i===0?6.298:random()*1.518;
      p.add(chunk,i%2 ? "#826da4" : "#595b88",[i*1.777,i*1.436,Math.sin(i)*8.124],[r,r*0.826,r*1.347],[i,0.294*i,0]);
    }
  },345,(o,t,i)=>{o.rotation.set(t*0.056+i,t*0.093+i*2,t*0.064+i*1.473);},
    false,new MeshLambertMaterial({map:groundMap(track),side:DoubleSide,vertexColors:true}));
  for (let d=127;d<track.length;d+=421) {
    const p=track.at(d),s=random()<0.5 ? 1 : -1;
    const pos=beside(p,s*(84+random()*53),28+random()*26);
    if (world.clear(pos.x,pos.z,60)) station(placement(pos,-p.heading-s*.392,1.019+random()*0.355),9);
    const aft=beside(p,-s*79,random()*21+14);
    if (world.clear(aft.x,aft.z,37)) wing(placement(aft,-p.heading+s*0.173,1.188),9);
    const ship=beside(p,(random()-.5)*103,24+random()*17);
    transport(placement(ship,-p.heading+s*1.2,1.25),58);
    for (let j=0;j<4;j++) {
      const site=beside(track.at(d+random()*357),(random()<0.5?-1:1)*(53+random()*94),random()*81-49);
      if (world.clear(site.x,site.z,32.85)) debris(placement(site,random()*6.28,random()*1.2+0.326),13);
    }
  }
  for (let d=63;d<track.length;d+=257) {
    if (track.inTunnel(d) || !crossingClear(track,d)) continue;
    for (const delta of [0,21,42]) {
      if (inHelix(track, d+delta) || track.inTunnel(d+delta) || !crossingClear(track,d+delta)) continue;
      gate(align(track.at(d+delta)).multiply(new Matrix4().makeTranslation(0,3.56,0)));
    }
  }
}
