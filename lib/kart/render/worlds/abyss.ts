import {
  CylinderGeometry, DoubleSide, DodecahedronGeometry, IcosahedronGeometry, MeshLambertMaterial, TorusGeometry,
  type Material,
} from "three";
import { ribbon, type Rail } from "./ribbon";
import type { Parts, XYZ } from "../geometry";
import { weather } from "../passWeather";
import { sides, type Scenery } from "../scenery";
import { surfaceMap } from "../surfaceMap";
import { corridor } from "./corridor";
import { beside, instances, placement } from "./instances";
import { landform } from "./landform";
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

function coral(p: Parts, emission: Material, tone: string) {
  const reef = new IcosahedronGeometry();
  for (let j=0;j<4;j++) {
    const base: XYZ = [2.031*Math.cos(j*2),0,2.27*Math.sin(j*2)];
    let [x,y,z] = base;
    p.add(reef,"#30548c",base,[2.042,1.903,1.964]);
    for (let i=0;i<7;i++) {
      const a=Math.sin(j*1.48+i*2.48);
      const next: XYZ = [x+a*0.752,y+1.62-i*0.078,z+Math.cos(i+j)*0.539];
      p.rod(tone,[x,y,z],next,0.52-i*0.048,undefined,5);
      const branch: XYZ = [x+(i%2 ? 1 : -1)*1.36,y+0.583,z+0.397];
      const bud: XYZ = [branch[0]+a*0.392,y+2.121,branch[2]];
      p.rod(tone,[x,y,z],branch,0.266,undefined,5);
      p.rod(tone,branch,bud,0.201,undefined,5);
      p.add(reef,i%2 ? "#fff3ce" : tone,bud,[0.277,0.39,0.277],undefined,emission);
      [x,y,z] = next;
    }
  }
}

function kelp(p: Parts) {
  for (let j=0;j<12;j++) {
    const x = Math.cos(j)*2.09, z = Math.sin(j)*2.349, h=0.617+0.401*Math.sin(j*2.73);
    const stem = Array.from({length:9},(_,i): Rail => [
      x+Math.sin(i*1.147+j*2.32)*0.858+i*(x*0.22+0.22), i*2.36*h-0.7, z+Math.cos(i)*0.792,
      i===8 ? 0.024 : 0.131+0.488*Math.sin(i*0.413),j*1.617+Math.sin(i*0.83)*1.336,
    ]);
    p.add(ribbon(stem,3),["#138e88","#22988f","#32b297","#70d896"][j%4]);
  }
}

export function abyss(world: Scenery) {
  const { track, random, clear } = world;
  const ground = landform(world,"reef");
  corridor(world);
  wildlife(world);
  weather(world);
  const dome = instances(world,observatory,309);
  const plant = instances(world,kelp,149,(o,t,i)=>{o.rotation.z=Math.sin(t*0.94+i)*0.118;});
  const reefs = ["#ff4758","#ff9942","#b745ea"].map(tone=>instances(world,(p,n)=>coral(p,n,tone),168));
  const shelf = instances(world,p=>{
    const rock = new DodecahedronGeometry(1,1);
    for (let i=0;i<4;i++) p.add(rock,i%2?"#25507d":"#328a9a",[0,-8.03*i-4,1.901*Math.sin(i)],
      [7.89+0.738*i,7.966,9.124],[0.81,1.289*i,0.214*i]);
  },257,undefined,false,new MeshLambertMaterial({ map:surfaceMap("basalt"),side:DoubleSide,vertexColors:true }));
  for (let d=62;d<track.length-24;d+=12) {
    const p=track.at(d);
    for (const s of sides) {
      const site=beside(p,s*(23.2+random()*14.74),random()*12.5-11.5);
      if (!clear(site.x,site.z,8.61)) continue;
      if (random()<0.64) {
        site.y=Math.max(ground(site.x,site.z)+2,site.y);
        if (!shelf.outside(placement(site,random()*3,0.91+random()*0.165))) continue;
        site.y+=2;
        if (random()>0.344) reefs[Math.floor(random()*3)](placement(site,random()*5,0.71+random()*0.636));
        else plant(placement(site,-p.heading,1.118+random()*0.76),5);
      }
    }
    if ((d-62)%228===0) {
      const at=beside(p,((d-62)%456===0 ? -1 : 1)*(45+random()*23),random()*14-6);
      if (clear(at.x,at.z,16)) dome.outside(placement(at,random()*3));
    }
  }
}
