import * as T from "three"

// Local coordinates keep the same grain size on small fasteners and broad panels.
export function addGrain<M extends T.MeshStandardMaterial | T.MeshBasicMaterial>(mat:M, surface:string, detail?:T.Texture) {
  const uniform = surface==="uniform"
  const woven = surface==="cloth" || uniform
  const armor = surface==="steel" || woven || surface==="matte"
  const fabric = woven ? "0.08*sin(p.x*750.0)*sin(p.y*830.0)" : "0.0"
  const size = armor ? "520.0" : "127.0"
  mat.customProgramCacheKey=()=>"grain"+surface
  mat.onBeforeCompile=shader=>{
    shader.vertexShader="varying vec3 grainPosition;\n"+shader.vertexShader.replace(
      "#include <begin_vertex>", "#include <begin_vertex>\ngrainPosition = position;"
    )
    if (detail) shader.uniforms.grainDetail={value:detail}
    const layer=detail ? "uniform sampler2D grainDetail;\n" : ""
    shader.fragmentShader=layer+"varying vec3 grainPosition;\n"+shader.fragmentShader.replace(
      "#include <map_fragment>",`
        #include <map_fragment>
        vec2 p = vec2(grainPosition.x + 0.65 * grainPosition.z,grainPosition.y + 0.49 * grainPosition.z);
        ${detail ? `
        p = vec2(grainPosition.x+grainPosition.z,grainPosition.y);
        float closeUp = 1.-smoothstep(.0025,.021,length(fwidth(p)));
        float rough = texture2D(grainDetail,p*.57).g;
        float dirt = texture2D(grainDetail,p*1.85).g;
        float detailFactor = clamp(5.*rough+3.*dirt-.58,-.24,.28);
        diffuseColor.rgb *= 1.+detailFactor*closeUp;
        diffuseColor.rgb *= .72+.28*smoothstep(.04,.94,p.y);
        ` : ""}
        ${uniform ? `
        vec2 patchCell = floor(p * 72.);
        float dye = fract(dot(floor(patchCell * .29),vec2(.5829,.437)) + .3*fract(dot(patchCell,vec2(.191,.673))));
        vec3 pigment = dye<.23 ? vec3(.57,.62,.65) : dye>.76 ? vec3(1.42,1.35,1.21) : vec3(1.);
        diffuseColor.rgb *= mix(pigment,vec3(1.),smoothstep(.009,.038,length(fwidth(p))));
        ` : ""}
        vec2 cell = p * ${size};
        float fade = 1.0 - smoothstep(0.6,2.1,length(fwidth(cell)));
        vec3 r = fract(floor(cell).xyx * vec3(.1631,.1630,.1573));
        r += dot(r,r.yxz + 33.33);
        float speckle = fract((r.x+r.y)*r.z);
        diffuseColor.rgb *= 1.0+fade*((speckle-.47)*.40+${fabric});
        diffuseColor.rgb += fade*.07*smoothstep(.965,.999,speckle);
      `)
  }
  return mat
}
