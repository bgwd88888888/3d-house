import { CylinderGeometry, IcosahedronGeometry, OctahedronGeometry, type Material } from "three";
import type { Parts } from "../geometry";
import { sides, type Scenery } from "../scenery";
import { animatedFinish } from "./detail";
import { instances } from "./instances";
import { ribbon, type Rail } from "./ribbon";

// Give each strip its own width, centerline and twist. Mapping V by physical
// drop keeps the flow continuous through the lip, the fork and the plunge.
function stream(p: Parts, surface: Material, path: Rail[], seed: number) {
  const sheet=ribbon(path,2);
  const { position,uv }=sheet.attributes;
  for(let i=0;i<position.count;i++) {
    uv.setXY(i,position.getX(i)*.102+seed,.796+(position.getY(i)-.38*position.getZ(i))*.011);
  }
  p.add(sheet,"white",undefined,undefined,undefined,surface);
}

function lavaChutes(p: Parts, surface: Material) {
  stream(p,surface,[[0,14.9,-10,3.8,0],[0,15.13,-2,4.2,0],[.3,14.73,1,3.38,.036],
    [.86,11.6,2.3,2.4,-.071],[-.59,7.7,2.9,2.8,.11],[.62,5.36,3.2,1.62,.137],
    [1.07,1.78,3.61,.66,.25]],0);
  for (const s of sides) {
    stream(p,surface,[[.26*s,7.29,3.19,1.346,.027],[2.63*s,5.31,3.48,1.561,-.11*s],
      [4.518*s,1.291,4.02,1.237,-.22*s],[4.39*s,-4,4.65,1.388,.157*s],
      [3.67*s,-12,5.177,.883,.18],[4.57*s,-32,6.169,1.42,.16],[3.46*s,-61,8.33,.926,-.26]],.377*s);
    stream(p,surface,[[1.96*s,5.082,3.69,.611,0],[2.48*s,1.19,4.26,.641,.11],
      [1.38*s,-1.54,4.58,.494,.176],[-.24*s,-8.1,5.17,.377,.06],[1.82*s,-32,6.84,.254,.35]],s*.183);
  }
  const crust=new IcosahedronGeometry();
  for(let i=0;i<12;i++) {
    const x=Math.cos(i*1.934)*1.54,y=3.21-i*1.388;
    p.add(crust,i%3?"#281529":"#582231",[x,y,2.5],[1.19+i*.087,1.394,1.648],[.47,i,.173]);
  }
}

function cataract(p: Parts, surface: Material) {
  stream(p,surface,[[0,15.01,-10,4.53,0],[0,14.94,-1.57,4.61,0],[.03,14.51,.89,4.07,0],
    [.09,13.48,2.08,3.76,.041],[.28,9.42,3.18,3.29,-.064],[.34,2.61,3.66,3.84,.077],
    [0,-1.6,5.21,5,.01],[-.36,-18,5.92,4.176,.066],[-.39,-61,7.21,3.514,-.032]],0);
  for (const s of sides) {
    stream(p,surface,[[4.73*s,14.89,-4,1.586,.033],[4.38*s,14.22,1.334,1.265,-.066],
      [4.56*s,12.17,2.41,.978,.117],[4.16*s,6.31,3.684,.886,.19],[4.87*s,1.26,4.83,.783,.033],
      [5.14*s,-12,5.881,.719,.127],[4.961*s,-61,7.492,.522,.079]],s*.42);
  }
}

export function spillway(p: Parts, surface: Material, lava: boolean) {
  const stone=lava?"#321828":"#385447", crown=lava?"#542226":"#8baf4a";
  const cliff=new CylinderGeometry(.954,1,1,7);
  const chunk=new IcosahedronGeometry();
  p.add(cliff,stone,[0,-23.16,-5.07],[8.792,74.6,6.753]);
  for(const s of sides) {
    for(let j=0;j<5;j++) {
      const x=s*(6.973+Math.sin(j*2.3+s)*.984),y=11.55-j*8.714,z=-.48+j*.721;
      p.add(chunk,j%2?stone:lava?"#47233c":"#3c6c60",[x,y,z],[3.57,7.858,4.693],[.014,s*j,.173*s]);
      p.add(chunk,crown,[x,y+4.383,z+.41],[3.079,1.372,3.568],[.16,s*j,-.174*s]);
    }
  }
  if(lava) lavaChutes(p,surface);
  else cataract(p,surface);
}

export function impact(world: Scenery, lava: boolean) {
  if(matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  const small=matchMedia("(pointer: coarse)").matches;
  const spray=animatedFinish(world,lava?"embers":"spray",`
    float arc=fract(uv.x+clock*(.75+.28*uv.y)+phase);
    float lift=arc*(1.-arc);
    transformed.y+=lift*(${lava?"13.+21.*uv.y":"3.6+9.*uv.y"})-.59;
    transformed.z+=arc*(.76+uv.y*1.87);
    transformed.x+=sin(uv.x*37.)*arc*1.48;
    vColor.rgb*=.74+lift*4.;
  `);
  return instances(world,p=>{
    const drop=new OctahedronGeometry();
    const uv=drop.attributes.uv;
    for(let j=0;j<(small?18:31);j++) {
      const a=j*2.397,h=.5+.49*Math.cos(j*3.68);
      for(let i=0;i<uv.count;i++) uv.setXY(i,j*.432,h);
      const x=lava?(j%2?1:-1)*(3.45+Math.sin(a)*1.355):Math.sin(a)*4.63;
      const c=lava?(j%3?"#ff7518":"#fff648"):(j%3?"#c8ffff":"#83eaff");
      p.add(drop,c,[x,0,Math.cos(a)*.69],[.064+h*.104,.183+h*.239,.084],[.214,0,Math.sin(a)*.42]);
    }
  },small?74:116,undefined,false,spray);
}
