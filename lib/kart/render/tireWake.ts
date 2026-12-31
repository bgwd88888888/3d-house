import {
  DynamicDrawUsage, Float32BufferAttribute, InstancedBufferAttribute, InstancedBufferGeometry,
  Mesh, ShaderMaterial, Vector3, type Group,
} from "three";
import type { CircuitId } from "../circuits";
import type { SurfaceKind } from "../courseThemes";
import type { Driver } from "../grid";
import { clamp } from "../track";
import { randomSource } from "./geometry";

const capacity = 64;
const sprite = {
  SMOKE: 0, SNOW: 1, SAND: 2, MAPLE: 3, DROP: 4, GRASS: 5, MUD: 6, EMBER: 7,
  BUBBLE: 8, GLINT: 9, ION: 10, ICE: 11,
};

// The first particle is the characteristic spray. Mix in a second material
// on loose surfaces without switching the entire live pool at a zone edge.
interface WakeStyle { kind: number; rate: number; mix?: number }
const zones: Record<SurfaceKind, WakeStyle> = {
  water: { kind: sprite.DROP, rate: 76, mix: sprite.SNOW },
  sand: { kind: sprite.SAND, rate: 48, mix: sprite.MUD },
  draft: { kind: sprite.ION, rate: 34 },
  gutter: { kind: sprite.DROP, rate: 65, mix: sprite.MAPLE },
  ice: { kind: sprite.ICE, rate: 53, mix: sprite.SNOW },
  lantern: { kind: sprite.GLINT, rate: 36 },
  grass: { kind: sprite.GRASS, rate: 45, mix: sprite.MUD },
  current: { kind: sprite.BUBBLE, rate: 44 },
  cloud: { kind: sprite.SNOW, rate: 45, mix: sprite.GLINT },
  magma: { kind: sprite.EMBER, rate: 49, mix: sprite.SAND },
  moss: { kind: sprite.MUD, rate: 38, mix: sprite.GRASS },
  magnet: { kind: sprite.ION, rate: 54 },
};
const asphalt = { kind: sprite.SMOKE, rate: 0 };
const roadside: Partial<Record<CircuitId, WakeStyle>> = {
  frost: { kind: sprite.SNOW, rate: 33 },
  mesa: { kind: sprite.SAND, rate: 15 },
  maple: { kind: sprite.MAPLE, rate: 11 },
  metro: { kind: sprite.DROP, rate: 15 },
};

function particles(root: Group) {
  const geometry = new InstancedBufferGeometry();
  geometry.setAttribute("position", new Float32BufferAttribute([-1,-1,0, 1,-1,0, 1,1,0, -1,1,0], 3));
  geometry.setIndex([0,1,2,0,2,3]);
  const center = new InstancedBufferAttribute(new Float32Array(capacity * 3), 3).setUsage(DynamicDrawUsage);
  const state = new InstancedBufferAttribute(new Float32Array(capacity * 4), 4).setUsage(DynamicDrawUsage);
  geometry.setAttribute("center", center);
  geometry.setAttribute("state", state);
  const mesh = new Mesh(geometry, new ShaderMaterial({
    defines: sprite,
    transparent: true, depthWrite: false,
    vertexShader: `
      attribute vec3 center;
      attribute vec4 state;
      varying vec2 st;
      varying vec4 tint;
      void main(){
        float t = state.x, seed = state.y;
        int kind = int(state.z);
        float a = seed * 13. + t * (4. + seed * 6.);
        vec2 corner = position.xy;
        float size = (.23 + t * .94) * state.w;
        vec3 color = vec3(.77,.81,.92);
        float opacity = .32;
        if (kind == DROP || kind == BUBBLE) {
          if (kind == DROP) corner.x *= .34 + .27 * seed;
          size = (.068 + .097 * seed) * state.w;
          color = mix(vec3(.18,.62,1.), vec3(.78,1.,1.), seed);
          opacity = .87;
        } else if (kind == GRASS || kind == MUD) {
          if (kind == GRASS) corner.x *= .23 + .14 * seed;
          size = (kind == GRASS ? .198 : .111) * (.53 + seed);
          color = kind == GRASS ? vec3(.22 + seed*.21,.36 + seed*.51,.018) : vec3(.17,.068,.031) * (.7 + seed);
          opacity = .94;
        } else if (kind == EMBER || kind == GLINT || kind == ION || kind == ICE) {
          corner.x *= kind == ION ? .13 : .37;
          size = (.083 + seed * .111) * (kind == ION ? 1.7 : 1.);
          color = kind == EMBER ? vec3(1., .043 + seed*.47, .003) :
            kind == GLINT ? vec3(1., .44 + seed*.43, .12) :
            kind == ION ? mix(vec3(.76,.19,1.),vec3(.08,1.,.91),seed) : vec3(.27 + seed*.4,.9,1.);
          opacity = 1.;
        } else if (kind == MAPLE) {
          corner.x *= max(.13, abs(cos(a * 1.7)));
          size = .105 + seed * .087;
          color = vec3(1., .045 + seed * .38, .007);
          opacity = .96;
        } else if (kind == SAND) {
          size *= .48 + .43 * seed;
          color = vec3(.94,.52,.24);
          opacity = .42;
        } else if (kind == SNOW) {
          size *= .17 + .62 * seed;
          color = vec3(.83,.95,1.);
          opacity = .74;
        }
        tint = vec4(color, opacity * (1. - smoothstep(.14,1.,t)));
        vec4 eye = modelViewMatrix * vec4(center,1.);
        vec2 spun = mat2(cos(a),sin(a),-sin(a),cos(a)) * corner;
        eye.xy += spun * size;
        // Lift soft particles off the deck and feather their contact edge.
        if (kind <= SAND) eye.y += size * .42;
        st = kind <= SAND ? spun : position.xy;
        if (kind == MAPLE) st.x += 3.;
        else if (kind == DROP || kind == BUBBLE) st.x += 6.;
        else if (kind > MAPLE) st.x += 9.;
        gl_Position = projectionMatrix * eye;
      }`,
    fragmentShader: `
      varying vec2 st;
      varying vec4 tint;
      void main(){
        float alpha;
        if (st.x > 7.5) {
          vec2 p = abs(st - vec2(9.,0.));
          alpha = 1. - smoothstep(.77,1.,p.x + p.y);
        } else if (st.x > 4.5) {
          vec2 p = st - vec2(6.,0.);
          float r = dot(p,p);
          float rim = .18 + .7 * smoothstep(.45,.84,r);
          float gleam = 1. - smoothstep(.01,.16,dot(p+vec2(.36,-.4),p+vec2(.36,-.4)));
          alpha = min(1.,rim + gleam) * (1. - smoothstep(.8,1.,r));
        } else if (st.x > 1.5) {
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
    position: new Vector3(), velocity: new Vector3(), up: new Vector3(), life: 0, duration: 0, seed: 0, kind: 0, size: 0,
  }));
  const surface = roadside[id] ?? asphalt;
  const forward = new Vector3();
  let cursor = 0, pending = 0, airborne = false;
  return (car: Driver, dt: number, outdoors: boolean, detail: number, zone?: SurfaceKind) => {
    const speed = clamp((car.speed - 12) / 38, 0, 1);
    const slip = Math.abs(car.slide) * speed;
    const { kind, rate, mix }: WakeStyle = zone ? zones[zone] : outdoors ? surface : asphalt;
    const touchdown = airborne && !car.height;
    airborne = car.height > 0;
    if (!airborne) pending += detail * (dt * (speed * rate + slip * 91) + (touchdown ? 14 : 0));
    pending = Math.min(capacity, pending);
    if (pending >= 1) {
      rig.updateWorldMatrix(true, false);
      forward.set(0, 0, -1).transformDirection(rig.matrixWorld);
    }
    for (; pending >= 1; pending--) {
      const particle = pool[cursor];
      const side = cursor % 2 ? 1 : -1;
      cursor = (cursor + 1) % capacity;
      particle.kind = mix !== undefined && random() < .28 ? mix :
        zone || slip < .15 || random() < .65 ? kind : sprite.SMOKE;
      particle.seed = random();
      particle.duration = particle.life = 0.23 + random() * 0.24;
      particle.size = 0.69 + slip * 0.73 + (touchdown ? 0.5 : 0);
      particle.position.set(side * (0.95 + random() * 0.18), 0.092, 1.2 + random() * 0.34).applyMatrix4(rig.matrixWorld);
      particle.up.set(0, 1, 0).transformDirection(rig.matrixWorld);
      particle.velocity.set(side * (1.4 + random() * 3.8), 1.4 + random() * (touchdown ? 6 : 3), 0.6 + random() * 3);
      particle.velocity.transformDirection(rig.matrixWorld).multiplyScalar(3.2 + random() * 3);
      particle.velocity.addScaledVector(forward, car.speed * (0.33 + random() * 0.23));
    }
    let count = 0;
    for (const particle of pool) {
      if (particle.life <= 0) continue;
      particle.life -= dt;
      const pull = particle.kind === sprite.BUBBLE || particle.kind === sprite.EMBER ? -3 :
        particle.kind === sprite.SMOKE ? 2 : 8;
      particle.velocity.addScaledVector(particle.up, -dt * pull);
      const p = particle.position.addScaledVector(particle.velocity, dt);
      center.setXYZ(count, p.x, p.y, p.z);
      state.setXYZW(count++, 1 - particle.life / particle.duration, particle.seed, particle.kind, particle.size);
    }
    mesh.visible = count > 0;
    mesh.geometry.instanceCount = count;
    if (count) state.needsUpdate = center.needsUpdate = true;
  };
}
