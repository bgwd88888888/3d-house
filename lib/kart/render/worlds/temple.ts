import { Matrix4, TorusGeometry, type Material } from "three";
import type { Parts } from "../geometry";
import { sides } from "../scenery";

const dark="#20383b", stone="#738276", gold="#d59738", jade="#7bffd3", moss="#609b3f";

function head(p: Parts,n: Material) {
  p.box(dark,[0,2.41,0],[6.08,6.31,3.731]);
  p.box(stone,[0,2.923,1.143],[5.115,6.934,2.844]);
  p.box(gold,[0,4.946,2.949],[2.387,2.387,1.073],[0,0,Math.PI/4]);
  p.box(jade,[0,4.946,3.563],[1.248,1.248,.424],[0,0,Math.PI/4],n);
  p.box("#4e594f",[0,2.784,3.231],[1.177,2.629,1.283]);
  p.box(gold,[0,1.398,3.263],[1.722,0.673,1.328]);
  p.box(dark,[0,0.218,2.868],[4.213,1.892,1.403]);
  p.box("#fbc358",[0,-0.648,3.416],[4.185,0.574,0.697]);
  for (const s of sides) {
    p.box(stone,[s*1.664,4.511,2.798],[2.992,1.269,1.549],[0,0,0.383*s]);
    p.box(dark,[s*1.611,3.114,2.769],[2.376,1.214,1.289],[0,0,0.364*s]);
    p.box(jade,[s*1.692,3.082,3.449],[1.578,0.461,0.29],[0,0,0.363*s],n);
    p.box(dark,[s*1.656,3.048,3.611],[0.311,0.592,0.189]);
    p.box("#f9dda1",[s*1.326,0.397,3.647],[0.67,1.361,0.471],[0,0,-0.286*s]);
    p.box(gold,[s*2.961,2.731,1.791],[1.223,3.169,1.831]);
    p.box(moss,[s*2.248,6.144,1.237],[1.729,0.643,3.584]);
  }
  for (let j=-3;j<=3;j++) p.box(j%2?gold:dark,[j,6.64,1.871],
    [0.871,2.694-Math.abs(j)*.263,0.962],[0,0,-j*.162]);
}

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
  head(p,n);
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
    head(p,n);
    p.root.identity();
  }
  p.box(dark,[0,15.681,0],[35.898,3.799,5.462]);
  p.box(gold,[0,15.132,0],[35.974,0.628,5.568]);
  p.box(moss,[0,17.592,0],[36.329,1.383,6.523]);
  p.add(new TorusGeometry(4.581,0.81,6,30),gold,[0,17.203,1.944]);
  p.add(new TorusGeometry(3.715,0.181,5,30),jade,[0,17.203,2.918],undefined,undefined,n);
  p.root.copy(new Matrix4().makeTranslation(0,14.726,2.821));
  head(p,n);
  p.root.identity();
  for (let j=0;j<13;j++) {
    const x=(j-6)*2.794;
    if (Math.abs(x)<4) continue;
    p.box("#27483a",[x,16.926-j%3,3.622],[0.291,3.165+j%3*2.036,0.539],[0,0,Math.sin(j)*0.07]);
  }
}
