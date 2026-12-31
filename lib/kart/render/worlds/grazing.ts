import { Matrix4, Quaternion, Vector3 } from "three";
import { randomSource } from "../geometry";
import type { Scenery } from "../scenery";
import { beside, placement } from "./instances";
import { herd } from "./pasture";

type Patch = { pos: Vector3; side: number; heading: number; normal: Vector3 };

// Favour the uphill shoulder. A herd on the low side can be completely hidden
// by the outer rail even when its bounding sphere is in the camera frustum.
function hillside(world: Scenery, ground: (x: number,z: number)=>number) {
  return (distance: number, size: number, tent: boolean, side = 0)=>{
    const p=world.track.at(distance);
    const r=(tent?5.859:2.389)*size;
    let best: Patch|undefined, cost=Infinity;
    for(const sign of side?[side]:[1,-1]) for(const width of tent?[24,29,35,42]:[19,23,27,31]) {
      const pos=beside(p,width*sign);
      const { x,z }=pos;
      pos.y=ground(x,z);
      const rise=pos.y-p.y;
      if(pos.y<5.51 || rise<(tent?-5.8:-3.82) || rise>6 || !world.clear(x,z,r)) continue;
      const dx=(ground(x+r,z)-ground(x-r,z))/(2*r);
      const dz=(ground(x,z+r)-ground(x,z-r))/(2*r);
      const slope=Math.hypot(dx,dz);
      if(slope>(tent ? .34 : .413)) continue;
      const rank=Math.abs(rise+(tent?1.39:.069))+slope*5.3+(width-r)*.092;
      if(rank<cost) {
        cost=rank;
        best={pos,side:sign,heading:p.heading,normal:new Vector3(-dx,1,-dz).normalize()};
      }
    }
    return best;
  };
}

export function grazing(world: Scenery, ground: (x: number,z: number)=>number, camp: (pose: Matrix4)=>boolean) {
  const horses=herd(world);
  const patch=hillside(world,ground), random=randomSource(952);
  const up=new Vector3(0,1,0), pose=new Quaternion();
  for(let d=68;d<world.track.length-60;d+=116+random()*31) {
    const lead=patch(d,1.688,false);
    if(lead) {
      for(let i=0;i<3;i++) {
        const size=1.486+random()*.317;
        const at=i?patch(d+i*6.92,size,false,lead.side):lead;
        if(!at) continue;
        const frame=placement(at.pos,-at.heading+random()*1.787-.91,size);
        const tilt=new Matrix4().makeRotationFromQuaternion(pose.setFromUnitVectors(up,at.normal));
        horses[i].outside(frame.premultiply(tilt).setPosition(at.pos),.71);
      }
    }
    const pair=patch(d+34,1.56,true);
    if(!pair) continue;
    for(let i=0;i<2;i++) {
      const at=i?patch(d+56,1.514,true,pair.side):pair;
      if(!at) continue;
      camp(placement(at.pos,-at.heading-at.side*(1.12+.217*random()),1.304+random()*.22));
    }
  }
}
