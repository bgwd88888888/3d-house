import * as T from "three"

// Reflect only the static lit shop fronts. These meshes reuse the arena geometry.
export function reflections(buildings:T.Group,road:T.MeshStandardMaterial,quality:number) {
  const mirror=new T.Scene()
  mirror.scale.y=-1
  mirror.fog=new T.FogExp2(0x131630,.044)
  for (const child of buildings.children) {
    if (!(child instanceof T.Mesh) || !(child.material instanceof T.MeshBasicMaterial) || child.material.transparent) continue
    const {map,vertexColors}=child.material
    mirror.add(new T.Mesh(child.geometry,new T.MeshBasicMaterial({map,vertexColors})))
  }
  const target=new T.WebGLRenderTarget(1,1)
  const viewport=new T.Vector2()
  road.customProgramCacheKey=()=>"rainy street"
  road.onBeforeCompile=shader=>{
    shader.uniforms.reflectedSigns={value:target.texture}
    shader.uniforms.viewportSize={value:viewport}
    shader.fragmentShader="uniform sampler2D reflectedSigns;\nuniform vec2 viewportSize;\n"+shader.fragmentShader.replace(
      "#include <opaque_fragment>",`
        vec2 uvScreen = gl_FragCoord.xy / viewportSize;
        vec2 ripples = texture2D(normalMap,vNormalMapUv*1.6).xy-.5;
        vec2 waves = texture2D(normalMap,vNormalMapUv*.31).xy-.5;
        float puddle = smoothstep(.032,.093,texture2D(map,vMapUv*.45).g);
        vec2 bend = ripples * vec2(.081,.31) + waves * vec2(.052,.13);
        vec2 coord = clamp(uvScreen+bend*(1.2-puddle*.67),.001,.999);
        vec3 image = texture2D(reflectedSigns,coord).rgb*.5;
        image += texture2D(reflectedSigns,coord+vec2(.001,.009)).rgb*.25;
        image += texture2D(reflectedSigns,coord-vec2(.001,.009)).rgb*.25;
        float angle = 1.-clamp(dot(normalize(vViewPosition),normal),0.,1.);
        outgoingLight += image * (.09+.45*angle*angle) * (.28+puddle*.72);
        #include <opaque_fragment>
      `)
  }
  function render(renderer:T.WebGLRenderer,camera:T.PerspectiveCamera) {
    renderer.getDrawingBufferSize(viewport)
    const scale=Math.min(.55,(quality===2?1350:875)/viewport.x)
    target.setSize(Math.ceil(viewport.x*scale),Math.ceil(viewport.y*scale))
    renderer.setRenderTarget(target)
    renderer.clear()
    renderer.render(mirror,camera)
    renderer.setRenderTarget(null)
  }
  function dispose() {
    target.dispose()
    for (const m of mirror.children) if (m instanceof T.Mesh) m.material.dispose()
  }
  return {render,dispose}
}
