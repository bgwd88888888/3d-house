import { CylinderGeometry, DoubleSide, IcosahedronGeometry, MeshLambertMaterial, Vector3 } from "three";
import { panel } from "../coachwork";
import type { Parts, XYZ } from "../geometry";
import { woodland } from "../mountains";
import { sides, type Scenery } from "../scenery";
import { surfaceMap } from "../surfaceMap";
import { gradient } from "./detail";
import { instances, placement } from "./instances";
import { ribbon } from "./ribbon";

function kapok(p: Parts) {
  const trunk=woodland(new CylinderGeometry(.61,1.152,18,6,1,true),0);
  p.add(trunk,gradient(trunk,"#39202b","#9a6842",i=>trunk.attributes.uv.getY(i)*3.5),[0,1,0]);
  const canopy=woodland(new IcosahedronGeometry(),1);
  const leaves=gradient(canopy,"#245644","#b2d849",i=>canopy.attributes.position.getY(i)*.53+.47);
  p.add(canopy,leaves,[.427,13.82,.7],[5.681,4.18,5.047],[.267,1.651,.228]);
  for(const s of sides) {
    const y=10.86+1.473*s;
    const z=1.951*s;
    p.rod("#73402e",[0,5.84,0],[s*4.36,y,z],.478,undefined,3);
    p.add(canopy,leaves,[4.167*s,y,z],[4.873,3.615,5.172],[.278,s*.467,.26*s]);
    p.add(canopy,s<0?"#73ae49":"#40863f",[1.82*s,y-1.113,-1.928*s],[3.79,2.967,3.264],[.294,s,.318]);

    const x=5.3*s;
    const vine=ribbon([[x,y-1,z,.154,0],[x+.44,y-3.68,z+.42,.131,.67],[x-.17,y-5.25,z,.107,0],
      [x+.63*s,y-7.68,z-.21,.028,.77]],1);
    p.add(vine,"#759641");
    for (let j=0;j<7;j++) {
      const u=1.446*s*Math.cos(j*2.31)+x,v=y-.792-j*.533,w=z+Math.sin(j*3.652)*2.021;
      const tip: XYZ=[u+s*(1.235+j*.124),v-.412,w+Math.cos(j)];
      const root: XYZ=[s*3.76,y-1.417,z];
      panel(p,j%3?"#a6cc4a":"#72ba65",[root,[u,v+.288,w-.551],tip,[u,v-.353,w+.66]]);
    }
  }
}

export function kapokGrove(world: Scenery, ground: (x: number,z: number)=>number) {
  const bark=new MeshLambertMaterial({vertexColors:true,side:DoubleSide,map:surfaceMap("woodland")});
  const plant=instances(world,kapok,295,undefined,false,bark);
  const trunk=new Vector3();
  // Each trunk needs its own terrain sample on the steep sides of the ravine.
  // The grove still shares a draw, but culling now follows individual crowns.
  return (bank: Vector3,yaw: number,size: number)=>{
    const frame=placement(bank,yaw,size);
    for (let j=0;j<4;j++) {
      trunk.set(8.1*Math.cos(j*1.571),0,8*Math.sin(j*1.571)).applyMatrix4(frame);
      trunk.y=ground(trunk.x,trunk.z);
      if(trunk.y<5.07) continue;
      plant.outside(placement(trunk,yaw+j*2.399,size*(.691+j*.092)));
    }
  };
}
