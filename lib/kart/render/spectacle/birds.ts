import type { Material } from "three";
import { panel, shell } from "../coachwork";
import type { Parts } from "../geometry";
import { sides } from "../scenery";
import { ribbon } from "../worlds/ribbon";
import type { Batch } from "./batch";
import { ease } from "./timing";

const amber = "#ffb63b", pearl = "#fff4dc";

function plumage(p: Parts, n: Material, fire: boolean) {
  const coat = fire ? "#f33523" : "#734333";
  shell(p, coat, [[-4,0,.26,.31,.38],[-1,0,0,2.26,2],[1.42,0,0,2.19,2.21],[2.64,0,.56,1.02,1.33]]);
  p.sphere(fire ? "#ff9232" : pearl, [0,.65,2.21], [.82,.93,1.23]);
  shell(p, amber, [[2.94,0,.58,.84,.64],[3.61,0,.33,.5,.57],[3.85,0,.01,.19,.53]]);
  for (const s of sides) {
    p.sphere("#291625",[s*.551,.79,3],[.148,.21,.16]);
    p.rod(coat,[s*.78,1.22,2.27],[s*.44,.91,3.31],.102);
    p.rod(amber,[s*.66,-.68,-.13],[s*.49,-1.19,-1.76],.135);
    if (fire) {
      panel(p,amber,[[s*.12,1,2.84],[s*.56,1.51,1.71],[s*1.54,3,.195],[s*.83,1.36,1]],n);
      p.rod(amber,[s*.3,-.71,1.44],[s*.21,.44,2.99],.21,n);
    }
  }
  for (let i=-3; i<=3; i++) {
    const t = i/3;
    const length = fire ? 22-6*Math.abs(t) : 6;
    const width = fire ? 7 : 2;
    const spread = t*width;
    p.add(ribbon([
      [0,0,-2,.49,0],[spread*.41,.72,-length*.59,.72,.3*t],
      [spread,.07,-length*.86,.52,-t*.6],[spread*1.1,fire ? 3 : .1,-length,.03,0],
    ],3,false), fire ? (i%2 ? "#ff3d19" : "#ffd562") : pearl, undefined, undefined, undefined, fire ? n : undefined);
  }
}

function wing(p: Parts, n: Material, s: number, fire: boolean) {
  const base = fire ? "#e71f29" : "#754337";
  const tip = fire ? "#ffb923" : "#39202b";
  panel(p,base,[[0,.02,1.12],[s*4,.57,2.16],[s*8,.86,1.22],[s*9,.74,-.42],[s*2,.3,-1.43],[0,0,-1.92]]);
  for (let i=0;i<13;i++) {
    const u = i/12, x = 1+7.43*u;
    const start = 1.13+.67*Math.sin(u*3.14);
    const reach = x+u*u*(fire ? 6.6 : 4.45);
    const end = -5.38+5*u*u;
    p.add(ribbon([
      [s*x,.67*u,start,.49,.23*s],[s*(x+.41),.61*u,0,.87,.26*s],
      [s*(reach-.71),.47*u,end+.43,.75-.41*u,.51*s],[s*reach,.27*u,end,.011,0],
    ],2,false), i%2 ? tip : base,undefined,undefined,undefined, fire && i%2 ? n : undefined);
    panel(p,fire ? "#ffd171" : "#be9254", [[s*(x-.53),.08+u*.67,start],[s*(x+.48),.08+u*.67,start-.27],
      [s*(x+.78),-.14+u*.67,start-2.33]],fire ? n : undefined);
  }
}

function flight(batch: Batch, fire: boolean) {
  // Body and primaries pivot separately around the shoulders. The lead
  // bird levels out above the road before the wings lift into the climb.
  for (const s of [0, ...sides]) {
    batch(1, 2, (p,n) => s ? wing(p,n,s,fire) : plumage(p,n,fire), (o,{phase,time},i) => {
      const flank = i===0 ? 0 : i===1 ? 1 : -1;
      const pull = ease((phase-.52)*3.5);
      const entry = 1-ease((phase-.12)*2.42);
      const beat = Math.sin(time*(fire ? 3.4 : 4.1)+i*2.1);
      const x = fire ? 4.1*Math.sin((phase-.49)*6) : 26*entry-21*pull;
      o.position.set(x+flank*18, 14.4+entry*9+pull*24+beat*.45+Math.abs(flank)*4,
        (phase-.53)*87-Math.abs(flank)*15);
      const bank = fire ? -.16+.24*pull : .29*entry-.39*pull;
      o.rotation.set((entry-pull)*.41, fire ? .32 : -.43, bank);
      if (s) o.rotateZ(s*(.16+beat*(fire ? .49 : .28)+pull*.37));
      o.scale.setScalar(i ? .59 : 1);
    });
  }
}

export function eagle(batch: Batch) {
  flight(batch,false);
}

export function phoenix(batch: Batch) {
  flight(batch,true);
}
