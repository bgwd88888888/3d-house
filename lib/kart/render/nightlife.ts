import { AdditiveBlending, CylinderGeometry, Group, MeshBasicMaterial, PlaneGeometry, TorusGeometry } from "three";
import { canvasMap, Parts } from "./geometry";
import { align } from "./road";
import { quad, sides, type Scenery } from "./scenery";

const pink = "#ff44c5", blue = "#29edff", carbon = "#161534";

function screen(cyan: boolean) {
  const map = canvasMap(512, 768, c => {
    const ice = cyan ? blue : pink;
    const accent = cyan ? pink : blue;
    const g = c.createLinearGradient(40,0,410,768);
    g.addColorStop(0, "#0b1644");
    g.addColorStop(0.72, cyan ? "#0c558d" : "#7f1874");
    g.addColorStop(1, "#26134d");
    c.fillStyle = g;
    c.fillRect(0,0,512,768);
    c.lineWidth = 7;
    c.strokeStyle = ice;
    c.strokeRect(9,9,494,750);
    c.font = "italic 900 54px Arial";
    c.textAlign = "center";
    c.fillStyle = "#f5fbff";
    c.fillText(cyan ? "HYPER  /  09" : "NEON  /  07", 256,89);
    c.strokeStyle = accent;
    c.lineWidth = 19;
    c.shadowBlur = 24;
    c.shadowColor = accent;
    c.beginPath();
    c.arc(256,341,174,0,Math.PI*2);
    c.stroke();
    c.fillStyle = "#180f37";
    c.strokeStyle = ice;
    c.lineJoin = "round";
    c.shadowColor = ice;
    const insignia = new Path2D("M95 163 209 252 303 252 417 163 388 326 411 380 256 477 101 380 124 326Z");
    c.fill(insignia);
    c.stroke(insignia);
    c.fillStyle = ice;
    c.fill(new Path2D("M143 315 232 347 214 377 165 355Z M369 315 280 347 298 377 347 355Z M221 399h70l-35 31Z"));
    c.shadowColor = accent;
    c.font = "italic 1000 84px Arial";
    c.fillStyle = "white";
    c.fillText(cyan ? "追 光" : "极 夜",256,636);
    c.shadowBlur = 0;
    for (let i = 0; i < 7; i++) {
      c.fillStyle = i%2 ? ice : accent;
      c.fillRect(93+i*48,682,37,6);
    }
    c.fillStyle = "#12082345";
    for (let i = 0; i < 768; i += 6) c.fillRect(0,i,512,2);
  });
  return new MeshBasicMaterial({ map, vertexColors: true });
}

function boulevard({ root, track, parts, neon }: Scenery) {
  const posters = [screen(false),screen(true)];
  for (const at of [0.027,0.082,0.139,0.183,0.234,0.318,0.452,0.51,0.65,0.754,0.797,0.845,0.948]) {
    for (let i = 0; i < 4; i++) {
      const p = track.at(track.length * at + i * 15);
      const s = i % 2 ? -1 : 1;
      parts.root.copy(align(p, s*(p.width+5.53), 9.64));
      const turn = -s*0.78;
      parts.box(carbon, [0,0,0], [10.72,15.85,0.85], [0,turn,0]);
      parts.add(quad, "white", [s*-0.33,0,0.343], [10.29,15.43,1], [0,turn,0], posters[i%2]);
      parts.box(carbon,[0,-10,0],[2.12,6,1.323]);
      for (const k of sides) {
        parts.box(i%2 ? blue : pink, [k*3.84,0,k*s*3.827], [0.192,18.77,0.192], undefined, neon);
      }
    }
  }
  parts.finish(root, false);
}

function halo({ root, track, neon, lit, animations }: Scenery, at: number, reverse: boolean) {
  const node = new Group();
  const p = track.at(at * track.length);
  node.applyMatrix4(align(p, 0, 19));
  const pillars = new Parts(lit);
  const hoops = new Parts(neon);
  const beam = new CylinderGeometry(1.1,1.88,32,8);
  for (const s of sides) {
    const x = s*(p.width+3.2);
    pillars.add(beam,carbon,[x,-6,0]);
    pillars.rod("#48468a",[x,3,0],[s*5.4,0,0],0.66);
    pillars.box(s>0 ? pink : blue,[x,-5,1.29],[0.283,26,0.338],undefined,neon);
    pillars.box(s>0 ? blue : pink,[x,9.99,0],[1.47,0.882,1.47],undefined,neon);
  }
  const ring = new TorusGeometry(7.4,0.218,5,64);
  hoops.add(ring,blue);
  hoops.add(ring,pink,undefined,[0.82,0.82,1]);
  for (let i=0; i<36; i++) {
    const angle = i*Math.PI/18;
    hoops.box(i%3 ? "#c4faff" : pink, [Math.cos(angle)*6.69,Math.sin(angle)*6.69,0],
      [i%3 ? 0.58 : 1.48,0.18,0.16],[0,0,angle]);
  }
  const stamp = new Parts(neon);
  stamp.box(pink,[-1.03,1.6,0.15],[1.776,6.47,0.41],[0,0,-0.62]);
  stamp.box(blue,[1.03,-1.6,0.15],[1.776,6.47,0.41],[0,0,-0.62]);
  stamp.box("#fff8ff",[0,0,0.51],[5.97,1.31,0.41],[0,0,0.22]);
  stamp.finish(node,false);
  const aura = canvasMap(128,128,c=>{
    const grad = c.createRadialGradient(64,64,0,64,64,64);
    grad.addColorStop(0,"#482afc59");
    grad.addColorStop(.62,"#ad23ff6e");
    grad.addColorStop(1,"#ad23ff00");
    c.fillStyle = grad;
    c.fillRect(0,0,128,128);
  });
  const glow = new MeshBasicMaterial({ map:aura, transparent:true, depthWrite:false,
    blending:AdditiveBlending, vertexColors:true });
  pillars.add(new PlaneGeometry(23,23), "white", [0,0,1.16], undefined, undefined, glow);
  pillars.finish(node,false);
  const dial = hoops.group();
  node.add(dial);
  root.add(node);
  animations.push(t=>{
    dial.rotation.z = t*(reverse ? -0.622 : 0.622);
    dial.rotation.y = Math.sin(t*1.37)*0.306;
  });
}

export function nightlife(world: Scenery) {
  boulevard(world);
  halo(world,0.035,false);
  halo(world,0.194,true);
  halo(world,0.424,false);
  halo(world,0.689,true);
  halo(world,0.857,false);
}
