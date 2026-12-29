import { DoubleSide, Mesh, MeshBasicMaterial, NoColorSpace, PlaneGeometry, Vector3, type Material } from "three";
import type { Parts } from "../geometry";
import type { Scenery } from "../scenery";
import { surfaceMap } from "../surfaceMap";
import { instances, placement } from "./instances";

function flow(world: Scenery, vertical: boolean) {
  const lava = world.id === "caldera";
  const field = surfaceMap("clouds",116);
  field.colorSpace = NoColorSpace;
  field.anisotropy = 4;
  const surface = new MeshBasicMaterial({map:field, side:DoubleSide});
  const clock = { value:0 };
  world.animations.push(t=>{clock.value=t;});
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
        float fissure = 1.-smoothstep(.006,.112,abs(heat-.42));
        vec3 crust = mix(vec3(.033,.009,.025),vec3(.96,.055,.008),smoothstep(.17,.493,heat));
        vec3 glow = mix(vec3(1.,.173,.009),vec3(1.,.849,.107),fissure*fissure);
        diffuseColor.rgb = mix(crust,glow,${vertical ? ".29+.71*fissure" : "fissure"});
      ` : `
        float streak = .39 * cell + .36 * field + .25 * grit;
        float white = smoothstep(.22,.74,streak)+.26*smoothstep(.61,1.,vMapUv.y);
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

function spillway(parts: Parts, surface: Material, lava: boolean) {
  const curtain = new PlaneGeometry();
  const stone = lava ? "#341424" : "#2b5141";
  const crown = lava ? "#431521" : "#559845";
  const sheet = lava ? "#ff861e" : "#e6fbff";
  parts.box(stone,[0,-23,-6.269],[16.763,74.68,10.24]);
  parts.box(crown,[0,14.072,-5.631],[17.414,2.096,10.31]);
  parts.add(curtain,sheet,[0,15.127,-5.814],[10.042,11.628,1],[-Math.PI*0.5,0,0],surface);
  parts.add(curtain,sheet,[0,14.732,-0.552],[10.21,1.431,1],[-1.114,0,0],surface);
  for (let i=0;i<9;i++) {
    const x=(i-4)*1.133, y=15.11-Math.cos(i)*0.084;
    const offset=Math.sin(i*1.279)*0.196;
    const stream = new PlaneGeometry();
    const st=stream.getAttribute("uv");
    for (let j=0;j<st.count;j++) st.setX(j,(i+st.getX(j))/9);
    parts.add(stream,sheet,[x,y-38,2.16+offset],[i%3?1.44:1.21,75.2,1],[-0.059-i*0.001,0,0],surface);
    for (const s of [-1,1]) parts.box(stone,[s*(6.79+Math.sin(i*4.37)),y-6.658*i,-1.449],
      [3.691,9.47,5.397],[0.136,i,0.139]);
  }
}

export function cascade(world: Scenery) {
  const lava=world.id==="caldera";
  const surface=flow(world,true);
  const place = instances(world,p=>spillway(p,surface,lava),367);
  return (pos: Vector3, yaw: number, size: number) => place.outside(placement(pos,yaw,size));
}
