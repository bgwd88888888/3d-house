import { DoubleSide, MeshLambertMaterial, type Material } from "three";
import { panel } from "../coachwork";
import { canvasMap, type Parts } from "../geometry";
import { sides } from "../scenery";
import { gradient, profile } from "./detail";

// Embossed seams and fasteners share one small paint mask across the airframes,
// outer station, solar rigs and the magnet rings. The layout survives mipmaps.
export function plating() {
  const map=canvasMap(256,256,c=>{
    c.fillStyle="#e1e8ef"; c.fillRect(0,0,256,256);
    function sheet(x: number,y: number,w: number,h: number) {
      const g=c.createLinearGradient(x,y,x+w*.23,y+h);
      g.addColorStop(0,"#e7efff"); g.addColorStop(.34,"#fafaff"); g.addColorStop(1,"#a7b6cb");
      c.fillStyle="#2b4163"; c.fillRect(x,y,w,h);
      c.fillStyle="#ffffff"; c.fillRect(x+2,y+2,w-4,h-4);
      c.fillStyle=g; c.fillRect(x+4,y+4,w-6,h-6);
      for (const u of [x+9,x+w-9]) for (const v of [y+9,y+h-9]) {
        c.fillStyle="#fff"; c.beginPath(); c.arc(u,v+1,3.4,0,Math.PI*2); c.fill();
        c.fillStyle="#35405b"; c.beginPath(); c.arc(u,v,3,0,Math.PI*2); c.fill();
        c.fillStyle="#a9b9c6"; c.fillRect(u-1,v-2,2,3);
      }
    }
    sheet(3,3,170,147); sheet(3,150,170,103); sheet(173,3,80,250);
    c.fillStyle="#2d4460"; c.fillRect(28,26,82,56);
    for(let i=0;i<6;i++){
      c.fillStyle="#bfcadc"; c.fillRect(28,28+i*9,82,4);
      c.fillStyle="#768ba6"; c.fillRect(28,32+i*9,82,2);
    }
    c.strokeStyle="#8b97ac"; c.lineWidth=2;
    c.strokeRect(28,102,116,22); c.strokeRect(193,31,41,193);
    c.fillStyle="#6d789a";
    for(let j=0;j<5;j++) c.fillRect(41+19*j,108,9,9);
    c.fillStyle="#465879";
    for(let i=0;i<8;i++) {
      const y=i*21+42;
      c.beginPath(); c.moveTo(197,y+15); c.lineTo(230,y); c.lineTo(230,y+9); c.lineTo(197,y+24); c.fill();
    }
    c.fillStyle="#4b5871"; c.fillRect(20,181,130,7); c.fillRect(20,196,86,4);
    c.fillStyle="#ffffff"; c.fillRect(20,205,86,3);
  });
  return new MeshLambertMaterial({map,side:DoubleSide,vertexColors:true});
}

export function shuttle(p: Parts,n: Material) {
  const body=profile([[-6.867,0,0,.637,.261],[-4.021,0,.074,2.868,1.251],
    [-1.428,0,.23,3.851,2.917],[2.29,0,.282,4.678,3.412],[4.416,0,.171,3.781,2.374]],12);
  p.add(body,gradient(body,"#596894","#f4fdff",i=>body.attributes.position.getY(i)*.417+.522));
  const cockpit=profile([[-5.121,0,.379,.613,.21],[-1.618,0,1.366,2.549,1.319],[.977,0,1.303,2.821,1.316]],10);
  p.add(cockpit,gradient(cockpit,"#17163e","#5198c6",i=>cockpit.attributes.normal.getY(i)*.89));
  const pod=profile([[.48,0,0,1.131,1.131],[.87,0,0,1.753,1.753],[4.088,0,0,1.823,1.823],
    [4.477,0,0,1.421,1.421],[5.714,0,0,1.71,1.71]],10,1);
  const plume=profile([[5.68,0,0,1.134,1.134],[6.173,0,0,1.39,1.39],[7.71,0,0,.393,.393],
    [10.741,0,0,.032,.032]],7,1);
  const fuel=gradient(plume,"#eeffff","#716dff",i=>plume.attributes.uv.getY(i));
  for(const s of sides) {
    const x=s*3.627;
    panel(p,"#cec8f8",[[s*1.28,.098,-3.638],[s*8.532,.79,4.156],[s*2.129,-.29,3.101]]);
    panel(p,"#695fff",[[s*1.316,.276,-3.636],[s*5.597,.704,1.186],[s*2.215,.162,1.111]]);
    panel(p,"#63619f",[[s*1.091,1.213,-.418],[s*2.657,4.511,4.959],[s*1.476,.708,4.363]]);
    panel(p,"#fca930",[[s*2.334,3.916,3.976],[s*2.657,4.511,4.959],[s*2.368,3.58,4.824]]);
    p.add(pod,"#7688af",[x,.223,0]);
    p.rod("#17214b",[x,.223,.27],[x,.223,.56],.562);
    p.rod("#343657",[x,.223,4.188],[x,.223,4.844],.864);
    p.rod("#4dedff",[x,.223,4.499],[x,.223,4.698],.905,n);
    p.add(plume,fuel,[x,.223,0],undefined,undefined,n);
    p.rod("#c688ff",[s*1.445,.178,-3.412],[s*8.536,.814,4.189],.092,n);
    p.box("#ffab42",[s*8.252,.833,3.991],[.38,.184,1.46],[0,s*.31,0],n);
    for(let k=0;k<4;k++) {
      const z=-1.134+k*.96;
      p.box("#18284c",[s*(1.965+k*.113),.351,z],[.182,.649,.717],[0,s*.134,0]);
      p.box("#a2eeff",[s*(2.027+k*.113),.412,z],[.132,.317,.577],[0,s*.134,0],n);
    }
  }
}
