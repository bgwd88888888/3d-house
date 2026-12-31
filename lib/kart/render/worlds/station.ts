import { MeshBasicMaterial, TorusGeometry, type Material } from "three";
import { canvasMap, type Parts } from "../geometry";
import { sides } from "../scenery";

const graphite = "#252d57", titanium = "#c8ddf1", ion = "#64fbff", violet = "#bc6aff";

export function photovoltaic() {
  const map = canvasMap(1024,512,c=>{
    const g=c.createLinearGradient(0,0,896,512);
    g.addColorStop(0,"#194f97"); g.addColorStop(.31,"#244880"); g.addColorStop(.43,"#605ec8");
    g.addColorStop(.56,"#373484"); g.addColorStop(1,"#121339");
    c.fillStyle=g;
    c.fillRect(0,0,1024,512);
    c.strokeStyle="#92c0f1";
    c.lineWidth=3;
    for(let y=0;y<8;y++) for(let x=0;x<16;x++) c.strokeRect(x*64,y*64,64,64);
    c.fillStyle="#79b1ff33";
    for(let i=0;i<128;i++) c.fillRect(i*8,0,1,512);
  });
  return new MeshBasicMaterial({map});
}

export function satellite(p: Parts,n: Material,panel: Material) {
  p.rod(titanium,[0,-7.256,0],[0,8.153,0],2.267);
  p.rod(graphite,[0,-4.629,0],[0,5.343,0],2.622);
  p.rod(ion,[0,3.212,0],[0,3.916,0],2.638,n);
  p.rod(ion,[0,-3.082,0],[0,-2.389,0],2.638,n);
  p.rod("#eaac44",[0,6,0],[0,12.836,0],0.267);
  p.sphere(titanium,[0,12.313,0],[2.914,1.143,2.914]);
  p.sphere(violet,[0,12.664,0],[1.024,1.146,0.961],undefined,n);
  for (const s of sides) {
    p.rod(titanium,[0,0,0],[s*20,0,0],0.768);
    for (let j=0;j<2;j++) {
      const x=s*(10.428+j*12.267);
      p.box(graphite,[x,0,0],[12.266,14.524,0.877]);
      p.box("#ffffff",[x,0,0],[11.686,13.585,0.968],undefined,panel);
      p.box("#fbad26",[x,0,0],[11.683,0.234,1.012]);
    }
  }
}

export function habitat(p: Parts,n: Material) {
  const outer = new TorusGeometry(36,3.868,8,64);
  p.add(outer,graphite);
  for (const [i,r] of [30.722,33.173,38.974,41.726].entries()) {
    p.add(new TorusGeometry(r,i%2 ? 0.554 : 0.217,4,60),i%2 ? ion : violet,[0,0,i%2?0.17:0.94],undefined,undefined,n);
  }
  p.rod(titanium,[0,0,-12],[0,0,11],6.128);
  p.rod(graphite,[0,0,-9],[0,0,7],8.389);
  p.rod(violet,[0,0,11],[0,0,12.293],5.114,n);
  p.rod(graphite,[0,0,12],[0,0,15.139],4.117);
  for (const s of sides) {
    p.add(new TorusGeometry(6.73,.68,6,32),titanium,[0,0,s*9.092]);
    p.add(new TorusGeometry(4.62,.201,4,32),ion,[0,0,s*12.113],undefined,undefined,n);
    p.rod(graphite,[0,0,11.418*s],[0,0,16.136*s],3.625);
    p.rod(violet,[0,0,16.119*s],[0,0,16.287*s],2.729,n);
  }
  for (let j=0;j<24;j++) {
    p.root.makeRotationZ(j*Math.PI/12);
    if (j%4===0) {
      p.box(titanium,[0,20,0],[4.291,29,2.937]);
      p.box(graphite,[0,19,1.59],[2.819,24,1.169]);
      p.box(violet,[0,19,2.324],[0.662,24,0.782],undefined,n);
      for (const s of sides) {
        p.box(graphite,[s*2.975,24,0],[0.831,19,2.547],[0,0,-s*0.328]);
        p.rod("#e89831",[s*1.777,10,-1.482],[s*1.777,31,-1.482],.38,undefined,5);
      }
      p.box(titanium,[0,37,0],[3.161,12.882,6.981]);
      p.box("#ff9346",[0,42.613,0],[3.238,.82,7.051],undefined,n);
    }
    p.box(j%3 ? titanium : "#6781af",[0,36,0],[8.469,7.586,9.416]);
    p.box(graphite,[0,36,-0.007],[7.942,5.143,9.671]);
    for (let k=-2;k<=2;k++) {
      p.box(k%3 ? ion : "#ffeaa2",[k*1.41,35.496,4.952],[0.999,0.72,0.174],undefined,n);
    }
    p.box(j%3 ? violet:ion,[0,35.63,-4.943],[5.956,.529,.24],undefined,n);
    p.box(j%6 ? ion : violet,[0,37.724,4.834],[6.321,0.663,0.212],undefined,n);
  }
}

export function accelerator(p: Parts,n: Material) {
  for (const [i,r] of [16.936,18.12,19.734].entries()) {
    p.add(new TorusGeometry(r,i===1 ? 1.383 : 0.229,6,46),i===0?ion:i===1?graphite:violet,[0,0,0],undefined,undefined,i===1?undefined:n);
  }
  for (let j=0;j<16;j++) {
    p.root.makeRotationZ(j*Math.PI/8);
    p.box(titanium,[0,18.856,0],[3.951,4.744,3.389]);
    p.box(graphite,[0,18.856,0],[3.223,4.752,3.465]);
    p.box(j%2?ion:violet,[0,18.992,1.821],[1.237,2.924,0.264],undefined,n);
  }
}
