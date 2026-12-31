import { IcosahedronGeometry, Vector3 } from "three";
import { panel, shell } from "../coachwork";
import type { Parts, XYZ } from "../geometry";
import { sides, type Scenery } from "../scenery";
import { gradient, profile } from "./detail";
import { beside, instances, placement } from "./instances";

function flight(body: Parts, color: string, tips: string, longNeck: boolean) {
  shell(body,color,[[-0.48,0,0,0.18,0.13],[-0.25,0,0,0.36,0.36],[0.22,0,0,0.44,0.29],[0.63,0,0.08,0.084,0.051]]);
  const neck = longNeck ? -1.34 : -0.49;
  if (longNeck) body.rod(color,[0,0,-0.32],[0,0.147,neck],0.079);
  body.sphere(color,[0,0.115,neck],[0.121,0.142,0.177]);
  body.rod("#e89228",[0,0.106,neck-0.093],[0,0.081,neck-(longNeck?0.75:0.34)],0.046);
  for (const s of sides) {
    panel(body,color,[[0,0,-0.23],[s*0.899,0.466,-0.32],[s*1.416,0.484,0.129],[s*0.712,0.211,0.525],[0,0,0.274]]);
    for (let i=0;i<5;i++) panel(body,i < 3 ? tips : color,[[s*0.91,0.408,-0.31+i*0.099],
      [s*(2.16-i*0.239),0.285-i*0.05,0.219+i*0.171],[s*0.573,0.227,0.488]]);
    panel(body,tips,[[0,0,0.222],[s*0.232,0.124,longNeck ? 0.921 : 0.781],[-s*0.025,0.114,0.73]]);
    if (longNeck) body.rod("#362c34",[s*0.063,0,0.15],[s*0.094,-0.014,1.377],0.028);
  }
}

export function flock(world: Scenery, color: string, tips: string, spacing: number, size = 1, crane = false) {
  const place = instances(world,p => flight(p,color,tips,crane), 397,(pose,t,i) => {
    const a = t*0.206 + Math.floor(i/5)*2.3;
    pose.position.set(27*Math.cos(a),3*Math.cos(a*3+i)+1.38*Math.sin(i+t*1.4),27*Math.sin(a));
    pose.rotation.set(0.077*Math.cos(t*0.7+i),Math.PI-a,0.243,"YXZ");
    pose.scale.y = 0.79 + Math.cos(i+t*3.7)*0.394;
  });
  for (let d=97;d<world.track.length;d+=spacing) {
    const a = world.track.at(d);
    const center = beside(a,(world.random()-.5)*73,21+world.random()*12);
    for (let i=0;i<5;i++) {
      const p = center.clone().add(new Vector3(6*i-9,i*1.63,Math.abs(3-i)*5));
      if (world.clear(p.x,p.z,0) || !world.track.inTunnel(d)) place(placement(p,-a.heading,size*(1+0.26*world.random())),33);
    }
  }
}

export function mustang(body: Parts, coat: string) {
  const mane = "#302330";
  const barrel=profile([[-1.196,0,1.463,0.201,0.382],[-0.862,0,1.407,0.861,1.062],[-0.156,0,1.321,0.918,0.959],
    [0.534,0,1.425,0.913,0.984],[0.81,0,1.41,0.778,0.992],[1.026,0,1.381,0.429,0.57]],10);
  body.add(barrel,gradient(barrel,"#513127",coat,i=>(barrel.attributes.position.getY(i)-.86)*1.53));
  body.add(profile([[-1.512,0,2.179,0.272,0.342],[-1.264,0,2.061,0.417,0.622],[-0.956,0,1.756,0.536,1.094],[-0.592,0,1.689,0.684,0.529]],10),coat);
  body.sphere(coat,[0,2.143,-1.57],[0.249,0.304,0.546],[0.55,0,0]);
  body.sphere(mane,[0,1.946,-1.941],[0.164,0.137,0.184]);
  body.rod(mane,[0,2.388,-1.251],[0,1.929,-0.657],0.129);
  body.rod(mane,[0,1.66,0.887],[0,1.053,1.467],0.143);
  body.rod(mane,[0,1.08,1.462],[0,0.69,1.92],0.108);
  const facet=new IcosahedronGeometry();
  body.add(facet,"#fff0ce",[0,2.229,-1.896],[.069,.291,.116],[.55,0,0]);
  for (const s of sides) {
    for (let i=0;i<6;i++) {
      const z=-1.415+.123*i, h=2.503-.083*i;
      panel(body,mane,[[0,h,z],[s*.177,h-.154,z+.315],[0,h-.338,z+.098]]);
    }
    body.rod(coat,[s*0.115,2.277,-1.402],[s*0.186,2.665,-1.541],0.074);
    body.add(facet,"#14111e",[s*.23,2.199,-1.612],[.044,.061,.067]);
    body.add(facet,"#0e111b",[s*.097,1.967,-2.083],[.029,.038,.037]);
    for (const j of sides) {
      const knee: XYZ = [0.27*s,0.707,j*0.739+0.106*s];
      const hoof: XYZ = [0.28*s,0.02,j*0.659+0.284*s];
      body.rod(coat,[0.274*s,1.422,j*0.708],knee,0.139);
      body.rod(coat,knee,hoof,0.078);
      body.rod("#eee1c2",[hoof[0],.213,hoof[2]+(knee[2]-hoof[2])*.28],hoof,.083,undefined,5);
      body.add(facet,mane,hoof,[.139,.148,.198]);
    }
  }
}
