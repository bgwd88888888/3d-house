import {
  BufferAttribute, BufferGeometry, Color, DoubleSide, MeshLambertMaterial, Vector3,
} from "three";
import { clamp, lerp } from "../../track";
import type { Scenery } from "../scenery";
import { addHills, smoothHills } from "../terrain";
import { groundMap } from "../surfaceMap";

type Biome = "meadow" | "reef" | "forest" | "basalt";
const biomeColors = {
  meadow: ["#465827", "#81a640", "#d2b753", "#c88c58"],
  forest: ["#133734", "#27674b", "#73a249", "#a9b566"],
  reef: ["#092852", "#0a4c68", "#19727b", "#3d978c"],
  basalt: ["#181329", "#39202c", "#653033", "#ab4936"],
};

const step = 8;

// Fit a height field to both routes at once. Use an upper bound around each
// ribbon so the ground cannot cover the lower road at a switchback.
export function landform({ root, track, random }: Scenery, biome: Biome) {
  const pts = track.samples;
  const low = new Vector3(Infinity, Infinity, Infinity), high = low.clone().negate();
  for (const p of pts) {
    low.x = Math.min(low.x,p.x); low.z = Math.min(low.z,p.z);
    high.x = Math.max(high.x,p.x); high.z = Math.max(high.z,p.z);
  }
  const pad = 330;
  const x0 = low.x - pad, z0 = low.z - pad;
  const w = Math.ceil((high.x - low.x + pad * 2) / step) + 1;
  const h = Math.ceil((high.z - low.z + pad * 2) / step) + 1;
  const height = new Float32Array(w * h);
  const weight = new Float32Array(w * h);
  const cap = new Float32Array(w * h).fill(Infinity);
  const shore = new Float32Array(w * h).fill(Infinity);
  const [from, to] = track.circuit.bridge;
  const deep = biome === "reef", volcanic = biome === "basalt";
  const level = deep ? -58 : volcanic ? 1 : 2;
  for (const samples of [pts, ...track.cuts.map(cut => cut.samples)]) {
    for (let k = 0; k < samples.length; k += 6) {
      const p = samples[k], u = k / samples.length;
      const ix = Math.round((p.x - x0) / step), iz = Math.round((p.z - z0) / step);
      const ravine = samples === pts && (track.gapAt(u * track.length) || (u > from && u < to));
      const bed = p.y - (ravine ? 76 : deep ? 29 : volcanic ? 6 : 2.65);
      for (let dz = -16; dz <= 16; dz++) for (let dx = -16; dx <= 16; dx++) {
        const i = (dz + iz) * w + dx + ix;
        const r2 = (x0 + (ix + dx) * step - p.x) ** 2 + (z0 + (iz + dz) * step - p.z) ** 2;
        if (r2 > 128 ** 2) continue;
        const blend = ((1 - r2 / 128 ** 2) / (81 + r2)) ** 2;
        height[i] += bed * blend;
        weight[i] += blend;
        if (r2 < shore[i]) shore[i] = r2;
        if (r2 < 27 ** 2) cap[i] = Math.min(cap[i], bed - 0.49 + Math.max(0, r2 - 235) * 0.026);
      }
    }
  }
  const colors = biomeColors[biome].map(hex => new Color(hex));
  const shade = new Color();
  const pos = new Float32Array(w*h*3), tint = new Float32Array(pos.length), uv = new Float32Array(w*h*2);
  for (let j=0; j<h; j++) for (let i=0; i<w; i++) {
    const x = x0 + i * step, z = z0 + j * step, k = j * w + i;
    const distance = Math.sqrt(shore[k]);
    const bank = Math.sin(x*0.035 + Math.cos(z*0.014)) + Math.cos(z*0.044 + Math.sin(x*0.026)*2);
    const noise = Math.sin(z*0.134+x*0.057) + Math.cos(x*0.111-z*0.037) + random() - 0.5;
    const blend = clamp((distance - 20)/110,0,1);
    const edge = clamp((distance - 13)/34, 0,1);
    const delta = (bank * (volcanic ? 13 : 7) + noise * (biome === "meadow" ? 1.2 : 3.6)) * edge;
    const channel = Math.sin(x*0.014+Math.cos(z*0.021)*1.6+Math.sin(z*0.011)*2.6);
    const bed = level + (volcanic ? -13 : deep ? -19 : 13 - 27 * Math.exp(-channel*channel*7)) + 6*Math.sin(0.016*x+0.007*z);
    const y = Math.min(cap[k], lerp(weight[k] ? height[k]/weight[k] : bed, bed, blend*blend*(3-2*blend)) + delta);
    const color = clamp(1.45+0.62*bank+0.256*noise + Math.cos(0.07*x-0.05*z)*0.37,0,2.999);
    const n = Math.floor(color);
    shade.copy(colors[n]).lerp(colors[n+1],color-n);
    height[k] = y;
    pos.set([x,y,z],k*3);
    tint.set([shade.r,shade.g,shade.b],k*3);
    uv.set([x/14,z/14],k*2);
  }
  const mat = new MeshLambertMaterial({ side: DoubleSide, vertexColors: true, map: groundMap(track) });
  mat.color.multiplyScalar(biome === "meadow" ? 1.51 : 1.34);
  // Chunk boundaries share edge samples and normals, but only nearby patches draw.
  const geo = new BufferGeometry();
  geo.setAttribute("position", new BufferAttribute(pos,3));
  geo.setAttribute("color", new BufferAttribute(tint,3));
  geo.setAttribute("uv", new BufferAttribute(uv,2));
  smoothHills(geo,w,h);
  const facing = geo.getAttribute("normal");
  const cliff = new Color(biome === "meadow" ? "#655849" : deep ? "#103551" : volcanic ? "#391b27" : "#265147");
  for (let k=0;k<height.length;k++) {
    const slope = 1-clamp(facing.getY(k),0,1);
    const mix = clamp((slope-0.16)*1.43,0,0.87);
    if (mix > 0) {
      shade.fromArray(tint,k*3).lerp(cliff,mix).multiplyScalar(0.94 + 0.218*Math.sin(height[k]*0.327) + 0.28*random());
      shade.toArray(tint,k*3);
    }
    uv[k*2+1] += height[k]/14;
  }
  addHills(root,geo,w,h,mat);
  return (x: number, z: number) => {
    const u = clamp((x-x0)/step,0,w-1.001), v = clamp((z-z0)/step,0,h-1.001);
    const i = Math.floor(u), j = Math.floor(v);
    const k = j*w+i, a = u-i, b = v-j;
    if (a+b < 1) return height[k]+(height[k+1]-height[k])*a+(height[k+w]-height[k])*b;
    return height[k+w+1]+(height[k+w]-height[k+w+1])*(1-a)+(height[k+1]-height[k+w+1])*(1-b);
  };
}
