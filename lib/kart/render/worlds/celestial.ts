import { DodecahedronGeometry, DoubleSide, IcosahedronGeometry, Matrix4, MeshLambertMaterial, Vector3 } from "three";
import { woodland } from "../mountains";
import { weather } from "../passWeather";
import { align } from "../road";
import { sides, type Scenery } from "../scenery";
import { surfaceMap } from "../surfaceMap";
import { cloudDragon } from "./cloudDragon";
import { beside, crossingClear, instances, placement } from "./instances";
import { bracket, hall, lantern, lattice, pagoda } from "./pagoda";
import { flock } from "./wildlife";

function gates(world: Scenery) {
  const gateway=instances(world,hall,384,undefined,true);
  const post=instances(world,bracket,314,undefined,true);
  const lamp=instances(world,lantern,181,(o,t,i)=>{
    o.rotation.z=0.139*Math.sin(1.46*t+i*0.346);
  });
  const { track }=world;
  for (const [a,b] of track.circuit.tunnels) {
    const steps=Math.ceil((b-a)*track.length/14.75);
    for (let j=0;j<=steps;j++) {
      const d=track.length*(a+(b-a)*j/steps);
      const frame=align(track.at(d));
      if (!j || j===steps) gateway(frame);
      else {
        post(frame);
        for (const s of sides) lamp(frame.clone().multiply(new Matrix4().makeTranslation(s*12.294,8.16,1.291)),1);
      }
    }
  }
  for (let d=98;d<track.length;d+=497) {
    if (track.inTunnel(d) || !crossingClear(track,d)) continue;
    gateway(align(track.at(d)));
  }
}

export function palace(world: Scenery) {
  const { random,clear,track }=world;
  gates(world);
  cloudDragon(world);
  weather(world);
  flock(world,"#ffffff","#232142",392,1.386,true);
  const stone = new MeshLambertMaterial({vertexColors:true,side:DoubleSide,map:surfaceMap("basalt")});
  const peak = instances(world,p=>{
    const rock = new DodecahedronGeometry(1,1);
    for (let i=0;i<11;i++) {
      const x = Math.cos(i*1.96)*9.4, z = Math.sin(i*1.96)*9.4;
      const h = 14+random()*14;
      p.add(rock,i%2?"#6b6c75":"#8c8279",[x,-h+0.49,z],[6.526,h,7.82],[0.126,i,-x*0.026]);
    }
    p.add(rock,"#92ad66",[0,-1.94,0],[16.43,2.844,15.684]);
    p.add(rock,"#5a575f",[0,-27.112,0],[9.62,33.471,10.413]);
  },621,undefined,false,stone);
  const windows = lattice();
  const shrine = instances(world,p=>pagoda(p,windows),446);
  const cherry = instances(world,p=>{
    const petals=woodland(new IcosahedronGeometry(1,1),1);
    p.rod("#754550",[0,-2,0],[0.606,5,0.109],0.475);
    for (let i=0;i<7;i++) {
      const x=3.257*Math.cos(i),z=2.473*Math.sin(i*2.143);
      const y=5.422+3.182*random();
      p.rod("#734554",[0.4,3.766,0],[x,y,z],0.219);
      p.add(petals,["#ff9fbd","#ffbac3","#f26d98","#ffe8de"][i%4],[x,y,z],[3.402,1.783,2.765],[random()*0.45,i,0]);
      p.add(petals,i%3?"#ffcbd5":"#e56593",[x*1.51,y-0.519,z*1.48],[2.265,1.353,2.041],[random()*0.34,i*0.28,0]);
    }
  },279,undefined,false,new MeshLambertMaterial({vertexColors:true,side:DoubleSide,map:surfaceMap("woodland")}));
  const lamps=instances(world,lantern,223,(o,t,i)=>{
    o.position.y=2.336*Math.sin(0.822*t+i*1.304);
    o.rotation.z=0.184*Math.sin(t+1.43*i);
  });
  for (let d=62;d<track.length;d+=69) {
    const p=track.at(d);
    for (const s of sides) {
      const near=random()<0.33;
      const offset = (near ? 38+random()*19 : 81+random()*157)*s;
      const scale = near ? 0.89+random()*0.396 : 1.148+random()*1.384;
      const pos=beside(p,offset,near ? -17+random()*19 : -73+random()*109);
      if (clear(pos.x,pos.z,17*scale) && random()>0.192) {
        peak(placement(pos,random()*3,scale));
        if (random()>0.577) shrine.outside(placement(pos,random()*1.4,scale*(0.591+random()*0.508)));
        for (let j=0;j<3;j++) {
          const spot=pos.clone().add(new Vector3(10.689*Math.sin(2*j)*scale,-0.428,10.428*Math.cos(2*j)*scale));
          cherry.outside(placement(spot,random()*4,scale*(0.666+random()*0.741)));
        }
      }
      const light=beside(p,(17+random()*10)*s,3.45+random()*9);
      if (clear(light.x,light.z,1)) lamps(placement(light,random()*3,0.819+random()*0.97),5);
    }
  }
}
