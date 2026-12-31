import * as T from "three"
import type { Arena } from "../battle/maps"

const levels=[0,1,3,6]

// Each channel stores the amount of blocked skylight at a different height.
// Bake once per arena so a narrow alley needs no extra shadow-casting lights.
export function skylight(map:Pick<Arena,"w"|"d"|"solids">) {
  const width=map.w*5,height=map.d*5
  const pixels=new Uint8Array(width*height*4)
  for(const b of map.solids) {
    if (b.kind==="step" || b.kind==="deck") continue
    const x=(map.w*.5+b.x)*5,z=(map.d*.5+b.z)*5,w=b.w*2.5,d=b.d*2.5
    const range=Math.min(28,6+b.h*4)
    const x0=Math.max(0,Math.floor(x-w-range)),z0=Math.max(0,Math.floor(z-d-range))
    const x1=Math.min(width,x+w+range),z1=Math.min(height,z+d+range)
    const cover=levels.map(y=>Math.min(1,Math.max(0,(b.h-y)*.65)))
    for(let j=z0;j<z1;j++) {
      const dz=Math.max(0,Math.abs(j+.5-z)-d)
      for(let i=x0;i<x1;i++) {
        const dx=Math.max(0,Math.abs(i+.5-x)-w)
        const distance=Math.sqrt(dx*dx+dz*dz)
        if (distance>=range) continue
        const falloff=(1-distance/range)**2
        const shade=(.29*falloff+.41*Math.max(0,1-distance/4)**2)
        const offset=(j*width+i)*4
        for(let k=0;k<4;k++) {
          const old=pixels[offset+k]
          pixels[offset+k]=old+Math.round((255-old)*cover[k]*shade)
        }
      }
    }
  }
  return {pixels,width,height}
}

export function arenaShading(scene:T.Scene,map:Arena) {
  const {width,height,pixels}=skylight(map)
  const atlas=new T.DataTexture(pixels,width,height)
  atlas.magFilter=atlas.minFilter=T.LinearFilter
  atlas.needsUpdate=true
  const scale=new T.Vector2(1/map.w,1/map.d)
  const seen=new Set<T.Material>()
  scene.traverse(mesh=>{
    if (!(mesh instanceof T.Mesh)) return
    const mat=mesh.material
    if (!(mat instanceof T.MeshStandardMaterial) || mat.transparent || seen.has(mat)) return
    seen.add(mat)
    const compile=mat.onBeforeCompile.bind(mat)
    const key=mat.customProgramCacheKey()
    mat.customProgramCacheKey=()=>key+"-skylight"
    mat.onBeforeCompile=(shader,renderer)=>{
      compile(shader,renderer)
      shader.uniforms.skylightMap={value:atlas}
      shader.uniforms.arenaScale={value:scale}
      shader.vertexShader="varying vec3 samplePoint;\n"+shader.vertexShader.replace(
        "#include <project_vertex>",`#include <project_vertex>
        samplePoint=(modelMatrix*vec4(transformed+.21*objectNormal,1.)).xyz;`)
      shader.fragmentShader="varying vec3 samplePoint; uniform sampler2D skylightMap; uniform vec2 arenaScale;\n"+shader.fragmentShader.replace(
        "#include <opaque_fragment>",`
        vec2 uvLight=samplePoint.xz*arenaScale+.5;
        vec4 field=texture2D(skylightMap,uvLight);
        float elevation=samplePoint.y;
        float occlusion=mix(field.r,field.g,smoothstep(0.,1.,elevation));
        occlusion=mix(occlusion,field.b,smoothstep(1.,3.,elevation));
        occlusion=mix(occlusion,field.a,smoothstep(3.,6.,elevation));
        occlusion*=1.-smoothstep(.495,.53,max(abs(uvLight.x-.5),abs(uvLight.y-.5)));
        outgoingLight*=1.-vec3(.85,.78,.69)*occlusion;
        #include <opaque_fragment>`)
    }
  })
  return atlas
}
