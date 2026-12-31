import { Color, DoubleSide, Float32BufferAttribute, MeshLambertMaterial, type BufferGeometry } from "three";
import type { Section } from "../coachwork";
import type { XYZ } from "../geometry";
import type { Scenery } from "../scenery";
import { loft, refine } from "../sculpt";

// Smooth the silhouette of organic shapes without switching every bolt, eye
// and cylinder in an instanced batch to the high resolution kart meshes.
export function profile(sections: Section[], count: number, steps = 2) {
  return loft(refine(sections,steps).map(([z,x,y,w,h]) =>
    Array.from({length:count},(_,i): XYZ=>{
      const a=i*Math.PI*2/count;
      return [x+Math.sin(a)*w/2,y+Math.cos(a)*h/2,z];
    })));
}

export function gradient(shape: BufferGeometry, base: string, tip: string, weight: (i: number) => number) {
  const shade = new Color(), a = new Color(base), b = new Color(tip);
  const tint = new Float32BufferAttribute(new Float32Array(shape.attributes.position.count*3),3);
  for (let i=0;i<tint.count;i++) {
    shade.lerpColors(a,b,Math.max(0,Math.min(1,weight(i))));
    tint.setXYZ(i,shade.r,shade.g,shade.b);
  }
  return tint;
}

// All vertices of one instance share a time offset even when frustum culling
// moves that instance to another slot. Leave the clock frozen for reduced motion.
export function animatedFinish(world: Scenery, name: string, vertex: string) {
  const material = new MeshLambertMaterial({vertexColors:true,side:DoubleSide});
  const clock = {value:0};
  if (!matchMedia("(prefers-reduced-motion: reduce)").matches) world.animations.push(t=>{clock.value=t;});
  material.customProgramCacheKey=()=>"world-"+name;
  material.onBeforeCompile=shader=>{
    shader.uniforms.clock=clock;
    shader.vertexShader="uniform float clock;\n"+shader.vertexShader.replace("#include <begin_vertex>",`
      #include <begin_vertex>
      float phase=dot(instanceMatrix[3].xz,vec2(.133,.217));
      ${vertex}
    `);
  };
  return material;
}
