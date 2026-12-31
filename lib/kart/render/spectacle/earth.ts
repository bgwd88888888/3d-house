import { DodecahedronGeometry, IcosahedronGeometry, TorusGeometry } from "three";
import { shell } from "../coachwork";
import { stone as sandstone } from "../rockyShoulder";
import { sides } from "../scenery";
import { stoneGate } from "../worlds/temple";
import type { Batch } from "./batch";
import { ease } from "./timing";

const sign = (i: number) => i%2 ? -1 : 1;

export function collapse(batch: Batch) {
  const boulder = new DodecahedronGeometry();
  batch(10, 8, p => {
    // Layered sandstone. The dark underside gives the blocks depth against
    // the dust when the upper course breaks open.
    const core = sandstone(717, "#5b2630", "#d46839");
    const ledge = sandstone(301, "#9e4527", "#ffb665");
    const crown = sandstone(86, "#aa4328", "#f3964d");
    p.add(core.shape, core.colors, [0,-.61,0], [3.38,2.29,3.47], [0,.35,0]);
    p.add(ledge.shape, ledge.colors, [.21,1.13,0], [3.87,1.24,3.9], [.07,.35,.11]);
    p.add(crown.shape, crown.colors, [-.18,2.46,.1], [2.9,1.15,2.81], [.04,.45,.12]);
  }, (o,{phase},i) => {
    const side = sign(i), k = Math.floor(i%10/2), upper = i>=10;
    const t = Math.max(0, (phase-.33-.032*k-(upper ? .081 : 0))*2.91);
    const x = 3.4+k*6.13+t*(31-k*4);
    o.position.set(side*x, 19-k*1.37+(upper ? 6 : 0)+3*t-19*t*t, (upper ? -7 : 0)+2*Math.sin(i*3.7)+t*4);
    o.rotation.set(.163*i+t, .39*i, side*(-.21-t*2.35));
  });
  batch(44, 32, p => p.add(boulder, "#ffb555"), (o,{phase},i) => {
    const t = Math.max(0,phase-.29-(i%11)*.017)*2.6;
    o.position.set(sign(i)*(3+i%9+t*(20+i%19)), 16+5*Math.sin(i)**2+11*t-24*t*t, 5*Math.cos(i)+14*t);
    o.rotation.set(i+6*t,i-4*t,t+i*1.23);
    o.scale.setScalar(.001+ease(t*6)*(.35+i%8*.139));
  },{ sparse:true, tint:i=>i%3 ? "#ffd098" : "#d37842" });
}

export function eruption(batch: Batch) {
  const stone = new IcosahedronGeometry(1);
  batch(34, 30, (p,n) => {
    p.add(stone,"#ff5a1e",[0,0,0],[1,1,1],undefined,n);
    for (let j=0;j<5;j++) {
      const a = j*Math.PI*.4;
      p.add(stone,"#482034",[.63*Math.cos(a),.63*Math.sin(a),0],[.51,.31,.94],[0,.3,a]);
    }
    shell(p,"#ff6515",[[0,0,0,1.3,1.3],[3,0,0,.54,.52],[8,0,0,.015,.015]],n);
    shell(p,"#ffdc56",[[.1,0,0,1.5,1.46],[1.2,0,0,1,1],[4,0,0,.026,.03]],n);
  }, (o,{phase},i) => {
    const side = sign(i);
    const t = (phase-.08-((i*17)%37)*.006)*1.68;
    const h = 16+i%10;
    const span = 33+i%11;
    // Tangent-aligned tails follow ballistic arcs with both ends beyond
    // the shoulders. The two plumes travel at different depths.
    o.position.set(side*(1-2*t)*span, 1+4*h*t*(1-t), side*5+Math.sin(i*6.73)*7);
    o.rotation.set(Math.atan2(4*h*(1-2*t),2*span), side*Math.PI/2, i*2+5*t);
    o.scale.setScalar(.001+(.31+(i%5)*.198)*ease(t*7)*ease((1-t)*7));
  },{sparse:true});
}

export function temple(batch: Batch) {
  batch(1, 0, stoneGate, () => {});
  const jade = "#80ffbf", gold = "#ebac45";
  for (const s of sides) {
    batch(1, 0, (p,n) => {
      p.box("#31423d", [s*5.3,9,0], [10.59,9.93,1.67]);
      for (let row=0;row<4;row++) {
        p.box(row%2 ? "#4d625b":"#65776f",[s*5.35,5.42+2.44*row,.78],[10.57,2.28,.91]);
        for (let j=0;j<4;j++) p.box(gold,[s*(1.35+j*2.59),5.42+2.44*row,1.27],[1.39,1.39,.27],[0,0,.785]);
      }
      p.add(new TorusGeometry(3.33,.6,6,20,Math.PI),gold,[0,9,1.49],undefined,[0,0,-s*Math.PI/2]);
      p.add(new TorusGeometry(2.31,.25,6,20,Math.PI),jade,[0,9,1.49],undefined,[0,0,-s*Math.PI/2],n);
      p.box(jade,[s*10.3,9,1.46],[.32,9.94,.23],undefined,n);
    }, (o,{phase}) => {
      const open = ease((phase-.212)*3.62);
      o.position.set(s*(1.2+10.6*open),.56*open,5);
      o.rotation.z = s*open*.238;
    });
  }
  batch(1, 2, (p,n) => {
    for (let i=0;i<20;i++) {
      const a=i*Math.PI/10;
      p.box(i%2 ? jade : gold,[14*Math.cos(a),14*Math.sin(a),0],[1.17,1.17,1.17],[0,0,.785+a],n);
    }
  },(o,{phase,time},i)=>{
    o.position.set(0,1.6,-12-i*12);
    o.rotation.z = time*.28+phase*1.37+i*.785;
    o.scale.setScalar(.95+i*.12);
  });
}
