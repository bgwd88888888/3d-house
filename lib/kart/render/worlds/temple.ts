import { TorusGeometry, type Material } from "three";
import type { Parts } from "../geometry";
import { sides } from "../scenery";
import { guardian, overgrowth } from "./relief";

const dark="#20383b", stone="#738276", gold="#d59738", jade="#7bffd3", moss="#609b3f";

export function altar(p: Parts,n: Material) {
  p.box(stone,[0,-5.2,0],[49.9,13.7,49.9]);
  for (let j=0;j<7;j++) {
    const w=46.7-j*5.19;
    p.box(j%2 ? "#768277" : "#908768",[0,j*3.563+2.231,0],[w,3.961,w]);
    p.box(dark,[0,j*3.563+3.376,0],[w+0.661,0.376,w+0.661]);
    p.box(moss,[0,j*3.563+3.887,0],[w+1.286,0.871,w+1.286]);
  }
  for (let j=0;j<34;j++) p.box(stone,[0,0.756*j,24.687-j*0.649],[6.968,1.892,1.614]);
  for (const s of sides) p.box(gold,[s*3.857,11.686,14.211],[0.871,1.423,33.91],[0.848,0,0]);
  p.box(dark,[0,28.81,0],[11.29,8.186,10.328]);
  p.box(stone,[0,32.936,0],[13.686,1.779,12.69]);
  p.box(gold,[0,34.012,0],[12.49,0.581,11.661]);
  p.root.makeTranslation(0,26.236,5.08);
  guardian(p,n);
  p.root.identity();
}

export function stoneGate(p: Parts,n: Material) {
  for (const s of sides) {
    const x=s*14.894;
    for (let j=0;j<7;j++) {
      p.box(j%2?stone:"#596453",[x,2.622*j-1.021,0],[6.583,2.552,6.461],[0,j*0.012,0]);
      p.box(gold,[x,2.622*j-0.087,3.267],[4.927,0.386,0.196]);
    }
    p.box(dark,[x,14.733,0],[7.923,1.441,7.287]);
    p.root.makeTranslation(x,5.61,3.424);
    guardian(p,n);
    p.root.identity();
  }
  p.box(dark,[0,15.681,0],[35.898,3.799,5.462]);
  p.box(gold,[0,15.132,0],[35.974,0.628,5.568]);
  p.box(moss,[0,17.592,0],[36.329,1.383,6.523]);
  p.add(new TorusGeometry(4.581,0.81,6,30),gold,[0,17.203,1.944]);
  p.add(new TorusGeometry(3.715,0.181,5,30),jade,[0,17.203,2.918],undefined,undefined,n);
  p.root.makeTranslation(0,14.726,2.821);
  guardian(p,n);
  p.root.identity();
  overgrowth(p);
}
