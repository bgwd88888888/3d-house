import { Mesh, ShaderMaterial, type Group, type Material, type Object3D } from "three";

// Share the sky's projection with distant cliffs, towers and treetops.
// At the far plane their silhouettes resolve into the panorama instead
// of cutting a solid, fog-coloured hole through it.
export const panoramaColor = `
  vec3 panoramaColor(vec3 d, vec2 ddx, vec2 ddy) {
    float u = atan(d.x, -d.z) * .318309886 + horizon.y;
    float v = asin(clamp(d.y, -.9999, .9999)) * .998 + horizon.x;
    vec3 color = textureGrad(panorama, vec2(u,v), ddx, ddy).rgb;
    color = mix(color, topColor, smoothstep(.875, 1.045, v));
    return mix(bottomColor * .48, color, smoothstep(-.08, .113, v));
  }
`;

const distanceFade = `
  #ifdef USE_FOG
    float mist = smoothstep(fogNear, fogFar, vFogDepth);
    vec3 air = mix(gl_FragColor.rgb, fogColor, .57 * mist);
    if (mist > .35 && textureSize(panorama, 0).x > 1) {
      vec3 d = normalize(vSightline);
      vec2 pixel = 1. / vec2(textureSize(panorama, 0));
      vec3 horizonLight = panoramaColor(d, vec2(pixel.x, 0.), vec2(0., pixel.y));
      vec3 sky = linearToOutputTexel(vec4(horizonLight, 1.)).rgb;
      air = mix(air, sky, smoothstep(.35, 1., mist));
    }
    gl_FragColor.rgb = air;
  #endif
`;

export function distantScenery(root: Group, sky: ShaderMaterial) {
  const materials = new WeakSet<Material>();
  function blend(material: Material) {
    if (materials.has(material) || material instanceof ShaderMaterial || material.transparent) return;
    materials.add(material);
    const compile = material.onBeforeCompile;
    const key = material.customProgramCacheKey();
    material.customProgramCacheKey = () => "horizon-" + key;
    material.onBeforeCompile = function(shader, renderer) {
      compile.call(this, shader, renderer);
      if (!shader.fragmentShader.includes("#include <fog_fragment>")) return;
      for (const name of ["panorama", "horizon", "topColor", "bottomColor"]) shader.uniforms[name] = sky.uniforms[name];
      shader.vertexShader = "varying vec3 vSightline;\n" + shader.vertexShader.replace("#include <fog_vertex>", `
        #include <fog_vertex>
        vSightline = (vec4(mvPosition.xyz, 0.) * viewMatrix).xyz;
      `);
      shader.fragmentShader = `
        uniform sampler2D panorama;
        uniform vec2 horizon;
        uniform vec3 topColor, bottomColor;
        varying vec3 vSightline;
        ${panoramaColor}
      ` + shader.fragmentShader.replace("#include <fog_fragment>", distanceFade);
    };
  }
  function visit(mesh: Object3D) {
    if (!(mesh instanceof Mesh)) return;
    if (Array.isArray(mesh.material)) mesh.material.forEach(blend);
    else blend(mesh.material);
  }
  root.traverse(visit);
  // Instanced scenery is allocated on the first visibility pass.
  root.addEventListener("childadded", ({ child }) => child.traverse(visit));
}
