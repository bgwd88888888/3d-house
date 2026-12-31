import { DodecahedronGeometry, DoubleSide, MeshLambertMaterial } from "three";
import { weather } from "../passWeather";
import { align } from "../road";
import { sides, type Scenery } from "../scenery";
import { surfaceMap } from "../surfaceMap";
import { ocean } from "../water";
import { canopy } from "./canopy";
import { cascade } from "./cascade";
import { beside, crossingClear, instances, placement } from "./instances";
import { landform } from "./landform";
import { altar, stoneGate } from "./temple";
import { flock } from "./wildlife";

export function ruins(world: Scenery) {
  const { track, random, clear } = world;
  const ground=landform(world,"forest");
  const stone = new MeshLambertMaterial({vertexColors:true,side:DoubleSide,map:surfaceMap("basalt")});
  const pyramid=instances(world,altar,412,undefined,false,stone);
  const gate=instances(world,stoneGate,302,undefined,true,stone);
  const water=cascade(world,ground);
  const cliff=instances(world,p=>{
    const rock = new DodecahedronGeometry();
    for (let i=0;i<8;i++) {
      const x=Math.sin(i*5.39)*6.872, z=Math.cos(i*3.12)*5.129;
      const h=random()*13.461+10.381;
      p.add(rock,"#3b5c48",[x,1.937,z],[7.382,h,7.898],[0.021,i,0.217]);
      p.add(rock,i%2 ? "#6b9b33" : "#487939",[x,0.794*h,z],[7.762,3.411,6.919],[0,i,0.245]);
    }
  },276,undefined,true,stone);
  ocean(world);
  canopy(world,ground);
  flock(world,"#ff532f","#1953be",377,0.801);
  weather(world);
  for (let d=81;d<track.length;d+=293) {
    const p=track.at(d),s=random()>.5 ? 1 : -1;
    const center=beside(p,s*(59+random()*43));
    if (clear(center.x,center.z,34)) {
      center.y=Math.max(p.y-16,ground(center.x,center.z)-3);
      pyramid.outside(placement(center,-p.heading-s*(0.87+random()*0.43),0.91+random()*0.636));
    }
    const falls=beside(p,-s*(28.1+random()*16.63),p.y>30 ? random()*15-4 : random()*4);
    if (clear(falls.x,falls.z,15.8)) water(falls,-p.heading+s*1.217,1.112+random()*0.387);
    if (crossingClear(track,d) && !track.inTunnel(d) && random()<0.51) gate(align(p));
  }
  for (const [start,end] of track.circuit.tunnels) {
    const count=Math.ceil((end-start)*track.length/57);
    for (let j=0;j<=count;j++) {
      const d=track.length*(start+(end-start)*j/count);
      const p=track.at(d);
      if (crossingClear(track,d)) gate(align(p));
      for (const s of sides) {
        const pos=beside(p,33*s);
        if (clear(pos.x,pos.z,18)) cliff.outside(placement(pos,random()*4,1.198));
      }
    }
  }
}
