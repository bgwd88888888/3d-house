import { AdditiveBlending, BufferGeometry, Color, Float32BufferAttribute, Mesh, ShaderMaterial } from "three";

export type Flare = [x: number, y: number, z: number, size: number];

// Screen-facing light falloff, depth tested so the body hides the far-side lamps.
export function aura(lights: Flare[], color: string) {
  const centers: number[] = [], coords: number[] = [], indices: number[] = [];
  for (const [x,y,z,r] of lights) {
    const first = centers.length / 3;
    for (const u of [-1,1]) for (const v of [-1,1]) {
      centers.push(x,y,z);
      coords.push(u,v,r);
    }
    indices.push(first,first+2,first+1,first+1,first+2,first+3);
  }
  const geometry = new BufferGeometry();
  geometry.setAttribute("position",new Float32BufferAttribute(centers,3));
  geometry.setAttribute("corner",new Float32BufferAttribute(coords,3));
  geometry.setIndex(indices);
  const gain = { value: 0.62 };
  const mesh = new Mesh(geometry, new ShaderMaterial({
    transparent: true, depthWrite: false, blending: AdditiveBlending,
    uniforms: { tint: { value: new Color(color) }, gain },
    vertexShader: `
      attribute vec3 corner;
      varying vec2 st;
      void main() {
        st = corner.xy;
        vec4 p = modelViewMatrix * vec4(position,1.);
        p.xy += st*corner.z;
        gl_Position = projectionMatrix * p;
      }`,
    fragmentShader: `
      varying vec2 st;
      uniform vec3 tint;
      uniform float gain;
      void main() {
        float rr = dot(st,st);
        float halo = exp(-6.*rr)+.56*exp(-36.*rr);
        float line = exp(-22.*abs(st.y)-4.*abs(st.x));
        gl_FragColor = vec4(tint + vec3(.55)*exp(-48.*rr),gain*(halo + .72*line));
        #include <colorspace_fragment>
      }`,
  }));
  mesh.renderOrder = 5;
  return { mesh, gain };
}
