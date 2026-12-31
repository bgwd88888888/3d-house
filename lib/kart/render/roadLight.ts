import {
  DataTexture, LinearFilter, LinearMipmapLinearFilter, RepeatWrapping, type MeshPhongMaterial,
} from "three";
import type { CircuitId } from "../circuits";
import { landscapeLighting } from "./worlds/light";
import { randomSource } from "./geometry";
import { pavementPaint, pavementUv } from "./pavement";

// Pack fine aggregate slopes and two scales of seamless mottling into one
// small linear texture. The diffuse road art keeps its full resolution.
function aggregate() {
  const size = 128;
  const random = randomSource(135);
  const data = new Uint8Array(size * size * 4);
  const map = new DataTexture(data, size, size);
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
    const i = (x + y * size) * 4;
    const u = x * Math.PI * 2 / size, v = y * Math.PI * 2 / size;
    const contour = Math.sin(2*u+Math.sin(3*v)) + Math.sin(3*v+Math.cos(u-v)) + Math.sin(7*u+5*v);
    data[i] = random() * 255;
    data[i+1] = random() * 255;
    data[i+2] = 116 + 31 * contour + random() * 44;
    data[i+3] = 126 + 27 * contour + 25 * Math.cos(13*u+9*v) + 19 * Math.sin(16*v-8*u);
  }
  map.wrapS = map.wrapT = RepeatWrapping;
  map.generateMipmaps = true;
  map.minFilter = LinearMipmapLinearFilter;
  map.magFilter = LinearFilter;
  map.needsUpdate = true;
  return map;
}

export function roadLight(material: MeshPhongMaterial, id: CircuitId, clock: { value: number }) {
  const stone = aggregate();
  const wet = id === "metro" || id === "lantern";
  const ice = id === "frost";
  material.addEventListener("dispose", () => stone.dispose());
  material.customProgramCacheKey = () => "road-" + id;
  material.onBeforeCompile = shader => {
    shader.uniforms.aggregate = { value: stone };
    shader.uniforms.sunTime = clock;
    shader.vertexShader = "attribute vec4 laneProfile; varying vec4 vLane;\n" + shader.vertexShader
      .replace("#include <begin_vertex>", "#include <begin_vertex>\nvLane = laneProfile;");
    shader.fragmentShader = `uniform sampler2D aggregate;
      uniform float sunTime;
      ${pavementUv}
      ` + shader.fragmentShader
      .replace("#include <map_fragment>", pavementPaint)
      .replace("#include <specularmap_fragment>", `
        #include <specularmap_fragment>
        specularStrength *= mix(.57, 1.19, smoothstep(.13, .84, weathering.b)) * (1. - .54 * grit);
      `)
      .replace("#include <normal_fragment_maps>", `
        #include <normal_fragment_maps>
        vec4 grains = texture2D(aggregate, roadWorld * .23);
        vec2 slope = (grains.rg - .5) * ${wet || ice ? ".145" : ".088"};
        normal = normalize(normal + mat3(viewMatrix) * vec3(slope.x,0.,slope.y));
      `)
      .replace("#include <opaque_fragment>", `
        float grazing = 1. - saturate(dot(normal, geometryViewDir));
        float nearSurface = 1. - smoothstep(26., 89., vViewPosition.z);
        ${wet ? `
          vec4 stain = texture2D(aggregate, vMapUv * vec2(2., 1.));
          float gloss = smoothstep(.32,.74, stain.b + .45 * (grains.a-.5));
          vec3 light = mix(vec3(.42,.09,.32),vec3(.065,.43,.68),smoothstep(.37,.63,vMapUv.x));
          float stripe = .5 + .5 * cos(18.85 * vMapUv.y + stain.a * 2.1 + slope.x * 7.);
          outgoingLight += gloss * nearSurface * grazing * grazing * (light * (.085+.36*stripe) + totalEmissiveRadiance * .53);
        ` : `
          vec2 world = roadWorld;
          float shade = texture2D(aggregate, world * .0037 + sunTime * vec2(.0016,.0027)).a;
          outgoingLight *= 1. - .154 * smoothstep(.25,.72, shade);
          ${landscapeLighting(id)}
          ${ice ? `
            vec2 iceUv = mat2(.069,.087,-.087,.069) * world;
            float glaze = texture2D(aggregate, iceUv).a;
            float frost = smoothstep(.36,.78,mix(grains.b,glaze,.63)) + .43 * smoothstep(.66,.96,abs(vMapUv.x-.5)*2.);
            outgoingLight += vec3(.22,.39,.56) * frost * grazing * nearSurface * .25;
          ` : `
            outgoingLight += vec3(.066,.078,.091) * grains.b * grazing * grazing * nearSurface;
          `}
        `}
        #include <opaque_fragment>
      `);
  };
}
