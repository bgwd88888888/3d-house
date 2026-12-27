import {
  AdditiveBlending, BufferAttribute, BufferGeometry, Color, DoubleSide, DynamicDrawUsage,
  Group, Mesh, ShaderMaterial, Vector3,
} from "three";
import type { Vehicle } from "../vehicle";
import { sides } from "./construction";

const samples = 24;
const lifetime = 0.15;

// Keep the last wingtip positions in world space so both wakes follow the racing line.
export function wingTrails(root: Group, { rig, special }: Vehicle) {
  const fans = special?.fans ?? [rig, rig];
  const tip = special?.tip ?? [1.04, 0.97, 1.36];
  const spec = special?.spec ?? { core: "#85ffff", plume: "#328aff" };
  const geometry = new BufferGeometry();
  const position = new BufferAttribute(new Float32Array(samples * 4 * 3), 3).setUsage(DynamicDrawUsage);
  const uv = new BufferAttribute(new Float32Array(samples * 4 * 2), 2).setUsage(DynamicDrawUsage);
  const indices: number[] = [];
  for (let i = 0; i < samples - 1; i++) {
    for (const k of [4 * i, 4 * i + 2]) indices.push(k,k+1,k+4, k+4,k+1,k+5);
  }
  geometry.setIndex(indices);
  geometry.setAttribute("position", position);
  geometry.setAttribute("uv", uv);
  const opacity = { value: 0 };
  const mesh = new Mesh(geometry, new ShaderMaterial({
    transparent: true, blending: AdditiveBlending, depthWrite: false, side: DoubleSide, forceSinglePass: true,
    uniforms: { tint: { value: new Color(spec.core) }, edge: { value: new Color(spec.plume) }, opacity },
    vertexShader: `
      varying vec2 st;
      void main() {
        st = uv;
        vec4 p = modelViewMatrix * vec4(position, 1.);
        p.x += uv.x * (.13 - .08 * uv.y);
        gl_Position = projectionMatrix * p;
      }`,
    fragmentShader: `
      varying vec2 st;
      uniform vec3 tint, edge;
      uniform float opacity;
      void main() {
        float hot = exp(-78.*st.x*st.x), halo = exp(-4.5*st.x*st.x);
        vec3 color = mix(edge,tint,halo) + hot*vec3(.65);
        gl_FragColor = vec4(color, opacity * (hot+.43*halo) * (1.-smoothstep(0.,1.,st.y)));
        #include <colorspace_fragment>
      }`,
  }));
  mesh.renderOrder = 3;
  mesh.frustumCulled = false;
  mesh.visible = false;
  root.add(mesh);
  const path = Array.from({ length: samples }, () => ({ points: fans.map(() => new Vector3()), time: 0 }));
  const [x,y,z] = tip;
  let cursor = 0, count = 0, time = 0;
  return (dt: number, power: number) => {
    const reach = 2.8 + 3.2 * power;
    time += dt;
    opacity.value = power ? Math.min(1, power * 0.89) : Math.max(0, opacity.value - dt * 8);
    if (!opacity.value || dt > lifetime) {
      count = 0;
      mesh.visible = false;
      return;
    }
    cursor = (cursor + 1) % samples;
    const newest = path[cursor];
    newest.time = time;
    fans.forEach((fan, i) => fan.localToWorld(newest.points[i].set(sides[i]*x, y, z)));
    count = Math.min(samples, count + 1);
    for (let i = 0; i < count; i++) {
      const entry = path[(cursor - i + samples) % samples];
      const distance = newest.points[0].distanceTo(entry.points[0]);
      if (distance > reach * 1.6) {
        count = i;
        break;
      }
      const fade = Math.min(1, Math.max((time - entry.time) / lifetime, distance / reach));
      for (let j = 0; j < 4; j++) {
        const point = entry.points[j >> 1];
        position.setXYZ(4*i+j, point.x, point.y, point.z);
        uv.setXY(4*i+j, sides[j % 2], fade);
      }
      if (fade === 1) count = i + 1;
    }
    position.needsUpdate = uv.needsUpdate = true;
    mesh.visible = count > 1;
    geometry.setDrawRange(0, (count - 1) * 12);
  };
}
