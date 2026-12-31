import { DoubleSide, IcosahedronGeometry, MeshLambertMaterial, RepeatWrapping } from "three";
import { canvasMap, randomSource } from "../geometry";
import type { Scenery } from "../scenery";
import { gradient } from "./detail";
import { instances } from "./instances";

export function glazedTiles() {
  const map=canvasMap(256,128,c=>{
    c.fillStyle="#3c4558"; c.fillRect(0,0,256,128);
    for (let x=-32;x<=256;x+=32) {
      const glaze=c.createLinearGradient(x,0,x+32,0);
      for(const [i,tone] of ["#62728a","#e8fff9","#9fb8bd","#748089","#c3d3cd","#ffffff","#809eaf"].entries()) {
        glaze.addColorStop([0,.08,.17,.24,.61,.84,1][i],tone);
      }
      for(let y=-32;y<=128;y+=32) {
        c.fillStyle=glaze;
        c.beginPath(); c.moveTo(x,y); c.lineTo(x+32,y);
        c.lineTo(x+32,y+28); c.quadraticCurveTo(x+18,y+36,x,y+28); c.fill();
        c.strokeStyle="#263747"; c.lineWidth=3;
        c.beginPath(); c.moveTo(x,y+27); c.quadraticCurveTo(x+17,y+35,x+32,y+27); c.stroke();
        c.strokeStyle="#d5fff2"; c.lineWidth=1.5;
        c.beginPath(); c.moveTo(x,y+25); c.quadraticCurveTo(x+17,y+33,x+32,y+25); c.stroke();
      }
    }
  });
  map.wrapS=map.wrapT=RepeatWrapping;
  return new MeshLambertMaterial({map,vertexColors:true,side:DoubleSide});
}

function petals() {
  const rng=randomSource(8048);
  const map=canvasMap(512,256,c=>{
    c.fillStyle="#ae586d"; c.fillRect(0,0,512,256);
    for(let i=0;i<824;i++) {
      const x=rng()*512,y=rng()*256,r=3+8*rng();
      c.save(); c.translate(x,y); c.rotate(rng()*6.28);
      c.fillStyle=["#eb9caf","#ffded4","#fff5ee","#fdb2bc","#ffd1db"][i%5];
      for(let j=0;j<5;j++) {
        c.rotate(Math.PI*.4); c.beginPath(); c.ellipse(0,r*.65,r*.51,r*.76,0,0,Math.PI*2); c.fill();
      }
      c.fillStyle="#eb7855"; c.beginPath(); c.arc(0,0,r*.38,0,Math.PI*2); c.fill();
      c.restore();
    }
  });
  return new MeshLambertMaterial({map,vertexColors:true,side:DoubleSide});
}

export function floweringTrees(world: Scenery) {
  const flower=petals();
  const branches=matchMedia("(pointer: coarse)").matches?5:7;
  return instances(world,p=>{
    const cloud=new IcosahedronGeometry(1,1), bud=new IcosahedronGeometry(1);
    const a=gradient(cloud,"#b74761","#fff7eb",i=>cloud.attributes.position.getY(i)*.56+.55);
    const b=gradient(cloud,"#bd4777","#ffb1bf",i=>cloud.attributes.position.getY(i)*.5+.5);
    const bark="#572e3f";
    p.rod(bark,[0,-2,0],[-.37,2.83,.34],.58);
    p.rod(bark,[-.37,2.63,.34],[.58,5.16,.23],.412);
    for(let i=0;i<7;i++) {
      // Consume the same authored variation on mobile so subsequent islands
      // and the lamp placement don't change when the canopy is simplified.
      const y=5.422+3.182*world.random(), tilt=world.random()*.45, roll=world.random()*.34;
      if (i>=branches) continue;
      const x=3.257*Math.cos(i),z=2.473*Math.sin(i*2.143);
      p.rod(bark,[.11,3.786,.3],[x*.82,y-1.1,z*.72],.244,undefined,5);
      p.rod("#864e4a",[x*.82,y-1.1,z*.72],[x*1.54,y-.65,z*1.58],.137,undefined,4);
      p.add(cloud,i%3?a:b,[x,y,z],[2.92,1.797,2.519],[tilt,i,0],flower);
      for (let k=0;k<3;k++) {
        const u=1.72-k*.19;
        p.add(bud,k?"#ffe9e9":"#fc93ae",[x*u,y-1.087+.87*k,z*u],[1.641,1.186,1.832],[roll,k,i],flower);
      }
    }
  },254);
}

export function dragonScales() {
  const map=canvasMap(256,256,c=>{
    c.fillStyle="#073f54"; c.fillRect(0,0,256,256);
    for(let j=8;j>=-1;j--) for(let i=-1;i<9;i++) {
      const x=32*i+(j%2)*16, y=j*32;
      const scale=c.createLinearGradient(x,y,x,y+42);
      scale.addColorStop(0,"#0b445a"); scale.addColorStop(.54,"#068d8b"); scale.addColorStop(1,"#70e7bd");
      c.fillStyle=scale; c.strokeStyle="#efc06e"; c.lineWidth=2.1;
      c.beginPath(); c.moveTo(x-16,y); c.lineTo(x+16,y); c.lineTo(x+16,y+23);
      c.quadraticCurveTo(x+14,y+34,x,y+42); c.quadraticCurveTo(x-14,y+34,x-16,y+23);
      c.closePath(); c.fill(); c.stroke();
    }
  });
  map.wrapT=RepeatWrapping;
  return new MeshLambertMaterial({map,vertexColors:true,side:DoubleSide});
}
