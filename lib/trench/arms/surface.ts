import { DataTexture, LinearFilter, LinearMipmapLinearFilter, RepeatWrapping, ShaderMaterial } from "three";

// One tile packs patina, walnut grain, scratches and fine surface noise.
function wearMap() {
  const size = 512;
  const bytes = new Uint8ClampedArray(size * size * 4);
  let seed = 8741;
  function random() {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  }
  const table = Float32Array.from({ length: 256 * 256 }, random);
  function noise(u: number, v: number, w: number, h: number) {
    const x = Math.floor(u), y = Math.floor(v);
    const a = (x & (w - 1)) * 256, b = ((x + 1) & (w - 1)) * 256;
    const c = y & (h - 1), d = (y + 1) & (h - 1);
    const dx = u - x, dy = v - y;
    return (table[a + c] * (1 - dx) + table[b + c] * dx) * (1 - dy)
      + (table[a + d] * (1 - dx) + table[b + d] * dx) * dy;
  }
  for (let i = 0; i < size * size; i++) {
    const u = (i % size) / size, v = Math.floor(i / size) / size;
    const stain = noise(u * 8, v * 8, 8, 8);
    const fine = random();
    const warp = u + stain * 0.025 + noise(u * 32, v * 8, 32, 8) * 0.005;
    bytes[i * 4] = stain * 88 + noise(u * 32, v * 32, 32, 32) * 65
      + noise(u * 128, v * 128, 128, 128) * 55 + fine * 52;
    bytes[i * 4 + 1] = noise(warp * 256, v * 8, 256, 8) * 98
      + noise(warp * 64, v * 4, 64, 4) * 110 + fine * 48;
    bytes[i * 4 + 3] = fine * 255;
  }
  for (let i = 0; i < 2700; i++) {
    const x = random() * size, y = random() * size, angle = random() * Math.PI;
    const length = 1 + Math.pow(random(), 4) * 45;
    for (let j = 0; j < length; j++) {
      const u = Math.floor(x + Math.cos(angle) * j) & (size - 1);
      const v = Math.floor(y + Math.sin(angle) * j) & (size - 1);
      bytes[(u + size * v) * 4 + 2] = random() * 245 * Math.sin(Math.PI * (j + 1) / (length + 1));
    }
  }
  const map = new DataTexture(new Uint8Array(bytes.buffer), size, size);
  map.wrapS = map.wrapT = RepeatWrapping;
  map.generateMipmaps = true;
  map.minFilter = LinearMipmapLinearFilter;
  map.magFilter = LinearFilter;
  map.anisotropy = 4;
  map.needsUpdate = true;
  return map;
}

// The view model is lit separately so exposure stays stable against a bright sky.
export function createFinish() {
  return new ShaderMaterial({
    uniforms: { wear: { value: wearMap() }, blaze: { value: 0 } },
    vertexShader: `
      attribute vec3 albedo;
      attribute vec2 finish;
      varying vec3 p, n, base, eye, localN;
      varying vec2 surface;
      void main() {
        vec4 view = modelViewMatrix * vec4(position, 1.);
        eye = -view.xyz;
        p = position;
        localN = normal;
        n = normalMatrix * normal;
        base = albedo;
        surface = finish;
        gl_Position = projectionMatrix * view;
      }
    `,
    fragmentShader: `
      uniform sampler2D wear;
      uniform float blaze;
      varying vec3 p, n, base, eye, localN;
      varying vec2 surface;
      void main() {
        vec3 axis = pow(abs(localN), vec3(5.));
        axis /= max(dot(axis,vec3(1.)), .0001);
        vec3 q = p * .004;
        vec4 t = texture2D(wear, q.yz) * axis.x
               + texture2D(wear, q.xz) * axis.y
               + texture2D(wear, q.xy) * axis.z;
        vec3 V = normalize(eye);
        float metal = clamp(surface.x, 0., 1.);
        float wood = step(abs(surface.x+1.), .1);
        float fabric = step(surface.x, -1.5);
        float age = t.r - .5;
        float blemish = t.b * .27 + surface.y * smoothstep(.38,.84,t.r);
        vec3 color = base * max(.12, 1. + age * 1.35 + wood * (t.g - .5) * 1.9);
        vec2 warp = vec2(p.x + p.y + p.z, p.x + p.y - p.z) * 4.8;
        vec2 weave = cos(warp) * (1. - smoothstep(vec2(1.),vec2(3.),fwidth(warp)));
        color *= 1. + fabric * .15 * (weave.x + weave.y);
        color += vec3(.65,.59,.52) * blemish * (.07 + metal * .54);
        float grit = t.a - .5;
        vec3 N = normalize(n + vec3(grit,age,grit-age) * (.055 + wood*.04));
        vec3 R = reflect(-V, N);
        vec3 L = normalize(vec3(.65,.52,-.64));
        vec3 sun = vec3(1.,.66,.37);
        vec3 ambient = mix(vec3(.18,.145,.13), vec3(.96,1.09,1.26), N.y*.5+.5);
        vec3 sky = mix(vec3(.075,.055,.04), vec3(.52,.65,.87), smoothstep(-.21,.42,R.y));
        sky += vec3(.43,.4,.32) * exp(-abs(R.y - .16) * 16.);
        sky += vec3(1.05,1.16,1.25) * pow(max(0., dot(R, normalize(vec3(-.67,.58,.4)))), 11.);
        sky += sun * (pow(max(0., dot(R,L)), 26.) * 2. + pow(max(0., dot(R,L)), 240.) * 6.);
        float fresnel = pow(1. - max(0., dot(N,V)), 4.);
        float spec = max(.08, .84 + age * 1.15 + t.b * .62);
        vec3 f0 = mix(vec3(.025), color * .84, metal);
        vec3 finalColor = color * (ambient + 1.65 * sun * max(0., dot(N,L))) * (1. - metal * .49);
        finalColor += sky * (f0 + fresnel * (.025 + wood*.042 + metal*.24)) * spec;
        finalColor += sun * pow(max(0., dot(N,L)), 4.) * (.24 + .18 * fresnel);
        if (surface.x > 1.5) {
          vec2 lens = (p.xy - vec2(0.,52.)) / 22.;
          float radial = length(lens);
          vec2 glint = lens + vec2(.43,-.51);
          float streak = abs(lens.y - lens.x * .27 - .4);
          finalColor = mix(vec3(.006,.012,.018), vec3(.05,.18,.24), smoothstep(.16,.86,lens.y));
          finalColor += vec3(.04,.17,.2) * exp(-streak*8.) + vec3(1.,.76,.48) * exp(-dot(glint,glint)*82.);
          finalColor *= 1. - smoothstep(.7,1.,radial);
        }
        finalColor += blaze * vec3(2.2,.78,.12) * (color + f0 + .1) * max(0., -N.z + .32);
        gl_FragColor = vec4(finalColor, 1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }
    `,
  });
}
