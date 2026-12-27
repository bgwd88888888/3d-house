import { MeshStandardMaterial, Scene, Texture } from "three";
import { clamp } from "../battle/rules";
import { Batch, v } from "./batch";
import { groundY, holes } from "./earth";

const { sin, cos, abs } = Math;

function grid(extent: number) {
  const values = [0];
  for (let i = 0; i < extent;) {
    i += i < 9 ? 0.165 : i < 18 ? 0.33 : i < 34 ? 0.68 : i < 60 ? 1.25 : 2.5;
    values.push(i);
  }
  return values;
}

export function soil(batch: Batch) {
  const half = grid(88);
  const xs = [...half.slice(1).reverse().map(x => -x), ...half];
  const ds = [-6, -2.2, -1.16, ...grid(124)];
  for (const d of ds) {
    const lane = 1.2 * sin(d * 0.24) + d * 0.05;
    for (let n = 0; n < xs.length; n++) {
      const x = xs[n];
      const y = groundY(x, -d);
      const ruts = clamp(1 - abs(abs(x - lane) - 0.85) * 4) * clamp(d * 0.1);
      const soot = clamp((d * 0.008 - y) * 2.5);
      const mottling = 0.17 * sin(2 * x + d) + 0.14 * cos(d * 0.37 + x * 0.5) + 0.09 * cos(x * 13 - d * 7);
      const light = (1.1 + mottling) * (1 - 0.54 * soot - 0.18 * ruts) * (d < 2 ? 0.45 : 1);
      const i = batch.vertex(v(x, y, -d), x * 0.3 + 0.05 * sin(d), d * 0.3 + 0.04 * cos(x), 0xdae8f3, light);
      if (n && d !== ds[0]) batch.face(i - xs.length - 1, i - xs.length, i, i - 1);
    }
  }
}

// Store sediment depth at each vertex. Shallow banks gradually lose their reflectivity.
export function addPuddles(scene: Scene, horizon: Texture, mud: MeshStandardMaterial) {
  const water = new Batch();
  for (const [x, d, radius, depth] of holes) {
    const y = groundY(x, -d) + depth * (0.41 + 0.07 * sin(x * 7));
    const r = radius * 0.76;
    const count = d < 20 ? 16 : 7;
    for (let row = 0; row <= count; row++) {
      for (let col = 0; col <= count; col++) {
        const px = x + r * (2 * col / count - 1);
        const pz = -d - r * (2 * row / count - 1);
        const level = clamp((y - groundY(px, pz)) / 0.105);
        const i = water.vertex(v(px, y, pz), col / count, row / count, 0xffffff, level);
        if (row && col) water.face(i - count - 2, i - count - 1, i, i - 1);
      }
    }
  }
  const material = new MeshStandardMaterial({ vertexColors: true, color: 0x493d30, roughness: 0.38 });
  const clock = { value: 0 };
  material.onBeforeCompile = shader => {
    shader.uniforms.mudTime = clock;
    shader.uniforms.reflectedSky = { value: horizon };
    shader.uniforms.sediment = { value: mud.map };
    shader.uniforms.rippleMap = { value: mud.normalMap };
    shader.vertexShader = 'varying vec3 groundPoint;\n' + shader.vertexShader.replace(
      '#include <begin_vertex>', '#include <begin_vertex>\ngroundPoint = position;',
    );
    shader.fragmentShader = `
      varying vec3 groundPoint;
      uniform float mudTime;
      uniform sampler2D reflectedSky, sediment, rippleMap;
    ` +
      shader.fragmentShader.replace('#include <opaque_fragment>', `
        vec2 bed = groundPoint.xz;
        vec3 grit = texture2D(sediment, bed * .36).rgb;
        float depthMask = smoothstep(.02,.59, vColor.r + .95 * (grit.r - .12));
        vec2 wind = texture2D(rippleMap, bed * vec2(.028,.088) + mudTime * vec2(.002,.003), 1.5).rg - .5;
        vec2 ripples = vec2(sin(dot(bed,vec2(17.,24.)) + mudTime * 2.4),
                            sin(dot(bed,vec2(-6.,49.)) + wind.x * 3. + mudTime * 3.7));
        vec2 slopes = (wind * .18 + ripples * vec2(.011,.019)) * (.5 + depthMask * .5);
        vec3 waterNormal = normalize(vec3(slopes.x,1.,slopes.y));
        vec3 toCamera = normalize(cameraPosition - groundPoint);
        vec3 reflection = reflect(-toCamera, waterNormal);
        vec2 uvSky = vec2(atan(reflection.x,-reflection.z) / 3.2 + .5, asin(reflection.y) * 1.32 + .103);
        vec3 clouds = texture2D(reflectedSky, uvSky, -1.5).rgb;
        float glow = dot(clouds, vec3(.21,.72,.07));
        clouds = mix(clouds, vec3(glow), .35);
        float sheen = .08 + .76 * pow(clamp(1. - dot(toCamera,waterNormal), 0., 1.), 3.);
        float glint = smoothstep(.73,.96,glow) * (.16 + .3 * smoothstep(.0,.04,slopes.y));
        vec3 silt = mix(grit * vec3(.36,.41,.48), outgoingLight * .76, depthMask);
        outgoingLight = mix(silt, clouds * .8, depthMask * sheen) + glint * depthMask * clouds;
        #include <opaque_fragment>`);
  };
  water.add(scene, "Shell pools", material, false);
  return (time: number) => { clock.value = time; };
}
