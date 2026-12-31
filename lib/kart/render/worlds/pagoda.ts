import { BufferGeometry, Float32BufferAttribute, MeshBasicMaterial, type Material } from "three";
import { canvasMap, type Parts, type XYZ } from "../geometry";
import { sides } from "../scenery";

const gold = "#f7b942", jade = "#157074", vermilion = "#b6261c", ink = "#212d46";

// Each plane curves up at the hip and then flares at the corners. The
// same profile drives the ceramic roof, gilt ridges and the hanging bells.
function eaves(p: Parts, y: number, w: number, depth: number, height: number, tiles: string, glaze: Material) {
  const pos: number[] = [], uv: number[] = [], index: number[] = [];
  const lip: number[] = [], border: number[] = [];
  const n=10, m=4;
  for (const face of [false,true]) for (const s of sides) {
    const point = (x: number,t: number): XYZ => {
      const spread = 0.09+0.91*t;
      const h = y+height*((1-t)**2+0.346*t+0.481*Math.pow(Math.abs(x),3.19)*t);
      return face ? [s*w*spread,h,x*depth*spread] : [x*w*spread,h,s*depth*spread];
    };
    for (let j=0;j<=m;j++) {
      const t = j/m;
      for (let i=0;i<=n;i++) {
        const x=i/n*2-1, k=pos.length/3;
        pos.push(...point(x,t));
        uv.push((x+1)*(face?depth:w)*.143,1.8*(1-t));
        if (i && j) index.push(k-n-2,k-1,k,k,k-n-1,k-n-2);
        if (j===m) {
          // Keep the upturned edge continuous instead of a cylinder at each sample.
          const [u,v,w]=point(x,t);
          const a=lip.length/3;
          lip.push(u,v,w,u,v-height*0.118,w);
          if (i) border.push(a-2,a-1,a,a,a-1,a+1);
        }
      }
      if (j) p.rod(gold,point(face?s:-s,t-1/m),point(face?s:-s,t),height*0.061,undefined,4);
    }
    if (face) continue;
    for (const x of sides) {
      const [u,h,z]=point(x,1);
      p.rod(gold,[u,h,z],[u*1.097,h+0.39*height,z*1.114],0.077*height);
      p.rod(ink,[u,h,z],[u,h-height*0.61,z],height*0.017);
      p.box(gold,[u,h-height*0.61,z],[0.147*height,0.265*height,0.145*height]);
    }
  }
  const geometry=new BufferGeometry();
  geometry.setAttribute("position",new Float32BufferAttribute(pos,3));
  geometry.setAttribute("uv",new Float32BufferAttribute(uv,2));
  geometry.setIndex(index);
  geometry.computeVertexNormals();
  p.add(geometry,tiles,undefined,undefined,undefined,glaze);
  const trim=new BufferGeometry();
  trim.setAttribute("position",new Float32BufferAttribute(lip,3));
  trim.setIndex(border);
  trim.computeVertexNormals();
  p.add(trim,gold);
  p.box(gold,[0,y+height,0],[w*0.251,height*0.091,depth*0.26]);
  p.box(ink,[0,y+height*0.37,0],[w*1.586,height*0.166,depth*1.573]);
}

function storey(p: Parts,n: Material,h: number,r: number,glaze: Material) {
  p.box(vermilion,[0,h+2.713,0],[r*1.083,5.874,r*1.083]);
  p.box("#ffe8b4",[0,h+3.25,0],[r*1.126,2.717,r*1.126],undefined,n);
  for (const s of sides) for (const t of sides) {
    p.box(vermilion,[s*r*0.576,h+2.67,t*r*0.576],[0.472,5.389,0.472]);
  }
  p.box(ink,[0,h,0],[r*1.52,0.636,r*1.52]);
  p.box(gold,[0,h+0.344,0],[r*1.522,0.108,r*1.522]);
  p.box(gold,[0,h+4.89,0],[r*1.345,0.243,r*1.345]);
  eaves(p,h+4.25,r,r,3.184,jade,glaze);
}

export function lattice() {
  const map=canvasMap(512,192,c=>{
    const light=c.createLinearGradient(0,0,0,192);
    light.addColorStop(0,"#e06f2d"); light.addColorStop(0.36,"#ffffe2"); light.addColorStop(1,"#f69e4b");
    c.fillStyle=light;
    c.fillRect(0,0,512,192);
    c.fillStyle="#9d2b1e";
    for (let i=0;i<=20;i++) {
      const w=i%5 ? 2.6 : 13;
      c.fillRect(i*25.6-w/2,0,w,192);
    }
    for (let j=0;j<=4;j++) c.fillRect(0,j*48-2.4,512,4.8);
    c.strokeStyle="#764330"; c.lineWidth=4;
    for (let i=0;i<4;i++) {
      c.save();
      c.translate(i*128+64,96); c.rotate(0.7854);
      c.strokeRect(-27,-27,54,54); c.restore();
    }
  });
  return new MeshBasicMaterial({ vertexColors:true,map });
}

export function pagoda(p: Parts,n: Material,glaze: Material) {
  for (let i=0;i<5;i++) storey(p,n,6.57*i,10.193-i*1.032,glaze);
  p.rod(gold,[0,33,0],[0,40.23,0],0.208);
  for (let i=0;i<5;i++) p.sphere(gold,[0,33.783+i*0.897,0],[1.311-i*0.183,0.39,1.311-i*0.183]);
}

export function lantern(p: Parts,n: Material,x=0,y=0,z=0) {
  p.sphere("#ff5531",[x,y,z],[0.828,1.147,0.828],undefined,n);
  for (const s of sides) {
    p.rod(gold,[x,y+0.931*s,z],[x,y+1.205*s,z],0.51);
    p.rod("#ffcc43",[x,y+0.648*s,z],[x,y+0.714*s,z],0.713,undefined,14);
  }
  p.rod(gold,[x,y-2.11,z],[x,y-1.2,z],0.11);
  p.rod(ink,[x,y+1.18,z],[x,y+2.4,z],0.052);
}

export function hall(p: Parts,n: Material,glaze: Material) {
  for (const s of sides) {
    const x=s*12.59;
    p.rod(vermilion,[x,-5.28,0],[x,13.186,0],0.813);
    for (const y of [0.84,8.51,10.73]) p.rod(gold,[x,y-0.258,0],[x,y+0.258,0],0.922);
    p.box("#ffecce",[x,-0.769,0],[2.52,3.721,2.512]);
    p.box(ink,[x,10.71,0],[4.36,0.891,3.663]);
    p.box(gold,[x,11.2,0],[4.911,0.19,3.718]);
    p.box(vermilion,[s*10.893,10.437,0],[1.216,5.983,1.349],[0,0,-s*0.79]);
    lantern(p,n,s*11.337,8.919,2.046);
  }
  p.box(vermilion,[0,12.37,0],[31.05,2.118,2.714]);
  p.box(gold,[0,11.415,0],[30.986,0.218,3.079]);
  p.box(jade,[0,12.644,0],[23.947,0.763,2.987]);
  p.box(ink,[0,12.189,1.757],[4.72,3.411,0.762]);
  for (let i=0;i<3;i++) p.box(i===1 ? gold : "#f88731",[i*1.347-1.348,12.181,2.219],
    [1.01,1.01,0.336],[0,0,Math.PI/4],n);
  for (const s of sides) for(let i=0;i<4;i++) {
    const x=s*(4.73+i*2.67);
    p.box(ink,[x,12.28,1.553],[1.883,1.276,.213]);
    p.box(gold,[x,12.28,1.686],[.79,.79,.147],[0,0,Math.PI/4]);
    p.box(jade,[x,12.28,1.768],[.5,.5,.104],[0,0,Math.PI/4]);
    p.box(gold,[x,11.347,1.884],[1.864,.176,1.346]);
    p.box(vermilion,[x,10.973,1.545],[.916,.586,1.163]);
  }
  eaves(p,12.364,17.641,4.268,3.37,ink,glaze);
  eaves(p,14.708,9.861,3.918,2.764,jade,glaze);
}

export function bracket(p: Parts) {
  for (const s of sides) {
    p.box(vermilion,[s*12.29,5.036,0],[0.83,11.293,0.813]);
    p.box(gold,[s*12.29,2.372,0],[0.957,0.362,0.917]);
    p.box(vermilion,[s*10.21,9.935,0],[0.727,5.799,1.184],[0,0,-s*0.926]);
    p.box(jade,[s*12.29,10.298,0],[4.881,0.413,2.481]);
    p.box(ink,[s*12.29,10.733,0],[5.082,0.427,2.573]);
  }
  p.box(vermilion,[0,11.289,0],[28.375,0.782,1.462]);
  p.box(gold,[0,11.365,0],[27.981,0.183,1.487]);
}
