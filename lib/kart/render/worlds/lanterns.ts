import { CylinderGeometry } from "three";
import type { Scenery } from "../scenery";
import { beside, instances, placement } from "./instances";

export function floatingLights(world: Scenery) {
  const rise=instances(world,(p,n)=>{
    p.add(new CylinderGeometry(0.723,0.58,1.83,7),"#ff6c2e",[0,0,0],undefined,undefined,n);
    p.add(new CylinderGeometry(0.594,0.488,0.436,7),"#ffda68",[0,-0.917,0],undefined,undefined,n);
    p.rod("#6f2341",[0,0.918,0],[0,1.046,0],0.725);
    p.rod("#6f2341",[0,-1.177,0],[0,-1.073,0],0.558);
    p.sphere("#ffda61",[0,-1.081,0],[.31,.485,.31],undefined,n);
  },288,(o,t,i)=>{
    const drift=t*.236+i*4.35;
    o.position.set(2.3*Math.cos(drift),6.714*Math.sin(t*.207+i*1.472),1.824*Math.cos(.911*drift));
    o.rotation.set(0.114*Math.cos(i+t),drift*.473,0.127*Math.sin(i+t));
  });
  for (let d=110;d<world.track.length;d+=57) {
    const p=world.track.at(d);
    if (world.track.inTunnel(d)) continue;
    const s=world.random()<0.5 ? 1 : -1;
    for (let i=0;i<4;i++) {
      const spot=beside(p,s*(19+world.random()*32),15.61+world.random()*19);
      rise(placement(spot,world.random()*6,0.661+world.random()*0.83),8);
    }
  }
}
