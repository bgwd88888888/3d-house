import { DoubleSide, Mesh, MeshBasicMaterial, NoColorSpace, PlaneGeometry, Vector3 } from "three";
import type { Scenery } from "../scenery";
import { surfaceMap } from "../surfaceMap";
import { instances, placement } from "./instances";
import { impact, spillway } from "./spillway";

function flow(world: Scenery, vertical: boolean) {
  const lava = world.id === "caldera";
  const field = surfaceMap("clouds",116);
  field.colorSpace = NoColorSpace;
  field.anisotropy = 4;
  const surface = new MeshBasicMaterial({map:field, side:DoubleSide});
  const clock = { value:0 };
  if (!matchMedia("(prefers-reduced-motion: reduce)").matches) world.animations.push(t=>{clock.value=t;});
  surface.customProgramCacheKey = () => "cascade-" + world.id + (vertical ? "-drop" : "-pool");
  surface.onBeforeCompile = shader => {
    shader.uniforms.clock = clock;
    shader.fragmentShader = "uniform float clock;\n" + shader.fragmentShader.replace("#include <map_fragment>",`
      vec2 p = vMapUv * ${vertical ? "vec2(2.8,6.75)" : "vec2(72.)"};
      vec2 speed = clock * ${vertical ? lava ? "vec2(.01,.273)" : "vec2(.02,.776)" : "vec2(.029,.04)"};
      float cell = texture2D(map,p*.44+speed*.51).r;
      vec2 q = p + .18 * sin(p.yx * 2.4 + speed.y + cell * 2.);
      float field = texture2D(map,q+speed).r;
      float grit = texture2D(map,p*vec2(1.65,3.1)+speed*1.61).r;
      ${lava ? `
        float heat = .25*cell+.51*field+.24*grit;
        float fissure = 1.-smoothstep(.006,.097,abs(heat-.42));
        vec3 crust = mix(vec3(.033,.009,.025),vec3(.96,.055,.008),smoothstep(.17,.493,heat));
        vec3 glow = mix(vec3(1.,.173,.009),vec3(1.,.849,.107),fissure*fissure);
        diffuseColor.rgb = mix(crust,glow,${vertical ? ".29+.71*fissure" : "fissure"});
      ` : `
        float streak = .39 * cell + .36 * field + .25 * grit;
        float foam = 1.-smoothstep(.012,.078,abs(vMapUv.y-.788+.027*grit));
        float white = smoothstep(.22,.74,streak)+.23*smoothstep(.61,1.,vMapUv.y)+.43*foam;
        diffuseColor.rgb = mix(vec3(.03,.34,.409),vec3(.92,1.,.972),min(1.,white));
        diffuseColor.rgb += .16*pow(.5+.5*cos(p.x*16.+cell*3.),4.);
      `}
    `);
  };
  return surface;
}

export function magma(world: Scenery) {
  const plane = new Mesh(new PlaneGeometry(3960,3960),flow(world,false));
  plane.rotation.x = -Math.PI/2;
  plane.position.y = 6.4;
  world.root.add(plane);
}

export function cascade(world: Scenery, ground: (x: number,z: number)=>number) {
  const lava=world.id==="caldera";
  const surface=flow(world,true);
  const place = instances(world,p=>spillway(p,surface,lava),367);
  const splash=impact(world,lava);
  return (pos: Vector3, yaw: number, size: number) => {
    const frame=placement(pos,yaw,size);
    if (!place.outside(frame) || !splash) return;
    const hit=new Vector3(0,0,4.42).applyMatrix4(frame);
    hit.y=Math.max(lava?6.4:5,ground(hit.x,hit.z));
    const drop=(pos.y-hit.y)/size;
    if (drop < -3 || drop > 56) return;
    splash.outside(placement(hit,yaw,size),9*size);
  };
}
