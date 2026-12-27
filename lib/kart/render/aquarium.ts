import {
  BufferGeometry, DoubleSide, Float32BufferAttribute, Group, Mesh, ShaderMaterial,
  SphereGeometry, TorusGeometry,
} from "three";
import { roadPosition } from "../track";
import { panel, shell } from "./coachwork";
import { Parts, randomSource } from "./geometry";
import { align } from "./road";
import { sides, type Scenery } from "./scenery";

function lagoon({ root, track, animations }: Scenery, start: number, end: number) {
  const pos: number[] = [], indices: number[] = [], uv: number[] = [];
  const rings = Math.ceil((end - start) / 2.5), steps = 28;
  for (let i = 0; i <= rings; i++) {
    const p = track.at(start + (end - start) * i / rings);
    for (let j = 0; j <= steps; j++) {
      const a = j / steps * Math.PI;
      const r = i === 0 || i === rings ? p.width + 2.3 : 19;
      pos.push(...roadPosition(p, Math.cos(a) * r, Math.sin(a) * r - 0.9).toArray());
      uv.push(i / rings, j / steps);
      const k = i * (steps + 1) + j;
      if (i && j) indices.push(k - steps - 2, k - 1, k, k, k - steps - 1, k - steps - 2);
    }
  }
  const geometry = new BufferGeometry();
  geometry.setAttribute("position", new Float32BufferAttribute(pos, 3));
  geometry.setAttribute("uv", new Float32BufferAttribute(uv, 2));
  geometry.setIndex(indices);
  const water = new ShaderMaterial({
    side: DoubleSide,
    uniforms: { time: { value: 0 } },
    vertexShader: `
      varying vec2 st;
      void main() {
        st = uv;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.);
      }`,
    fragmentShader: `
      varying vec2 st;
      uniform float time;
      void main() {
        float h = sin(st.y * 3.14159);
        vec2 q = st * vec2(49.,27.);
        float ray = sin(q.x*1.8 + h*7. + .8*sin(5.*q.x+time) + .5*time);
        vec3 rgb = mix(vec3(.003,.044,.25),vec3(.008,.61,.85), h*h);
        rgb += vec3(.02,.15,.185)*pow(.5+.5*ray,4.)*h;
        q += .45 * sin(q.yx*3.8+time);
        float vein = abs(sin(q.x*2. + time) + sin(q.y*2.2 - .65*time));
        rgb += vec3(.38,.55,.62) * (1.-smoothstep(.01,.4,vein))*pow(h,9.);
        gl_FragColor = vec4(rgb,1.);
        #include <colorspace_fragment>
      }`,
  });
  root.add(new Mesh(geometry, water));
  animations.push(time => { water.uniforms.time.value = time; });
}

function shark(world: Scenery, d: number, phase: number) {
  const { lit, neon, track, root, animations } = world;
  const fish = new Parts(lit, true);
  const blue = "#2460a3";
  shell(fish, blue, [[-4.9,0,0,1.43,0.682],[-4.21,0,0.134,2.418,1.485],[-2.67,0,0.197,2.839,2.04],
    [-0.53,0,0.162,2.358,1.848],[2.88,0,-0.042,0.756,0.714],[4.08,0,0.058,0.234,0.304]]);
  fish.sphere("#b2edff", [0,-0.406,-1.82], [1.295,0.603,3.16]);
  panel(fish, blue, [[0,0.95,-1.2],[0,2.43,0.43],[0,0.75,0.83]]);
  for (const s of sides) {
    panel(fish, blue, [[0.8*s,0,-2.78],[3.76*s,-0.61,0.94],[1.04*s,-0.28,-0.45]]);
    fish.sphere("#0a183a", [s*1.22,0.095,-4.127], [0.166,0.166,0.209]);
    for (let i = 0; i < 9; i++) {
      const z = i*0.59 - 3.15;
      const edge = i < 4 ? 1.389 - i*0.04 : 1.306 - (i-3)*0.143;
      fish.sphere("#88dbfa", [s*edge,0.28 + (i%2)*0.163,z], [0.079,0.09,0.11], undefined, neon);
    }
  }
  const tail = new Parts(lit);
  panel(tail, blue, [[0,0,0],[0,2.33,1.93],[0,0.06,1.071],[0,-1.663,1.986]]);
  const fin = tail.group();
  fin.position.set(0,0,3.74);
  const node = fish.group();
  node.add(fin);
  const frame = new Group();
  frame.applyMatrix4(align(track.at(d)));
  frame.add(node);
  root.add(frame);
  animations.push(time => {
    node.position.set(Math.sin(time * 0.38 + phase) * 6.4, 12.6 + Math.cos(time + phase)*0.74, 0);
    node.rotation.set(0.12, 1.21 + 0.18 * Math.sin(time + phase), 0.23);
    fin.rotation.y = Math.sin(time*3.5) * 0.52;
  });
}

function shoals(world: Scenery, start: number, end: number) {
  const { track, root, animations, neon } = world;
  const small = new SphereGeometry(1, 7, 5);
  const rand = randomSource(4409);
  for (const s of sides) {
    const fish = new Parts(neon);
    for (let i = 0; i < 100; i++) {
      const d = start + 9 + (end - start - 18) * rand();
      const h = 2.2 + rand() * 7.76;
      const size = 0.34 + rand() * 0.74;
      const color = ["#ffaf2c", "#ff7485", "#70ebff", "#b5fff7"][i % 4];
      fish.root.copy(align(track.at(d), s * (11.59 + rand() * 3.5), h));
      fish.add(small, color, [0,0,0], [size*0.56,size*0.305,0.161]);
      fish.add(small, "#132854", [-s*size*0.27,size*0.085,0.147], [0.051,0.051,0.051]);
      panel(fish, color, [[size*s*0.37,0,0],[size*s*0.946,size*0.34,0],[size*s*0.92,-size*0.34,0]]);
    }
    const node = fish.group();
    root.add(node);
    animations.push(t => {
      node.position.y = 0.58 * Math.sin(t*1.52+s);
      node.position.z = 1.12 * Math.cos(t*0.68+s);
    });
  }
}

export function aquarium(world: Scenery) {
  const { track, root, lit, neon } = world;
  const [start, end] = track.circuit.tunnels[0].map(f => f * track.length);
  lagoon(world, start, end);
  shoals(world, start, end);
  shark(world, start + 25, 0);
  shark(world, end - 27, Math.PI);
  const frames = new Parts(lit);
  const arch = new TorusGeometry(1, 0.027, 5, 28, Math.PI);
  const reef = new SphereGeometry(1, 6, 4);
  const random = randomSource(799);
  const spans = Math.ceil((end - start) / 14);
  for (let i = 0; i <= spans; i++) {
    const p = track.at(start + i * (end-start)/spans);
    frames.root.copy(align(p));
    const w = p.width + 1.59;
    frames.add(arch, "#11528a", [0,0,0], [w,11.23,12]);
    frames.add(arch, i%2 ? "#73faff" : "#ffffff", [0,0,0.22], [w-0.084,11.038,7], undefined, neon);
    for (const s of sides) {
      for (let j = 0; j < 12; j++) {
        const h = 1 + random() * 2.7;
        frames.add(reef, ["#ff6760","#47c5b9","#9461ee","#ffb420"][j%4],
          [s * (w + random()*2), h * 0.5, 0.8*j], [0.33,h * 0.5,0.46], [0,0,random() - 0.5]);
      }
    }
  }
  frames.finish(root, false, false);
}
