import { ConeGeometry, IcosahedronGeometry, TorusGeometry, type Material } from "three";
import { panel } from "../coachwork";
import type { Parts, XYZ } from "../geometry";
import { sides, type Scenery } from "../scenery";
import { loft } from "../sculpt";
import { beside, instances, placement } from "./instances";
import { dragonScales } from "./palaceArt";
import { ribbon } from "./ribbon";

const gold = "#f4bb44", teal = "#12998a", white = "#ffedad";

function crown(p: Parts, glow: Material) {
  p.sphere(teal,[0,0,0],[3.607,3.564,5.51]);
  p.sphere(white,[0,-2.124,-4.043],[2.791,1.171,4.076]);
  p.sphere(teal,[0,-0.5,-5.042],[2.873,1.307,3.473]);
  p.sphere(gold,[0,-0.093,-7.37],[2.63,1.473,1.814]);
  const fang=new ConeGeometry(1,1,7);
  const plume=ribbon([[0,0,0,.237,0],[.218,.729,.863,.608,.228],
    [.264,1.632,1.918,.413,-.112],[.448,1.446,3.397,.022,.348]],2,false);
  for (const s of sides) {
    p.add(fang,white,[2.134*s,-1.983,-6.229],[.333,1.31,.346],[.347,0,3.028*s]);
    p.add(fang,white,[1.957*s,-1.826,-4.88],[.261,1.063,.266],[-.014,0,3.122*s]);
    for (let i=0;i<5;i++) {
      const h=3.161-.212*i;
      p.add(plume,i%2?"#e45429":gold,[s*(1.427+.522*i),h,-3.911+.823*i],
        [.986,1.023,1.544],[.173,.316*s,-.16*s]);
    }
    p.sphere("#66172a",[1.496*s,0.864,-8.174],[0.684,0.409,0.523]);
    p.sphere("#182644",[2.433*s,1.046,-2.776],[1.298,1.159,1.617]);
    p.sphere("#fff3a7",[3.218*s,1.313,-3.481],[0.672,0.476,0.836],undefined,glow);
    p.sphere("#e9542d",[3.718*s,1.363,-3.633],[0.199,0.356,0.454]);
    p.sphere("#4b1c22",[3.881*s,1.368,-3.739],[.116,.297,.139]);
    p.sphere("#ffffff",[3.967*s,1.535,-3.765],[.075,.071,.078],undefined,glow);
    p.rod(gold,[s*1.77,1.727,-4.021],[s*3.973,2.96,0.36],0.562);
    for (let j=0;j<6;j++) {
      const z = j*0.969-2.124;
      const h = 1.14-j*0.773;
      panel(p,j%2 ? gold : "#f77532",[[s*1.89,h,z-2.81],[s*1.81,h+2.73,z-1],
        [s*(6.91-j*0.41),h+3-j*0.91,z+5.738],[s*3.36,h-0.49,z+1.94]]);
    }
    let a: XYZ = [s*1.892,1.68,0.78];
    for (let j=0;j<4;j++) {
      const b: XYZ = [s*(3.19+j*0.921),4.04+1.416*j,j*3.128];
      p.rod(gold,a,b,0.732-j*0.145);
      if (j>0) p.rod(white,b,[b[0]+0.347*s,b[1]+2.67,b[2]-0.586],0.327-j*0.061);
      a=b;
    }
    a=[s*1.452,0.441,-7.428];
    for (let i=0;i<19;i++) {
      const b: XYZ = [s*(2.16+0.627*i),-0.221-2.941*Math.sin(i*0.401),-7.974+i*0.814];
      p.rod(white,a,b,0.264-i*0.011,glow,5);
      a=b;
    }
  }
  for (const s of sides) p.add(new TorusGeometry(2.112,.067,4,24),gold,[0,0,-13.2],undefined,[.752,s*.765,.57]);
  p.sphere("#ffc649",[0,0,-13.2],[1.54,1.54,1.54],undefined,glow);
}

function body(p: Parts,n: Material,scales: Material) {
  const fin = new ConeGeometry(1,1,6);
  const jewel = new IcosahedronGeometry();
  const rings = [];
  for (let i=0;i<85;i++) {
    const t=i/84,z=t*102;
    const x=Math.sin(t*11)*t*14;
    const y=Math.sin(t*15)*(4+t*6);
    const r=2.626*(1-t**2)+0.097;
    rings.push(Array.from({length:14},(_,j): XYZ=>{
      const a=j*Math.PI/7;
      return [x+r*Math.sin(a),y+r*Math.cos(a),z];
    }));
    if (i%2===0) {
      p.add(fin,i%4 ? "#ff7829" : gold,[x,y+1.116*r,z],[r*0.53,r*1.366,r*0.53],[0.641,0,0]);
      for (const s of sides) p.add(jewel,white,[x+s*r*0.958,y-0.164*r,z],[0.16*r,0.213*r,0.47*r],[0.581,0,0],i%8 ? undefined : n);
    }
    if (i % 5===0) p.rod(gold,[x,y,z-0.118],[x,y,z+0.224],r*1.093);
    if (i===17||i===44) for (const s of sides) {
      const elbow: XYZ=[x+s*5.68,y-2.189,z+2.147];
      const foot: XYZ=[x+s*6.81,y-6.087,z-1.298];
      p.rod(teal,[x,y,z],elbow,1.212);
      p.rod(teal,elbow,foot,0.828);
      for (let k=0;k<3;k++) p.rod(gold,foot,[foot[0]+(k-1)*1.197,foot[1]-1.62,foot[2]-1.915],0.311);
    }
  }
  const skin=loft(rings);
  const uv=skin.attributes.uv;
  // Mirror across the spine so a UV seam cannot smear the entire last strip.
  for(let i=0;i<uv.count;i++) {
    const u=uv.getX(i);
    uv.setXY(i,Math.min(u,1-u)*2,uv.getY(i)*11);
  }
  p.add(skin,"white",undefined,undefined,undefined,scales);
  const throat=rings.map(ring=>[ring[6],ring[7],ring[8]].map(([x,y,z]):XYZ=>[x,y-.081,z]));
  for (let j=1;j<throat.length;j++) {
    const a=throat[j-1], b=throat[j];
    for(let i=0;i<2;i++) panel(p,j%3?white:gold,[a[i],a[i+1],b[i+1],b[i]]);
  }
  crown(p,n);
}

export function cloudDragon(world: Scenery) {
  const scales=dragonScales();
  const fly = instances(world,(p,n)=>body(p,n,scales),423,(o,t,i)=>{
    const a=t*0.244+i*1.693;
    o.position.set(4.88*Math.cos(a),4.86*Math.sin(a),17.42*Math.sin(a));
    o.rotation.set(-0.058*Math.cos(a),0.085*Math.sin(a*1.3),0.108*Math.cos(a),"YXZ");
  });
  for (const [i,d] of [157,1536,3036,5146,6994,8847,10636].entries()) {
    const p = world.track.at(d);
    const s=i%2 ? 1 : -1;
    fly(placement(beside(p,s*29,21.3),-p.heading+s*1.399,1.016),28);
  }
}
