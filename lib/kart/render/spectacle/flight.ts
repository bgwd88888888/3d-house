import { TorusGeometry, type Material } from "three";
import { panel, shell } from "../coachwork";
import type { Parts } from "../geometry";
import { sides } from "../scenery";
import type { Batch, Motion } from "./batch";
import { ease } from "./timing";

const dark = "#203050", ivory = "#f3fbff", ice = "#54faff", gold = "#ffbd43";
const slot = (i: number) => Math.ceil(i / 2) * (i % 2 ? -1 : 1);

function jet(p: Parts, n: Material) {
  shell(p, ivory, [[-6,0,0,.08,.08],[-3,0,0,1.54,1.42],[0,0,0,1.87,1.86],[5,0,.16,1.14,1.05]]);
  shell(p, dark, [[-4,0,.31,.24,.12],[-1.4,0,.84,1.18,1.45],[1.8,0,.81,.44,.31]]);
  for (const s of sides) {
    panel(p, ivory, [[0,0,-2.7],[s*6,.21,2],[s*6,.24,3.1],[0,0,2.3]]);
    panel(p, "#ed3222", [[s*4.4,.21,.7],[s*6.1,.23,1.94],[s*6.1,.23,3.16],[s*4.4,.21,2.96]]);
    panel(p, dark, [[0,.49,2.2],[s*1.61,2.28,5.1],[s*1.74,2.28,6.04],[0,.26,5.17]]);
    p.rod(gold, [s*1.54,2.28,5], [s*1.72,2.28,6.17], .13, n);
  }
  p.rod(dark, [0,.16,4.31], [0,.16,5.47], .613);
  p.rod("#ffe7ad", [0,.16,5.48], [0,.16,6.34], .435, n);
  shell(p, "#fe9248", [[5.76,0,.16,.62,.62],[9.2,0,.16,.07,.07]], n);
}

export function flyover(batch: Batch) {
  // Pilots split from a tight V into opposing banks as they pass overhead.
  const colors = ["#fff0db", "#ff3648", "#0997ff", "#ffbb26", "#3feaba"];
  const bank: Motion = (o,{phase,time},i) => {
    const rank = slot(i), split = ease((phase-.34)*2.48);
    o.position.set(rank*(10+22*split), 13.3+Math.abs(rank)*2.6+split**2*18, (phase-.51)*133-Math.abs(rank)*10);
    o.rotation.set(.07+.33*split, Math.PI+rank*split*.29, rank*(.14+.42*split)+.08*Math.sin(time*2));
  };
  batch(3, 2, jet, bank);
  batch(3, 2, (p,n) => {
    shell(p, ivory, [[8,0,.16,.35,.35],[17,0,.4,1.14,1.12],[36,0,1.84,1.7,1.52],[60,0,4.3,.12,.13]], n);
  }, bank, { tint:i=>colors[i] });
}

export function hologram(batch: Batch) {
  // A drone matrix folds into two rows of neon chevrons, then dissolves
  // into offset scan lines. Leave the middle of the roadway open.
  batch(22, 22, (p,n) => {
    p.box(ice,[0,0,0],[1.14,2.87,.53],undefined,n);
    p.box(ivory,[0,-1.32,.3],[1.1,.22,.09],undefined,n);
    p.box("#4166df",[0,0,-2.41],[.31,1.7,4.49],undefined,n);
  }, (o,{phase,time},i) => {
    const j = i%22, s = j%2 ? -1 : 1, row = Math.floor(i/22), col = j>>1;
    const scatter = 1-ease((phase-.08-col*.009)*4.3)+ease((phase-.54+col*.005)*3.7);
    const spin = scatter*4.8 + time*1.8 + i*3.3;
    o.position.set(s*(1+col*1.52+scatter*(8+6*Math.sin(spin))),
      11.6+col*.64+row*4.3+scatter*(5+3.7*Math.cos(spin)), row*3.7-scatter*col*2.1);
    o.rotation.set(0, scatter*2.5, s*(.51+scatter*2));
    o.scale.y = 1+.1*Math.sin(time*4+col);
  }, { tint:i => i<22 ? ivory : "#ff43af" });
  batch(2, 2, (p,n) => {
    for (let i=0;i<20;i++) p.add(new TorusGeometry(19,.31,4,4,.23),
      i%2 ? ice : "#ff5cd7",[0,0,0],undefined,[0,0,i*Math.PI/10],n);
  }, (o,{phase,time},i) => {
    o.position.set(0,1.5,-34+i*17+phase*35);
    o.rotation.z = time*(i%2 ? -1 : 1)*.82;
    o.scale.setScalar(1+.2*i);
  });
}

function carrier(p: Parts,n: Material) {
  const silver = "#9eafe2";
  shell(p, dark, [[-26,0,0,1,.6],[-7,0,0,9,4],[10,0,0,12,6],[17,0,0,7,4]]);
  shell(p, silver, [[-23,0,.57,.23,.31],[-2,0,1,9,2.1],[12,0,1.7,7,3.3]]);
  for (const s of sides) {
    panel(p,silver,[[0,1,-14],[s*23,1,9],[s*22,-1,15],[0,0,11]]);
    panel(p,dark,[[s*5,1.27,-7],[s*20,1.22,9],[s*6,1.71,4]]);
    for (let i=0;i<3;i++) {
      const x = s*(6+i*7);
      shell(p, i===1 ? silver : dark, [[-10+i*6,x,0,1,.8],[3+i*2,x,0,4,4.3],[14,x,0,3.87,3.41]]);
      p.rod(ice,[x,0,14],[x,0,15.8],1.48,n);
      shell(p,"#5f6fff",[[15,x,0,2.57,2.57],[41-i*4,x,0,.1,.1]],n);
      p.rod(ice,[x,-1.94,4+i*2],[x,-1.8,12],.13,n);
    }
    for (let j=0;j<12;j++) p.box(j%3 ? ivory : gold,[s*4.31,-1.31,j*1.3-5],[.69,.28,.74],undefined,n);
  }
}

export function fleet(batch: Batch) {
  batch(1, 2, carrier, (o,{phase},i) => {
    const turn = ease((phase-.42)*2.41);
    o.position.set(32*(phase-.49)+slot(i)*26, 17+i*2.7+turn*33, -47+phase*102-i*15);
    o.rotation.set(.08+turn*.59, Math.PI+.27+slot(i)*.23, -.13-turn*.6);
    o.scale.setScalar(.001+(i ? .36 : 1)*ease((phase-.18)*5));
  });
  batch(3, 3, (p,n) => {
    p.add(new TorusGeometry(1,.031,5,52), ivory, undefined, undefined, undefined,n);
    for (let j=0;j<16;j++) p.add(new TorusGeometry(.918,.029,4,5,.26),ice,undefined,undefined,[0,0,j*Math.PI/8],n);
  }, (o,{phase,time},i) => {
    o.position.set(-6,18,-34-i*5);
    o.rotation.z = time*(i%2 ? -.62 : .62);
    o.scale.setScalar(.01+(13+i*1.74)*ease((phase-.06)*5)*(1-ease((phase-.43)*4.7)));
  }, { tint:i=>i%2? "#be76ff" : ivory });
}
