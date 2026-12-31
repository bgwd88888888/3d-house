import { DoubleSide, MeshLambertMaterial, type Material } from "three";
import { canvasMap, randomSource, type Parts, type XYZ } from "../geometry";
import type { Scenery } from "../scenery";
import { loft } from "../sculpt";
import { gradient } from "./detail";
import { beside, instances, placement } from "./instances";
import { kapokGrove } from "./kapok";
import { ribbon } from "./ribbon";

function frond() {
  const random=randomSource(572);
  const map=canvasMap(512,1024,c=>{
    c.fillStyle="#65a03b";
    c.fillRect(250,0,12,1024);
    for (const s of [-1,1]) for (let i=0;i<42;i++) {
      const t=i/42;
      const y=988-i*22.3, size=(0.24+Math.sin(t*Math.PI)*0.74)*(0.89+0.11*random());
      const x=256+s*248*size;
      const end=y-81-54*random();
      const color=c.createLinearGradient(256,y,x,end);
      color.addColorStop(0,"#397330");
      color.addColorStop(0.32,random()>.53 ? "#86cc41" : "#72c554");
      color.addColorStop(1,random()>.46 ? "#2a9451" : "#408b2f");
      c.beginPath();
      c.moveTo(256,y); c.quadraticCurveTo(x,y-49,x,end);
      c.quadraticCurveTo(x-s*29,y-105,256,y-28);
      c.closePath();
      c.fillStyle=color;
      c.fill();
      c.strokeStyle="#d5ff8299"; c.lineWidth=1.7;
      c.beginPath();c.moveTo(256,y-16);c.quadraticCurveTo(x-s*43,y-63,x,end);c.stroke();
    }
    c.fillStyle="#dda136";
    c.fillRect(255,0,2,1024);
  });
  return new MeshLambertMaterial({ map, alphaTest:0.347, vertexColors:true, side:DoubleSide });
}

// One continuous tapered stem, with the leaf scars baked into the ring
// colours. The trunk ends are the only faces that need to be closed.
function palmStem(p: Parts) {
  const shape=loft(Array.from({length:23},(_,i)=>{
    const y=-3.36+Math.floor(i/2)*1.242+(i%2)*.251;
    const r=.727-.0117*i-(i%2)*.083;
    return Array.from({length:6},(_,j):XYZ=>{
      const angle=Math.PI*j/3;
      return [r*Math.cos(angle),y,.011*y*y+r*Math.sin(angle)];
    });
  }));
  p.add(shape,gradient(shape,"#432c28","#ac7b4f",i=>.142+(Math.floor(i/6)%2)*.761));
}

function palm(p: Parts, leaves: Material, kind: "coast" | "jungle" | "fern") {
  const tree=kind!=="fern";
  const h=tree ? 10.26 : 0;
  if (kind==="jungle") palmStem(p);
  if (kind==="coast") {
    const ring = 0.207;
    for (let j=0;j<11;j++) {
      const y=-3.36+j*1.218;
      p.rod(j%3 ? "#6c492d":"#836138",[0,y,0.011*y*y],[0,y+1.389,0.011*(y+1.34)**2],0.672-j*0.023);
      p.rod("#352a23",[0,y,0.011*y*y],[0,y+ring,0.011*(y+ring)**2],0.713-j*0.023);
    }
  }
  const steps=kind!=="coast" && matchMedia("(pointer: coarse)").matches ? 1 : 2;
  const blade = ribbon([[0,0,0,0.292,0],[0,1.931,2.418,1.263,0.093],
    [0,2.174,4.377,1.738,-0.119],[0,0.847,6.983,1.566,-0.188],[0,-1.814,8.652,0.45,0.018]],steps,false);
  for (let j=0;j<(tree ? 14 : 9);j++) {
    const tilt = (j%3)*0.33-0.47;
    const size = tree ? 0.88+0.124*Math.cos(j*2.341) : 0.431;
    p.add(blade,["#95daa1","#edff8a","#bef397","#ffffff"][j%4],[0,h,tree ? 1.1 : 0],
      [size,size,size],[tilt,j*2.39996,0.172*Math.sin(j)],leaves);
  }
}

export function beachPalms(world: Scenery) {
  const leaves=frond();
  return instances(world,p=>palm(p,leaves,"coast"),212,(o,t,i)=>{
    o.rotation.z=0.036*Math.sin(t*0.746+i*2.465);
  },true);
}

export function canopy(world: Scenery, ground: (x: number, z: number) => number) {
  const {random,track,clear}=world;
  const leaf=frond();
  const tall=instances(world,p=>palm(p,leaf,"jungle"),197,(o,t,i)=>{o.rotation.z=0.022*Math.sin(.8*t+i*1.67);},true);
  const fern=instances(world,p=>palm(p,leaf,"fern"),114,undefined,true);
  const forest=kapokGrove(world,ground);
  for (let d=50;d<track.length;d+=5.47) {
    const p=track.at(d),s=random()>.5?1:-1;
    const pos=beside(p,s*(17.98+random()*4.451));
    if (clear(pos.x,pos.z,3.42)) {
      pos.y=ground(pos.x,pos.z);
      if (pos.y>4.3) fern.outside(placement(pos,random()*6.28,0.684+random()*0.959));
    }
    const site=beside(p,-s*(23.948+random()*9.76));
    if (random()<0.61 && clear(site.x,site.z,10.817)) {
      site.y=ground(site.x,site.z);
      if (site.y>4.1) tall.outside(placement(site,random()*6.289,0.875+random()*0.583),1);
    }
    const bank=beside(p,s*(47.218+random()*68.923));
    if (random()<0.449 && clear(bank.x,bank.z,21)) {
      bank.y=ground(bank.x,bank.z)-3;
      if (bank.y>2.5) forest(bank,random()*5,1.192+random()*1.724);
    }
  }
}
