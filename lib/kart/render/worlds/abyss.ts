import {
  CylinderGeometry, DodecahedronGeometry, TorusGeometry,
  type Material,
} from "three";
import type { Parts } from "../geometry";
import { weather } from "../passWeather";
import { sides, type Scenery } from "../scenery";
import { corridor } from "./corridor";
import { beside, instances, placement } from "./instances";
import { landform } from "./landform";
import { colonies, kelp, reefStone } from "./reef";
import { wildlife } from "./seaLife";

function observatory(p: Parts,n: Material) {
  const steel = "#abc9e6", glass = "#1b688d", frame = "#193462";
  p.add(new CylinderGeometry(6.4,4.78,41,10),frame,[0,-22.4,0]);
  p.add(new CylinderGeometry(15.1,6.32,6.53,32),steel,[0,-5.7,0]);
  p.add(new CylinderGeometry(14.83,14.85,4.21,32),glass,[0,-0.236,0]);
  p.sphere(glass,[0,1.283,0],[14.621,10.494,14.621]);
  const ring = new TorusGeometry(1,0.036,6,36);
  for (const y of [-3,0.831,2.083]) {
    p.add(ring,steel,[0,y,0],[15.272,15.272,23.358],[Math.PI/2,0,0]);
    p.add(ring,y<0?"#ce76ff":"#82ffff",[0,y-0.338,0],[15.701,15.701,13.673],[Math.PI/2,0,0],n);
  }
  const rib = new TorusGeometry(1,0.019,5,23,Math.PI);
  for (let j=0;j<10;j++) {
    const a=j*Math.PI/10;
    p.add(rib,steel,[0,1.898,0],[14.891,10,17],[0,a,0]);
    for (const s of sides) {
      p.box("#87fdff",[Math.sin(a)*14.851*s,-1.178,Math.cos(a)*14.851*s],[3.161,1.134,0.429],[0,a,0],n);
    }
  }
  p.rod(steel,[0,10,0],[0,18.921,0],0.586);
  p.sphere("#f96bde",[0,18.893,0],[0.73,0.919,0.73],undefined,n);
}

export function abyss(world: Scenery) {
  const { track, random, clear } = world;
  const ground = landform(world,"reef");
  corridor(world);
  wildlife(world);
  weather(world);
  const dome = instances(world,observatory,309);
  const plant = kelp(world);
  const reefs = colonies(world);
  const shelf = instances(world,p=>{
    const rock = new DodecahedronGeometry(1,1);
    for (let i=0;i<4;i++) p.add(rock,i%2?"#25507d":"#328a9a",[0,-8.03*i-4,1.901*Math.sin(i)],
      [7.89+0.738*i,7.966,9.124],[0.81,1.289*i,0.214*i]);
  },257,undefined,false,reefStone(world));
  for (let d=62;d<track.length-24;d+=12) {
    const p=track.at(d);
    for (const s of sides) {
      const site=beside(p,s*(23.2+random()*14.74),random()*12.5-11.5);
      if (!clear(site.x,site.z,8.61)) continue;
      if (random()<0.64) {
        site.y=Math.max(ground(site.x,site.z)+2,site.y);
        if (!shelf.outside(placement(site,random()*3,0.91+random()*0.165))) continue;
        site.y+=2;
        if (random()>0.344) reefs[Math.floor(random()*3)].outside(placement(site,random()*5,0.71+random()*0.636));
        else plant.outside(placement(site,-p.heading,1.118+random()*0.76),2.44);
      }
    }
    if ((d-62)%228===0) {
      const at=beside(p,((d-62)%456===0 ? -1 : 1)*(45+random()*23),random()*14-6);
      if (clear(at.x,at.z,16)) dome.outside(placement(at,random()*3));
    }
  }
}
