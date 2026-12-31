import { DoubleSide, MeshBasicMaterial, OctahedronGeometry, SphereGeometry, TorusGeometry } from "three";
import { panel, shell } from "../coachwork";
import { sides } from "../scenery";
import { ribbon } from "../worlds/ribbon";
import type { Batch } from "./batch";
import { ease } from "./timing";

function translucent(opacity: number) {
  return new MeshBasicMaterial({ vertexColors:true, side:DoubleSide, transparent:true, opacity, depthWrite:false, forceSinglePass:true });
}

export function koi(batch: Batch) {
  const scale = new TorusGeometry(.77,.105,4,10,Math.PI);
  batch(5, 4, (p,n) => {
    shell(p,"#ffc997",[[-5,0,0,.38,.53],[-2,0,0,1.69,2.4],[1.6,0,0,2.31,3.15],[4.4,0,0,1.7,2.42]]);
    p.add(new TorusGeometry(1,.17,5,20),"#ffce4d",[0,0,4.43],[.87,1.26,1],undefined,n);
    for (const s of sides) {
      p.sphere("#fff9db",[s*.94,.39,2.82],[.21,.73,.78]);
      p.sphere("#231328",[s*1.1,.44,2.95],[.13,.41,.43]);
      panel(p,"#ff6e3b",[[s*.98,.26,1.65],[s*2.33,.68,-1.33],[s*.78,-.38,-.34]]);
      panel(p,"#ff6829",[[0,.47*s,-3.68],[0,2.31*s,-7.84],[0,0,-6.33]]);
      for (let j=0;j<4;j++) {
        const x = s*(1.15-j*.115);
        p.add(scale,"#e14e2f",[x,0,1.32-j*.987],undefined,[0,s*Math.PI/2,Math.PI],n);
      }
    }
  }, (o,{phase,time},i) => {
    const wave = time*2+i*1.4;
    const crossing = ease((phase-.18)*1.68);
    o.position.set((i%3-1)*14+34*(crossing-.5), 14+3.6*Math.floor(i/3)+Math.sin(wave)*1.36+9*crossing**3,
      -12*Math.floor(i/3)+4*Math.sin(i*.69));
    o.rotation.set(.19*Math.cos(wave),1.36+.21*Math.sin(wave),.19*Math.cos(wave*.68));
    o.scale.setScalar(i%3===1 ? 1.21 : .93);
  }, { tint:i=>["#ff525b","#fff4d7","#70c2ff","#ffca31","#fd82c3"][i%5] });
}

export function iceBloom(batch: Batch) {
  const facet = new OctahedronGeometry();
  const curtain = ribbon([
    [0,2,-59,.1,1.6],[-5,-4,-41,4,1.1],[3,4,-24,5.7,1.4],[0,-3,-8,3,1.5],
    [-2,3,12,4.2,1.27],[6,-2,30,5.4,1.2],[0,6,53,.1,1.56],
  ], 6, false);
  batch(3, 2, p => p.add(curtain,"white"), (o,{time,phase},i) => {
    o.position.set(Math.sin(time+i)*9, 21.5+i*2.1+ease((phase-.56)*4)*14, -33-i*3.5);
    o.rotation.y = Math.PI/2+.21*Math.sin(time*.79+i);
    o.scale.y = .84+.17*Math.cos(time*1.71+i);
  },{ material:translucent(.45), tint:i=>i%2 ? "#8040ff" : "#52ffd8" });
  batch(6, 6, (p,n) => {
    p.add(facet,"#4feefa",[0,5.68,0],[.9,5.68,1.12],undefined,n);
    p.add(facet,"#264bad",[0,5.69,.28],[.45,5.26,1.02]);
    for (const s of sides) for (let j=0;j<2;j++) {
      p.add(facet,"#f6ffff",[s*1.52,5.2+3*j,0],[.59,2.57,.64],[0,0,-s*.785],n);
      p.add(facet,"#43baff",[s*1.52,5.2+3*j,.35],[.28,2.47,.38],[0,0,-s*.785]);
    }
  },(o,{phase,time},i)=>{
    const a = i*Math.PI/3+(i>=6 ? -.53-time*.45 : time*.21);
    const release = ease((phase-.52)*3.1);
    o.position.set(-Math.sin(a)*release*27,20+release*(19+18*Math.cos(a)),-8-i*.16);
    o.rotation.set(release*2+i*.019,0,a);
    o.scale.setScalar(.01+ease((phase-.12)*3.18)*(i>=6 ? .69 : 1));
  });
  batch(34, 28, (p,n)=>p.add(facet,"#9bffff",undefined,[.28,1.96,.43],undefined,n),
    (o,{phase,time},i)=>{
      const a = time*.42+i*2.4;
      const r = 8+(i%8)*.89+ease((phase-.5)*3.5)*18;
      o.position.set(Math.sin(a)*r,20+Math.cos(a)*r*.63+Math.max(0,r-14),-5+8*Math.sin(4*i));
      o.rotation.set(0,a,-a);
    }, { sparse:true, tint:i=>i%3 ? "#9eeaff" : "#ffa2fa" });
}

export function fireworks(batch: Batch) {
  const spark = new OctahedronGeometry();
  const centers = [0,-15,15,-7,7];
  const delays = [.36,.29,.41,.48,.27];
  batch(147, 98, (p,n) => {
    p.add(spark,"#fffddd",[0,0,0],[.22,.22,.42],undefined,n);
    shell(p,"#ffca55",[[0,0,0,.26,.26],[1,0,0,.2,.2],[3.7,0,0,.016,.02]],n);
  }, (o,{phase,encore},i) => {
    const group = i%(encore ? 5 : 3);
    const x = centers[group];
    const t = (phase-delays[group])*3.23;
    const angle = i*2.39996;
    const depth = ((i*13)%43)/21-1;
    const radius = Math.sqrt(1-depth*depth);
    const vx = radius*Math.cos(angle), vy = radius*Math.sin(angle);
    const r = 16*(1-Math.exp(-Math.max(0,t)*1.63));
    const y = 22+(group%2)*4;
    const ascent = ease(t*2+1);
    o.position.set(x+vx*r,12+(y-12)*ascent+vy*r-5*Math.max(0,t)**2, -3-group*4+depth*r);
    o.rotation.set(Math.asin(vy),Math.atan2(-vx,-depth),0);
    const power = t<0 ? (i===group ? ascent : 0) : 1-ease((t-.48)*2.72);
    o.scale.setScalar(.001+power*(.95+.22*Math.sin(i+t*15)));
  }, { sparse:true, tint:i=>["#ffee95","#ff8c43","#fe68cc","#fffbde","#61faff"][i%5] });
}

export function jellyfish(batch: Batch) {
  const pearl = new OctahedronGeometry();
  batch(4, 5, (p,n) => {
    p.add(new SphereGeometry(1,20,8,0,Math.PI*2,0,1.81),"#79bcff",[0,0,0],[5.4,4.1,5.4]);
    p.add(new TorusGeometry(5.21,.17,5,24),"#59fcff",[0,-.92,0],undefined,[Math.PI/2,0,0],n);
    p.sphere("#ff8ff7",[0,1,0],[2.51,1.74,2.51],undefined,n);
    for (let j=0;j<12;j++) {
      const a = j*Math.PI/6;
      const x = Math.sin(a), z = Math.cos(a);
      p.add(pearl,"#e1fbff",[x*5,.24,z*5],[.32,.47,.32],undefined,n);
      const h = 6+(j%4)*.97;
      p.add(ribbon([
        [x*3.43,-.34,z*3.43,.283,a],[x*3.67,-2,z*3.67,.176,a+.48],
        [x*2.94,-h*.53,z*2.94,.315,a],[x*3.16+.88,-h*.84,z*3.16,.138,a-.49],
        [x*2.86+.43,-h,z*2.86,.047,a],
      ]),j%2 ? "#47ebf9" : "#ff9ef5",undefined,undefined,undefined,n);
    }
  }, (o,{phase,time},i) => {
    const side = i%2 ? 1 : -1, beat = Math.sin(time*2.46+i*1.69);
    const size = i===0 ? 1.39 : .62+i%4*.17;
    o.position.set(i===0 ? 3*Math.sin(time) : side*(7+(i%5)*4.11),
      15+5*size+beat+ease((phase-.4)*2.14)*14, i===0 ? -3 : i*.87-9*(i%4));
    o.rotation.set(.086*Math.cos(time+i),time*.36+i,.11*beat);
    o.scale.set(size*(1-.094*beat),size*(.93+.11*beat),size*(1-.094*beat));
  }, { material:translucent(.51) });
}
