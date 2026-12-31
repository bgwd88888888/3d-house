import { ConeGeometry, CylinderGeometry, DodecahedronGeometry, DoubleSide, Matrix4, MeshLambertMaterial, type Material } from "three";
import { panel, shell } from "../coachwork";
import type { Parts, XYZ } from "../geometry";
import type { Scenery } from "../scenery";
import { tree } from "../mountains";
import { surfaceMap } from "../surfaceMap";
import { ocean } from "../water";
import { grazing } from "./grazing";
import { beside, instances, placement } from "./instances";
import { landform } from "./landform";
import { blossoms, door, felt } from "./pasture";
import { flock } from "./wildlife";

const blue = "#21689a", brick = "#b34323";

function yurt(p: Parts, wall: Material) {
  const band = new CylinderGeometry(1,1,1,24);
  p.add(new CylinderGeometry(4.858,5.163,3.418,24,1,true),"#90604a",[0,-1.686,0]);
  p.add(new CylinderGeometry(4.84,4.84,4.12,32,1,true),"white",[0,0.87,0],undefined,undefined,wall);
  p.add(new CylinderGeometry(1.06,5.09,2.55,24), "#fff4dd",[0,4.17,0]);
  p.add(band,blue,[0,5.364,0],[1.27,0.469,1.27]);
  p.add(new ConeGeometry(1.27,0.653,16),brick,[0,5.886,0]);
  p.add(band,blue,[0,0.135,0],[4.923,0.186,4.923]);
  p.add(band,brick,[0,2.931,0],[5.071,0.164,5.071]);
  for (let i=0;i<16;i++) {
    const a = i*Math.PI/8;
    const point = (r: number,y: number): XYZ => [r*Math.sin(a),y,r*Math.cos(a)];
    p.rod(blue,point(5.072,2.985),point(1.166,5.452),0.065);
    p.rod("#fcd263",point(5.08,2.762),point(5.08,2.995),.137,undefined,5);
  }
  p.box(blue,[0,0.94,4.86],[1.68,2.85,0.286]);
  p.box("#fad267",[0,1.154,5.017],[1.434,2.269,0.091]);
  door(p);
  p.box("#6b3a2a",[0,0,5.348],[2.269,0.292,0.977]);
}

function mill(world: Scenery, ground: (x: number,z: number) => number) {
  const { random } = world;
  const pole = instances(world,(p,n) => {
    p.add(new CylinderGeometry(0.832,1.771,49,12),"#fcf4e4",[0,20.5,0]);
    p.box("#f4eee7",[0,45,0],[2.837,2.498,5.81]);
    p.box("#ac3d25",[0,45.885,0],[2.912,0.713,5.961]);
    p.box("#ff3919",[0,46.478,-1.33],[0.507,0.454,0.502],undefined,n);
  },640);
  const blades = instances(world,(p,n) => {
    for (let i=0;i<3;i++) {
      p.root.makeRotationZ(i*Math.PI*2/3);
      p.rod("#cf4a33",[0,0,0],[0,3.669,0],0.432);
      shell(p,"#f9f6f0",[[0,-0.786,11.63,1.73,16.22],[0.315,-0.284,11.52,1.122,16.04]]);
      panel(p,"#fff6ee",[[-1.59,4.2,0.2],[-1.382,17.318,0.1],[1.202,24.42,0],[0.737,18.156,0.147],[0.2,3,0.14]]);
      panel(p,"#dc4935",[[0.087,21.051,0.037],[0.818,20.834,0.097],[1.202,24.42,0]]);
    }
    p.root.identity();
    p.sphere("#fffcdf",[0,0,0],[1.786,1.754,1.956]);
    p.sphere("#f24012",[0,0,1.726],[0.52,0.52,0.43],undefined,n);
  },640,(o,t,i)=>{ o.rotation.z=t*(0.446+(i%3)*0.085)+2.4*i; });
  for (let d=81;d<world.track.length;d+=594) {
    const s = random()<0.5 ? 1 : -1;
    for (let i=0;i<3;i++) {
      const p = world.track.at(d+71*i);
      const loc = beside(p,(68+random()*101)*s);
      loc.y = ground(loc.x,loc.z);
      if (loc.y<4 || !world.clear(loc.x,loc.z,22)) continue;
      const frame = placement(loc,-p.heading-s*0.41,0.988+random()*0.462);
      pole(frame);
      blades(frame.clone().multiply(new Matrix4().makeTranslation(0,45,3.53)));
    }
  }
}

export function grassland(world: Scenery) {
  const { track, random, clear } = world;
  const ground = landform(world,"meadow");
  ocean(world);
  mill(world,ground);
  flock(world,"#fffaf2","#3d3a4e",642,1.5,true);
  const embroidery = felt();
  const camp = instances(world,p=>yurt(p,embroidery),429,undefined,true);
  grazing(world,ground,camp.outside);
  const bloom = blossoms(world);
  const hill = instances(world,p=>{
    const rock = new DodecahedronGeometry();
    for (let j=0;j<6;j++) p.add(rock,["#78665e","#99755f","#ad8761"][j%3],[j*3-7,1.1,Math.sin(j)*3],
      [3+random()*3,1+random()*6,2+random()*4],[0.72,j,j*0.118]);
  },323);
  const grove = instances(world,p=>{
    for (let i=0;i<6;i++) {
      const x = 5*Math.sin(i*6.95), z = 5*Math.cos(i*1.58);
      tree({parts:p,random,id:world.id},x,-0.362,z,5.4+random()*6.3);
    }
  },434,undefined,true,new MeshLambertMaterial({vertexColors:true,side:DoubleSide,map:surfaceMap("woodland")}));
  for (let d=56;d<track.length-32;d+=4) {
    const p = track.at(d);
    const k = d/4, s = k%2 ? -1 : 1;
    const site = (offset: number, radius: number) => {
      const pos = beside(p,offset);
      pos.y = ground(pos.x,pos.z);
      return pos.y>5.28 && clear(pos.x,pos.z,radius) ? pos : undefined;
    };
    const spot = site(s*(16.2+random()*3.6),1.5);
    if (spot) bloom.outside(placement(spot,random()*5,1+random()*0.76),.4);
    if (!(k%7)) {
      const tree = site(s*(26+random()*136),8);
      if (tree && (p.y>81 || k%3 === 1)) grove.outside(placement(tree,random()*5,1+random()*0.92));
      else if (tree && k%4===0) hill.outside(placement(tree,random()*4,1.94));
    }
  }
}
