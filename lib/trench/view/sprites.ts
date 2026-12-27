import * as T from "three";

function noiseMap(flame: boolean) {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = 256;
  const context = canvas.getContext("2d")!;
  const pixels = context.createImageData(256, 256);
  const noise = new Float32Array(256 * 256);
  for (let size = 64; size >= 2; size /= 2) {
    const cols = 256 / size + 1;
    const data = Float32Array.from({length: cols * cols}, () => Math.random() - .5);
    for (let y = 0; y < 256; y++) {
      for (let x = 0; x < 256; x++) {
        const i = Math.floor(y / size) * cols + Math.floor(x / size);
        const u = x % size / size, v = y % size / size;
        const a = (1 - u) * data[i] + u * data[i + 1];
        const b = (1 - u) * data[i + cols] + u * data[i + cols + 1];
        noise[y * 256 + x] += ((1 - v) * a + v * b) * Math.pow(size / 64, .48);
      }
    }
  }
  for (let i = 0; i < noise.length; i++) {
    const r = Math.hypot(i % 256 - 128, Math.floor(i / 256) - 128) / 128;
    const n = noise[i];
    const opacity = Math.max(0, 1 - r) ** 1.6;
    const tint = flame ? 255 : 182 + n * 99;
    pixels.data.set([tint, tint, tint, 255 * opacity * Math.max(.05, 1.2 + 1.86 * n)], i * 4);
  }
  context.putImageData(pixels, 0, 0);
  return new T.CanvasTexture(canvas);
}

// A single instanced quad batch per blend mode, including all nine airstrike bursts.
export function sprites(scene: T.Scene, flame: boolean, capacity = 500) {
  const geo = new T.InstancedBufferGeometry();
  const quad = new T.PlaneGeometry(1, 1);
  geo.index = quad.index;
  geo.attributes = quad.attributes;
  const positions = new T.InstancedBufferAttribute(new Float32Array(capacity * 3), 3);
  const sizes = new T.InstancedBufferAttribute(new Float32Array(capacity * 3), 3);
  const colors = new T.InstancedBufferAttribute(new Float32Array(capacity * 4), 4);
  geo.setAttribute("offset", positions);
  geo.setAttribute("sizes", sizes);
  geo.setAttribute("tint", colors);
  const mesh = new T.Mesh(geo, new T.ShaderMaterial({
    transparent: true, depthWrite: false, blending: flame ? T.AdditiveBlending : T.NormalBlending,
    uniforms: { tex: {value: noiseMap(flame)} },
    vertexShader: `
      attribute vec3 offset, sizes;
      attribute vec4 tint;
      varying vec2 coord;
      varying vec4 color;
      void main() {
        coord=uv; color=tint;
        float a=cos(sizes.z),b=sin(sizes.z);
        vec4 p=viewMatrix*vec4(offset,1.);
        p.xy+=mat2(a,b,-b,a)*(position.xy*sizes.xy);
        gl_Position=projectionMatrix*p;
      }`,
    fragmentShader: `
      varying vec2 coord;
      varying vec4 color;
      uniform sampler2D tex;
      void main() {
        gl_FragColor=texture2D(tex,coord)*color;
        #include <colorspace_fragment>
      }`,
  }));
  mesh.renderOrder = flame ? 3 : 2;
  mesh.frustumCulled = false;
  scene.add(mesh);
  const tint = new T.Color();
  let i = 0;
  return {
    draw(x: number, y: number, z: number, w: number, h: number, angle: number, color: number, opacity: number) {
      if (i >= capacity || opacity <= 0) return;
      tint.setHex(color);
      positions.setXYZ(i, x, y, z);
      sizes.setXYZ(i, w, h, angle);
      colors.setXYZW(i++, tint.r, tint.g, tint.b, opacity);
    },
    flush() {
      geo.instanceCount = i;
      colors.needsUpdate = positions.needsUpdate = sizes.needsUpdate = true;
      i = 0;
    },
  };
}
