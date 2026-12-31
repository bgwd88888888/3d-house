import { BufferGeometry, DoubleSide, Float32BufferAttribute, Mesh, MeshLambertMaterial, RepeatWrapping } from "three";
import { roadPosition } from "../track";
import { canvasMap, randomSource } from "./geometry";
import { sides, type Scenery } from "./scenery";
import { stone } from "./rockyShoulder";

function beachSurface({ animations }: Scenery) {
  const random = randomSource(201);
  const map = canvasMap(512, 256, c => {
    c.fillStyle = "#e3d7bd";
    c.fillRect(0, 0, 512, 256);
    for (let i = 0; i < 8700; i++) {
      c.fillStyle = i % 2 ? "#fffdf09a" : "#8e695750";
      c.fillRect(random() * 512, random() * 256, 0.6 + random() * 3.5, 0.5 + random() * 1.5);
    }
    for (let i = 0; i < 165; i++) {
      c.strokeStyle = i % 3 ? "#fff8d556" : "#b9947566";
      const x = random() * 512, y = random() * 256;
      c.beginPath();
      c.moveTo(x, y);
      c.quadraticCurveTo(x + 16, y - 4, x + 36, y + 1);
      c.stroke();
    }
  });
  map.wrapS = RepeatWrapping;
  const material = new MeshLambertMaterial({ map, side: DoubleSide });
  const time = { value: 0 };
  if (!matchMedia("(prefers-reduced-motion: reduce)").matches) animations.push(t => { time.value = t; });
  material.onBeforeCompile = shader => {
    shader.uniforms.tide = time;
    shader.fragmentShader = "uniform float tide;\n" + shader.fragmentShader.replace("#include <map_fragment>", `
      #include <map_fragment>
      vec2 coast = vMapUv;
      float crest = coast.y + .043 * sin(coast.x * 6.28 + tide * 1.64)
        + .015 * cos(coast.x * 25.13 - tide) + .05 * sin(tide * 1.11) + .07 * (diffuseColor.r - .73);
      float wet = smoothstep(.41,.61,crest);
      vec3 sand = diffuseColor.rgb * mix(vec3(1.3,1.04,.68),vec3(.94,.69,.47),wet);
      vec3 pool = mix(vec3(.16,.85,.72),vec3(.006,.55,.69),smoothstep(.63,.98,coast.y));
      float froth = 1. - smoothstep(.016,.066,abs(crest-.615));
      float lace = smoothstep(.65,.87,diffuseColor.r) * (1. - smoothstep(.008,.088,abs(crest-.724)));
      diffuseColor.rgb = mix(mix(sand,pool,smoothstep(.58,.665,crest)),vec3(.88,1.,.97),max(froth,lace));
    `);
  };
  return material;
}

// Trace only the low, open stretches. Narrow each cove to the foot of
// the embankment at both ends and sink the last row through the sea.
export function shoreline(world: Scenery) {
  const { track, root, clear, parts } = world;
  const reef = [stone(36, "#395057", "#9e9c8e"), stone(71, "#274957", "#89a49c"), stone(22, "#584f46", "#dfc8a4")];
  const random = randomSource(317);
  parts.root.identity();
  const positions: number[] = [], uv: number[] = [], index: number[] = [];
  function cove(start: number, end: number, s: number) {
    if (end - start < 26) return;
    for (let d = start; d <= end; d += 4) {
      const p = track.at(d);
      const foot = p.y + s * p.width * p.bank;
      const span = Math.min(1, (d - start) / 25, (end - d) / 25);
      const reach = span * (12.6 + 2.2 * Math.cos(d * 0.061) + 1.7 * Math.sin(d * 0.173));
      if (span > 0.8 && random() < 0.16) {
        const anchor = roadPosition(p, s * (p.width + 13 + reach));
        const scale = 1.1 + random() * 2.3;
        for (let k = 0; k < 5; k++) {
          const { shape, colors } = reef[k % reef.length];
          const r = k ? .43 + random() * scale * .48 : scale;
          const a = k * 2.4, offset = k ? scale * (1.2 + random() * .53) : 0;
          parts.add(shape, colors, [anchor.x + Math.cos(a) * offset, -1.57, anchor.z + Math.sin(a) * offset],
            [r, r * (.54 + random() * .81), r * .9], [0, a + d, .14]);
        }
      }
      const profile = [[7, foot - 2.9, 0], [10.9, foot - 2.54, .14], [11.6 + reach * .36, 0.34, .4],
        [11.8 + reach * .72, -1.32, .58], [12 + reach, -1.51, .8], [12.1 + reach * 1.24, -1.69, 1]];
      const n = profile.length;
      for (const [x, y, v] of profile) {
        const point = roadPosition(p, s * (p.width + x));
        const i = positions.length / 3;
        positions.push(point.x, y, point.z);
        uv.push(d / 20, v);
        if (d === start || v === 0) continue;
        if (s > 0) index.push(i-n-1, i-n, i, i-n-1, i, i-1);
        else index.push(i-n-1, i, i-n, i-n-1, i-1, i);
      }
    }
  }
  for (const s of sides) {
    let start = 0;
    for (let d = 0; d < track.length; d += 4) {
      const p = track.at(d);
      const open = p.y < 17 && s * p.bend < .019 && !track.inTunnel(d) && !track.onBridge(d)
        && !track.nearFork(d,s) && d + 4 < track.length;
      const point = roadPosition(p, s * (p.width + 21));
      if (open && clear(point.x, point.z, 8)) continue;
      cove(start, d - 4, s);
      start = d + 4;
    }
  }
  const geometry = new BufferGeometry();
  geometry.setAttribute("position", new Float32BufferAttribute(positions, 3));
  geometry.setAttribute("uv", new Float32BufferAttribute(uv, 2));
  geometry.setIndex(index);
  geometry.computeVertexNormals();
  const beach = new Mesh(geometry, beachSurface(world));
  beach.receiveShadow = true;
  root.add(beach);
  parts.finish(root);
}
