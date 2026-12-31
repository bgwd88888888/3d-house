import { AdditiveBlending, CylinderGeometry, Group, MeshBasicMaterial, PlaneGeometry, TorusGeometry } from "three";
import type { citySigns } from "./citySigns";
import { canvasMap, Parts } from "./geometry";
import { align } from "./road";
import { sides, type Scenery } from "./scenery";
import { crossingClear } from "./worlds/instances";

const pink = "#ff44c5", blue = "#29edff", carbon = "#161534";

function boulevard({ root, track, parts, neon }: Scenery, signs: ReturnType<typeof citySigns>) {
  const blocks = [0.027,0.082,0.139,0.183,0.234,0.318,0.452,0.51,0.65,0.754,0.797,0.845,0.948];
  for (const [block, at] of blocks.entries()) {
    for (let i = 0; i < 2 + block % 3; i++) {
      const d = track.length * at + i * 18;
      const s = (block + i) % 2 ? -1 : 1;
      if (track.nearFork(d,s) || track.nearFlight(d) || track.onBridge(d)) continue;
      const p = track.at(d);
      const { tint, face } = signs.posters[(block * 3 + i) % signs.posters.length];
      const w = 8.3 + (i+block) % 3, h = w * 1.5;
      const turn = -s * (.71 + .064*i);
      parts.root.copy(align(p, s*(p.width+6.5), h/2 + 2.4));
      if (track.nearBranch(parts.root.elements[12],parts.root.elements[14],8)) continue;
      parts.box(carbon, [0,0,0], [w+.64,h+.64,.82], [0,turn,0]);
      parts.add(face, "white", [.46*Math.sin(turn),0,.46*Math.cos(turn)], [w,h,1], [0,turn,0], signs.material);
      parts.box(carbon,[0,-h/2-4,0],[2.12,9,1.323]);
      for (const k of sides) {
        const edge = k * (w/2 + .25);
        parts.box(tint, [edge*Math.cos(turn),0,-edge*Math.sin(turn)], [.16,h+1.6,.95], [0,turn,0], neon);
        parts.box("#454071", [0,k*(h/2+.36),0], [w+1.1,.32,.98], [0,turn,0]);
      }
    }
  }
  parts.finish(root, false);
}

function halo({ root, track, neon, lit, animations }: Scenery, at: number, reverse: boolean) {
  if (!crossingClear(track, at * track.length)) return;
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

export function nightlife(world: Scenery, signs: ReturnType<typeof citySigns>) {
  boulevard(world, signs);
  halo(world,0.035,false);
  halo(world,0.194,true);
  halo(world,0.424,false);
  halo(world,0.689,true);
  halo(world,0.857,false);
}
