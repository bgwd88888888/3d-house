import {
  DoubleSide, DodecahedronGeometry, Matrix4, MeshLambertMaterial, type Material,
} from "three";
import { panel, shell } from "../coachwork";
import type { Parts } from "../geometry";
import { weather } from "../passWeather";
import { align } from "../road";
import { sides, type Scenery } from "../scenery";
import { surfaceMap } from "../surfaceMap";
import { corridor } from "./corridor";
import { beside, crossingClear, instances, placement } from "./instances";
import { accelerator, habitat, photovoltaic, satellite } from "./station";

function shuttle(p: Parts,n: Material) {
  shell(p,"#e0efff",[[-6.867,0,0,0.637,0.261],[-4.021,0,0.074,2.868,1.251],
    [-1.428,0,0.23,3.851,2.917],[2.29,0,0.282,4.678,3.412],[4.416,0,0.171,3.781,2.374]]);
  shell(p,"#223764",[[-5.121,0,0.379,0.613,0.21],[-1.618,0,1.366,2.549,1.319],[0.977,0,1.303,2.821,1.316]]);
  for (const s of sides) {
    panel(p,"#cec8f8",[[s*1.28,0.098,-3.638],[s*8.532,0.79,4.156],[s*2.129,-0.29,3.101]]);
    panel(p,"#695fff",[[s*1.316,0.276,-3.636],[s*5.597,0.704,1.186],[s*2.215,0.162,1.111]]);
    panel(p,"#63619f",[[s*1.091,1.213,-0.418],[s*2.657,4.511,4.959],[s*1.476,0.708,4.363]]);
    p.rod("#56618f",[s*3.627,0.223,1.039],[s*3.627,0.223,5.769],0.841);
    p.rod("#3fefff",[s*3.627,0.223,5.767],[s*3.627,0.223,6.899],0.614,n);
    p.rod("#e1ffff",[s*3.627,0.223,6.88],[s*3.627,0.223,10.864],0.175,n);
    p.rod("#c688ff",[s*1.445,0.178,-3.412],[s*8.536,0.814,4.189],0.092,n);
  }
}

export function orbit(world: Scenery) {
  const { track, random }=world;
  corridor(world);
  weather(world);
  const solar=photovoltaic();
  const transport=instances(world,shuttle,367,(o,t,i)=>{
    const a=t*0.276+i*2.61;
    o.position.set(26*Math.cos(a),4.56*Math.cos(2*a),39*Math.sin(a));
    o.rotation.set(-.158*Math.cos(a),Math.PI-a,.285*Math.sin(a),"YXZ");
  });
  const station=instances(world,habitat,671,(o,t,i)=>{
    o.rotation.z=t*0.097+i*0.721;
    o.rotation.x=Math.cos(t*0.267+i)*0.195;
  });
  const wing=instances(world,(p,n)=>satellite(p,n,solar),417,(o,t,i)=>{
    o.rotation.z=t*0.183+i*0.83;
    o.rotation.y=0.451*Math.sin(t*0.18+i*2.645);
  });
  const gate=instances(world,accelerator,311,(o,t,i)=>{o.rotation.z=i+t*0.291;});
  const debris=instances(world,p=>{
    const chunk=new DodecahedronGeometry(1,1);
    for (let i=0;i<7;i++) {
      const r=i===0?6.298:random()*1.518;
      p.add(chunk,i%2 ? "#826da4" : "#595b88",[i*1.777,i*1.436,Math.sin(i)*8.124],[r,r*0.826,r*1.347],[i,0.294*i,0]);
    }
  },345,(o,t,i)=>{o.rotation.set(t*0.056+i,t*0.093+i*2,t*0.064+i*1.473);},
    false,new MeshLambertMaterial({map:surfaceMap("basalt"),side:DoubleSide,vertexColors:true}));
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
      if (track.inTunnel(d+delta) || !crossingClear(track,d+delta)) continue;
      gate(align(track.at(d+delta)).multiply(new Matrix4().makeTranslation(0,3.56,0)));
    }
  }
}
