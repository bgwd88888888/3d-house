import {
  DynamicDrawUsage, Float32BufferAttribute, InstancedBufferAttribute, InstancedBufferGeometry,
  Mesh, ShaderMaterial, Vector3, type Group,
} from "three";
import type { CircuitId } from "../circuits";
import type { Driver } from "../grid";
import { clamp } from "../track";
import { randomSource } from "./geometry";

const capacity = 64;

function particles(root: Group) {
  const geometry = new InstancedBufferGeometry();
  geometry.setAttribute("position", new Float32BufferAttribute([-1,-1,0, 1,-1,0, 1,1,0, -1,1,0], 3));
  geometry.setIndex([0,1,2,0,2,3]);
  const center = new InstancedBufferAttribute(new Float32Array(capacity * 3), 3).setUsage(DynamicDrawUsage);
  const state = new InstancedBufferAttribute(new Float32Array(capacity * 4), 4).setUsage(DynamicDrawUsage);
  geometry.setAttribute("center", center);
  geometry.setAttribute("state", state);
  const mesh = new Mesh(geometry, new ShaderMaterial({
    transparent: true, depthWrite: false,
    vertexShader: `
      attribute vec3 center;
      attribute vec4 state;
      varying vec2 st;
      varying vec4 tint;
      void main(){
        float t = state.x, seed = state.y, kind = state.z;
        float a = seed * 13. + t * (4. + seed * 6.);
        vec2 corner = position.xy;
        float size = (.23 + t * .94) * state.w;
        vec3 color = vec3(.77,.81,.92);
        float opacity = .32;
        if (kind > 2.5) {
          corner.x *= max(.13, abs(cos(a * 1.7)));
          size = .105 + seed * .087;
          color = vec3(1., .045 + seed * .38, .007);
          opacity = .96;
        } else if (kind > 1.5) {
          size *= .48 + .43 * seed;
          color = vec3(.94,.52,.24);
          opacity = .42;
        } else if (kind > .5) {
          size *= .17 + .62 * seed;
          color = vec3(.83,.95,1.);
          opacity = .74;
        }
        tint = vec4(color, opacity * (1. - smoothstep(.14,1.,t)));
        vec4 eye = modelViewMatrix * vec4(center,1.);
        vec2 spun = mat2(cos(a),sin(a),-sin(a),cos(a)) * corner;
        eye.xy += spun * size;
        // Lift soft particles off the deck and feather their contact edge.
        if (kind < 2.5) eye.y += size * .42;
        st = kind > 2.5 ? position.xy + vec2(3.,0.) : spun;
        gl_Position = projectionMatrix * eye;
      }`,
    fragmentShader: `
      varying vec2 st;
      varying vec4 tint;
      void main(){
        float alpha;
        if (st.x > 1.5) {
          vec2 p = st - vec2(3.,0.);
          float edge = .68 + .225 * cos(5. * atan(p.x,p.y));
          alpha = 1. - smoothstep(edge-.11,edge,length(p));
        } else {
          float radius = dot(st,st);
          alpha = 1. - smoothstep(.01,1.,radius);
          alpha *= alpha * smoothstep(-.87,-.28,st.y);
        }
        gl_FragColor = vec4(tint.rgb,tint.a * alpha);
        #include <colorspace_fragment>
      }`,
  }));
  mesh.frustumCulled = false;
  root.add(mesh);
  return { mesh, center, state };
}

// One pooled draw for the two rear contact patches. Leaves, grit and powder
// leave the kart in world space, so a switchback never drags the cloud along.
export function tireWake(root: Group, rig: Group, id: CircuitId) {
  const { mesh, center, state } = particles(root);
  const random = randomSource(1724);
  const pool = Array.from({ length: capacity }, () => ({
    position: new Vector3(), velocity: new Vector3(), life: 0, duration: 0, seed: 0, kind: 0, size: 0,
  }));
  const surface = id === "frost" ? 1 : id === "mesa" ? 2 : id === "maple" ? 3 : 0;
  const forward = new Vector3();
  let cursor = 0, pending = 0, airborne = false;
  return (car: Driver, dt: number, outdoors: boolean, detail: number) => {
    const speed = clamp((car.speed - 12) / 38, 0, 1);
    const slip = Math.abs(car.slide) * speed;
    const kind = outdoors ? surface : 0;
    const touchdown = airborne && !car.height;
    airborne = car.height > 0;
    const spray = kind === 1 ? 33 : kind === 3 ? 11 : kind === 2 ? 15 : 0;
    if (!airborne) pending += dt * detail * (speed * spray + slip * 91) + (touchdown ? 14 : 0);
    for (; pending >= 1; pending--) {
      const particle = pool[cursor];
      const side = cursor % 2 ? 1 : -1;
      cursor = (cursor + 1) % capacity;
      particle.kind = kind && (slip < 0.15 || random() < 0.65) ? kind : 0;
      particle.seed = random();
      particle.duration = particle.life = 0.23 + random() * 0.24;
      particle.size = 0.69 + slip * 0.73 + (touchdown ? 0.5 : 0);
      rig.localToWorld(particle.position.set(side * (0.95 + random() * 0.18), 0.092, 1.2 + random() * 0.34));
      particle.velocity.set(side * (1.4 + random() * 3.8), 1.4 + random() * (touchdown ? 6 : 3), 0.6 + random() * 3);
      particle.velocity.transformDirection(rig.matrixWorld).multiplyScalar(3.2 + random() * 3);
      forward.set(0, 0, -1).transformDirection(rig.matrixWorld);
      particle.velocity.addScaledVector(forward, car.speed * (0.33 + random() * 0.23));
    }
    let count = 0;
    for (const particle of pool) {
      if (particle.life <= 0) continue;
      particle.life -= dt;
      particle.velocity.y -= dt * (particle.kind ? 8 : 2);
      const p = particle.position.addScaledVector(particle.velocity, dt);
      center.setXYZ(count, p.x, p.y, p.z);
      state.setXYZW(count++, 1 - particle.life / particle.duration, particle.seed, particle.kind, particle.size);
    }
    mesh.visible = count > 0;
    mesh.geometry.instanceCount = count;
    if (count) state.needsUpdate = center.needsUpdate = true;
  };
}
