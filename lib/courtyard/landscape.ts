/**
 * 街坊以外的大地：城区地面、郊野与西山，树木公告板，以及泥土类材质。
 */
import * as THREE from "three";
import { Builder, type Rgb } from "@/lib/courtyard/builder";
import { COMPOUND, VIEWPOINTS } from "@/lib/courtyard/layout";
import { PAGODA_HILL, type Footprint, type Neighbourhood, type YardPlot } from "@/lib/courtyard/neighbourhood";
import { cuts, LANES, PEBBLES, sheet } from "@/lib/courtyard/paving";
import type { SharedUniforms } from "@/lib/cottage/grass";
import { fbm2, seeded, smoothstep } from "@/lib/cottage/random";
import { NOISE_GLSL } from "@/lib/cottage/terrain";

/** 城区地面贴图覆盖的半宽；其外房屋掠射角已看不到地面。 */
const MASK_HALF = 300;
const MASK_RESOLUTION = 2048;
const OUTER = 2800;

/** 城内平坦，八百米外渐成浅丘；西、北两面是层叠的西山与军都山。 */
export function landHeight(x: number, z: number): number {
  const r = Math.hypot(x, z);
  const mound = PAGODA_HILL.height * (1 - smoothstep(0.18, 1, Math.hypot(x - PAGODA_HILL.x, z - PAGODA_HILL.z) / PAGODA_HILL.radius));
  if (r < 830) return mound;
  const rolling = (fbm2(x * 0.004 + 3, z * 0.004 - 7, 3) - 0.42) * 14 * smoothstep(830, 1300, r);
  const bearing = Math.atan2(x, -z);
  // 山势以西北为主峰，向东、向南低下去。
  const west = 0.16 + 0.84 * smoothstep(-0.35, 0.75, Math.cos(bearing + 0.75));
  const fold = 1 - Math.abs(fbm2(x * 0.0021 - 11, z * 0.0021 + 5, 4) * 2 - 1);
  const spur = 1 - Math.abs(fbm2(x * 0.0056 + 21, z * 0.0056, 3) * 2 - 1);
  const front = smoothstep(1150, 1560, r) * (1 - smoothstep(1650, 1950, r) * 0.55) * 46;
  const back = smoothstep(1750, 2500, r) * 128;
  return rolling + west * (front * (0.35 + fold * 0.5 + spur * 0.4) + back * (0.3 + fold * 0.75 + spur * 0.16));
}

/** 内圈平铺，院落处留洞；外圈为极坐标网格，由方形城区过渡到圆形天际。 */
export function buildLand(): THREE.BufferGeometry {
  const b = new Builder();
  const { street, side, north } = LANES;
  const paved = (x: number, z: number, grow: number) =>
    (Math.abs(x) < side + grow && z > north - grow && z < 50.5 + grow) || (Math.abs(x) < street + grow && z > 41.2 - grow && z < 50.5 + grow);
  const flat = { part: "plaster" as const, color: (): Rgb => [1, 1, 1], uv: (x: number, z: number) => [x, z] as const };
  const xs = cuts(-MASK_HALF, MASK_HALF, 100, [-street, -street + 0.5, -side, -side + 0.5, -19.8, 19.8, side - 0.5, side, street - 0.5, street]);
  const zs = cuts(-MASK_HALF, MASK_HALF, 100, [north, north + 0.5, -41.2, 41.2, 41.7, 50.0, 50.5]);
  sheet(b, xs, zs, { ...flat, y: (x, z) => (paved(x, z, -0.3) ? -0.3 : -0.012) },
    (i, j) => Math.abs(xs[i] + xs[i - 1]) / 2 > 19.8 || Math.abs(zs[j] + zs[j - 1]) / 2 > 41.2);
  const rings = 74, sectors = 224;
  const ids: number[][] = [];
  for (let ring = 0; ring <= rings; ring += 1) {
    const t = ring / rings;
    ids.push(Array.from({ length: sectors + 1 }, (_, s) => {
      const angle = (s / sectors) * Math.PI * 2, c = Math.cos(angle), q = Math.sin(angle);
      const square = (MASK_HALF - 2) / Math.max(Math.abs(c), Math.abs(q));
      const radius = square + (OUTER - square) * Math.pow(t, 1.25);
      const [x, z] = [c * radius, q * radius];
      const y = (px: number, pz: number) => landHeight(px, pz) - 0.012;
      const e = 6;
      const n = new THREE.Vector3(y(x - e, z) - y(x + e, z), 2 * e, y(x, z - e) - y(x, z + e)).normalize();
      return b.vertex("plaster", x, y(x, z), z, n.x, n.y, n.z, x, z);
    }));
  }
  for (let ring = 1; ring <= rings; ring += 1) {
    for (let s = 1; s <= sectors; s += 1) {
      const [a, c, d, e] = [ids[ring - 1][s - 1], ids[ring - 1][s], ids[ring][s], ids[ring][s - 1]];
      b.triangle("plaster", a, c, d);
      b.triangle("plaster", a, d, e);
    }
  }
  return b.build()[0].geometry;
}

type Tree = { x: number; z: number; height: number };
const SUN = { x: -0.848, z: -0.53, reach: 1.327 } as const;

/**
 * 城区地面图：R 环境遮蔽，G 日光是否可达，B 天井铺砖，按房屋与树木的占地画出。
 * 远处不在投影贴图范围内，全靠它让房屋落在地上。
 */
export function paintCityMask({ houses, plots }: Pick<Neighbourhood, "houses" | "plots">, trees: readonly Tree[]): THREE.CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = MASK_RESOLUTION;
  // 模糊滤镜在显卡画布上每次填充都新建图层，会拖垮正在渲染的主画布；这里只画一次，用软件画布。
  const context = canvas.getContext("2d", { willReadFrequently: true })!;
  const scale = MASK_RESOLUTION / (MASK_HALF * 2);
  context.fillStyle = "rgb(255,255,0)";
  context.fillRect(0, 0, MASK_RESOLUTION, MASK_RESOLUTION);
  context.setTransform(scale, 0, 0, scale, MASK_RESOLUTION / 2, MASK_RESOLUTION / 2);
  const corners = ({ x, z, yaw }: { x: number; z: number; yaw: number }, hx: number, hz: number) => {
    const [c, s] = [Math.cos(yaw), Math.sin(yaw)];
    return [[-hx, -hz], [hx, -hz], [hx, hz], [-hx, hz]].map(([u, v]) => [x + c * u + s * v, z - s * u + c * v]);
  };
  const near = ({ x, z }: { x: number; z: number }) => Math.max(Math.abs(x), Math.abs(z)) < MASK_HALF + 12;
  const trace = (points: number[][]) => {
    points.forEach(([x, z], i) => (i ? context.lineTo(x, z) : context.moveTo(x, z)));
    context.closePath();
  };
  const paint = (style: string, mode: GlobalCompositeOperation, blur: number, draw: () => void) => {
    context.fillStyle = style;
    context.globalCompositeOperation = mode;
    context.filter = blur ? `blur(${blur}px)` : "none";
    context.beginPath();
    draw();
    context.fill("nonzero");
  };
  const lots = plots.filter(near), roofs = houses.filter(near);
  const yard = (green: boolean) => (plot: YardPlot) => { if (plot.green === green) trace(corners(plot, plot.w / 2 - 0.4, plot.d / 2 - 0.4)); };
  paint("rgb(255,255,255)", "lighten", 0, () => lots.forEach(yard(false)));
  paint("rgb(255,255,90)", "lighten", 0, () => lots.forEach(yard(true)));
  // 影子 = 檐口与屋脊两条轮廓沿日照方向的投影，与房屋占地一起取凸包。
  const cast = (house: Footprint) => {
    const shift = (points: number[][], h: number) => points.map(([x, z]) => [x + SUN.x * SUN.reach * h, z + SUN.z * SUN.reach * h]);
    const base = corners(house, house.length / 2, house.depth / 2 + 0.6);
    trace(hull([...base, ...shift(base, house.eave - 0.3), ...shift(corners(house, house.length / 2, 0.1), house.ridge)]));
  };
  paint("rgb(255,0,255)", "multiply", 1.1, () => roofs.forEach(cast));
  paint("rgb(150,255,255)", "multiply", 5, () => roofs.forEach((house) => trace(corners(house, house.length / 2 + 0.5, house.depth / 2 + 0.7))));
  paint("rgb(255,64,255)", "multiply", 2, () => {
    for (const tree of trees.filter(near)) {
      const h = tree.height * 0.62, r = tree.height * 0.27, turn = Math.atan2(SUN.z, SUN.x);
      const [x, z] = [tree.x + SUN.x * SUN.reach * h, tree.z + SUN.z * SUN.reach * h];
      context.moveTo(x + Math.cos(turn) * r * 1.5, z + Math.sin(turn) * r * 1.5);
      context.ellipse(x, z, r * 1.5, r, turn, 0, 6.2832);
    }
  });
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.NoColorSpace;
  texture.flipY = false;
  texture.anisotropy = 8;
  return texture;
}

function hull(points: number[][]): number[][] {
  const sorted = [...points].sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  const half = (list: number[][]) => list.reduce<number[][]>((out, p) => {
    while (out.length > 1) {
      const [a, b] = [out[out.length - 2], out[out.length - 1]];
      if ((b[0] - a[0]) * (p[1] - a[1]) - (b[1] - a[1]) * (p[0] - a[0]) > 0) break;
      out.pop();
    }
    out.push(p);
    return out;
  }, []);
  return [...half(sorted).slice(0, -1), ...half(sorted.reverse()).slice(0, -1)];
}

type EarthTextures = Record<"soil" | "soilNormal" | "grass", THREE.Texture>;

/** 花池、树池与胡同夯土。uv.x 为苔藓，uv.y 为卵石花街。 */
export function createEarthMaterial(textures: EarthTextures): THREE.MeshStandardMaterial {
  const material = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.96 });
  material.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, { tSoil: { value: textures.soil }, tSoilNormal: { value: textures.soilNormal }, tGrass: { value: textures.grass } });
    shader.vertexShader = shader.vertexShader
      .replace("#include <common>", "#include <common>\nvarying vec3 vGround;\nvarying vec2 vCover;")
      .replace("#include <begin_vertex>", "#include <begin_vertex>\nvGround = (modelMatrix * vec4(position, 1.0)).xyz;\nvCover = uv;");
    shader.fragmentShader = shader.fragmentShader
      .replace("#include <common>", /* glsl */ `#include <common>
        varying vec3 vGround;
        varying vec2 vCover;
        uniform sampler2D tSoil, tSoilNormal, tGrass;
        ${NOISE_GLSL}
        vec3 earthTilt = vec3(0.0);
        float earthRough = 0.96;
        // 卵石花街：每颗石子一个细胞，深浅按团花纹样挑选。
        vec3 pebbles(vec2 p, float fade, out vec3 tilt, out float gap) {
          vec2 q = p / 0.044, cell = floor(q);
          float best = 9.0, second = 9.0;
          vec2 centre = vec2(0.0), offset = vec2(0.0);
          for (int x = -1; x <= 1; x++) for (int y = -1; y <= 1; y++) {
            vec2 c = cell + vec2(x, y);
            vec2 o = c + 0.5 + (vec2(gHash(c), gHash(c + 71.0)) - 0.5) * 0.62;
            vec2 d = q - o;
            float turn = gHash(c + 13.0) * 6.28;
            vec2 e = mat2(cos(turn), -sin(turn), sin(turn), cos(turn)) * d * vec2(1.12, 0.86);
            float dist = dot(e, e);
            if (dist < best) { second = best; best = dist; centre = o; offset = d; } else second = min(second, dist);
          }
          gap = smoothstep(0.02, 0.16, sqrt(second) - sqrt(best));
          tilt = vec3(offset.x, 0.0, offset.y) * 1.25 * gap * fade;
          vec2 m = centre * 0.044 - vec2(0.4, -32.6);
          float r = length(m), a = atan(m.y, m.x);
          float petal = smoothstep(0.03, -0.03, abs(r - 0.72 - 0.26 * cos(a * 8.0)) - 0.07);
          float ring = step(abs(r - 1.32), 0.055) + step(abs(r - 1.82), 0.045) + step(r, 0.2);
          float pick = clamp(petal + ring, 0.0, 1.0);
          float tone = gHash(centre + 5.0);
          vec3 dark = mix(vec3(0.05, 0.053, 0.058), vec3(0.11, 0.105, 0.1), tone);
          vec3 light = mix(vec3(0.21, 0.2, 0.18), vec3(0.35, 0.335, 0.305), tone);
          vec3 rust = mix(vec3(0.1, 0.07, 0.055), vec3(0.15, 0.11, 0.085), tone);
          vec3 stone = mix(mix(dark, rust, step(0.88, gHash(centre + 29.0))), light, pick);
          return mix(vec3(0.06, 0.054, 0.045), stone, mix(0.8, gap, fade));
        }
      `)
      .replace("#include <map_fragment>", /* glsl */ `
        {
          vec2 wp = vGround.xz;
          // 浮土边缘：越往砖面上越稀，先填砖缝大小的洼处，再碎成土粒。
          if (vCover.y < -0.001) {
            float grains = gNoise(wp * 5.0) * 0.45 + gNoise(wp * 17.0) * 0.3 + gNoise(wp * 61.0) * 0.25;
            if (grains < 0.18 + 0.62 * smoothstep(0.0, 1.0, -vCover.y)) discard;
          }
          float blend = smoothstep(0.35, 0.65, gNoise(wp * 0.55));
          vec2 a = wp / 0.95, b = mat2(0.8, -0.6, 0.6, 0.8) * wp / 1.3 + 0.37;
          vec3 raw = mix(texture2D(tSoil, a).rgb, texture2D(tSoil, b).rgb, blend);
          // 原图是碎木屑，压低反差再掺细土粒，读作腐殖土。
          float crumbs = gNoise(wp * 46.0) * 0.55 + gNoise(wp * 113.0) * 0.45;
          float body = mix(0.074, dot(raw, vec3(0.4, 0.5, 0.1)), 0.42) * (0.55 + 0.9 * crumbs);
          vec3 soil = body * vec3(0.98, 0.87, 0.72) * mix(0.58, 1.0, gFbm(wp * 1.3));
          // 夯土面被踩平，只留细颗粒，颜色趋近均值。
          float packed = smoothstep(1.2, 1.7, vColor.r);
          soil = mix(soil, vec3(0.078, 0.072, 0.061) * (0.7 + 0.35 * gNoise(wp * 38.0) + 0.3 * gNoise(wp * 7.0)), packed * 0.8);
          vec3 tilt = (mix(texture2D(tSoilNormal, a).xyz, texture2D(tSoilNormal, b).xyz, blend) * 2.0 - 1.0);
          earthTilt = vec3(tilt.x, 0.0, -tilt.y) * mix(0.55, 0.3, packed);
          float grain = dot(texture2D(tGrass, wp / 0.62).rgb, vec3(0.3, 0.6, 0.1)) / 0.19;
          float mossy = smoothstep(0.42, 0.72, vCover.x + (gNoise(wp * 6.0) - 0.5) * 0.6 + (gNoise(wp * 23.0) - 0.5) * 0.55);
          vec3 moss = mix(vec3(0.024, 0.032, 0.014), vec3(0.052, 0.058, 0.028), gNoise(wp * 2.2) * 0.5 + gNoise(wp * 11.0) * 0.5) * clamp(grain * 1.25 - 0.2, 0.3, 1.9);
          vec3 ground = mix(soil, moss, mossy);
          if (vCover.y > ${(PEBBLES / 2).toFixed(1)}) {
            vec3 lean;
            float gap;
            float fade = 1.0 - smoothstep(0.35, 0.9, length(fwidth(wp)) / 0.044);
            ground = pebbles(wp, fade, lean, gap);
            earthTilt = lean;
            earthRough = mix(0.95, 0.52, gap * fade);
          }
          diffuseColor.rgb = ground;
        }
      `)
      .replace("#include <roughnessmap_fragment>", "float roughnessFactor = earthRough;")
      .replace("#include <normal_fragment_maps>", "normal = normalize(normal + (viewMatrix * vec4(earthTilt, 0.0)).xyz);");
  };
  material.customProgramCacheKey = () => "courtyard-earth";
  return material;
}

/** 城区与郊野地面：近处天井与胡同，远处田畴，再远是松柏覆盖的山坡。 */
export function createLandMaterial(shared: SharedUniforms, mask: THREE.Texture, strip: THREE.Texture): THREE.MeshStandardMaterial {
  const material = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.96 });
  material.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, { uSunDirection: shared.uSunDirection, tCity: { value: mask }, tStrip: { value: strip } });
    shader.vertexShader = shader.vertexShader
      .replace("#include <common>", "#include <common>\nvarying vec3 vGround;")
      .replace("#include <begin_vertex>", "#include <begin_vertex>\nvGround = (modelMatrix * vec4(position, 1.0)).xyz;");
    shader.fragmentShader = shader.fragmentShader
      .replace("#include <common>", /* glsl */ `#include <common>
        varying vec3 vGround;
        uniform vec3 uSunDirection;
        uniform sampler2D tCity, tStrip;
        ${NOISE_GLSL}
        float cityLit = 1.0, cityAo = 1.0;
      `)
      .replace("#include <map_fragment>", /* glsl */ `
        {
          vec2 wp = vGround.xz;
          float r = length(wp);
          vec2 at = wp / ${(MASK_HALF * 2).toFixed(1)} + 0.5;
          float within = step(max(abs(wp.x), abs(wp.y)), ${(MASK_HALF - 1).toFixed(1)});
          vec3 city = mix(vec3(0.6, 0.55, 0.4), texture2D(tCity, at).rgb, within);
          float patchy = gFbm(wp * 0.21), coarse = gFbm(wp * 0.031 + 7.0);
          vec3 lane = mix(vec3(0.084, 0.081, 0.074), vec3(0.136, 0.131, 0.118), patchy) * (0.85 + 0.3 * gNoise(wp * 1.9));
          // 门前这条胡同的条石路面一直铺出去，随胡同走势微弯。
          float street = 46.2 + 6.0 * sin(wp.x * 0.011) * smoothstep(60.0, 170.0, abs(wp.x));
          float slab = 1.0 - smoothstep(1.25, 1.45, abs(wp.y - street));
          vec2 joint = vec2(wp.x / 1.15 + gHash(vec2(floor((wp.y - street) / 0.62), 3.0)), (wp.y - street) / 0.62);
          lane = mix(lane, vec3(0.165, 0.163, 0.152) * (0.8 + 0.4 * gHash(floor(joint))), slab);
          vec3 brick = texture2D(tStrip, wp / 1.92).rgb * mix(0.42, 0.82, patchy);
          float tufts = gNoise(wp * 1.1) * 0.5 + gNoise(wp * 3.7) * 0.5;
          vec3 soil = mix(vec3(0.03, 0.042, 0.018), vec3(0.085, 0.079, 0.05), smoothstep(0.3, 0.7, patchy * 0.6 + tufts * 0.4)) * (0.7 + 0.6 * tufts);
          vec3 yard = mix(soil, brick, smoothstep(0.5, 0.8, city.b));
          vec3 ground = mix(lane, yard, smoothstep(0.12, 0.3, city.b));
          // 城外：菜畦、麦田与杂树，田块方向各异。
          vec2 field = mat2(0.96, -0.28, 0.28, 0.96) * wp * 0.0105 + gNoise(wp * 0.004) * 0.5;
          float kind = gHash(floor(field));
          vec3 crop = mix(vec3(0.05, 0.078, 0.022), vec3(0.125, 0.128, 0.05), kind) * (0.75 + 0.5 * coarse);
          ground = mix(ground, crop, smoothstep(420.0, 820.0, r + (coarse - 0.5) * 260.0));
          // 山坡：阳坡草黄，沟谷松柏深绿，偶露灰白岩面。
          float climb = smoothstep(3.0, 16.0, vGround.y);
          float woods = gFbm(wp * 0.017), tuft = gNoise(wp * 0.12);
          vec3 slope = mix(vec3(0.026, 0.042, 0.018), vec3(0.085, 0.09, 0.04), smoothstep(0.35, 0.7, woods)) * (0.6 + 0.8 * tuft);
          float steep = 1.0 - normalize(landNormal()).y;
          slope = mix(slope, vec3(0.16, 0.155, 0.14), smoothstep(0.11, 0.24, steep + (tuft - 0.5) * 0.1) * 0.55);
          ground = mix(ground, slope, climb);
          diffuseColor.rgb = ground;
          cityAo = mix(1.0, city.r, 1.0 - climb);
          // 投影贴图管得到的地方用真影子，其余用画好的；太阳压低后整条胡同都在阴影里。
          vec2 q = wp - vec2(0.0, 3.0);
          float cover = max(abs(dot(q, vec2(0.53, -0.848))) / 58.0, abs(dot(q, vec2(0.848, 0.53))) / 96.0);
          float low = 1.0 - smoothstep(0.1, 0.45, uSunDirection.y);
          float baked = mix(city.g, city.g * 0.12, low);
          cityLit = mix(1.0, mix(baked, 1.0, climb), smoothstep(0.96, 1.0, cover));
        }
      `)
      .replace("void main() {", "vec3 landNormal() { return inverseTransformDirection(normalize(vNormal), viewMatrix); }\nvoid main() {")
      .replace("#include <aomap_fragment>", /* glsl */ `
        reflectedLight.directDiffuse *= cityLit;
        reflectedLight.indirectDiffuse *= cityAo * mix(0.72, 1.0, cityLit);
      `);
  };
  material.customProgramCacheKey = () => "courtyard-land";
  return material;
}

/** 会挡住本院的鸟瞰视线，或离人太近的位置不种树。 */
function blocksView(x: number, z: number, height: number): boolean {
  const [cx, cy, cz] = VIEWPOINTS[0].position;
  const eye = (cy - 4) / (cy - Math.min(height, cy - 5));
  const { halfX, halfZ } = COMPOUND;
  for (let i = 0; i <= 6; i += 1) {
    const t = 1 + ((eye - 1) * i) / 6;
    if (Math.abs(cx + (x - cx) * t) < halfX + 3 && Math.abs(cz + (z - cz) * t) < halfZ + 2) return true;
  }
  if (Math.hypot(x - cx, z - cz) < 26) return true;
  // 公告板近看是平的：大门对面与夹道边不种，免得出现在人的视线里。
  const lane = Math.hypot(Math.max(Math.abs(x) - LANES.side, 0), Math.max(LANES.north - z, 0, z - 50.5));
  return lane < 10 || (Math.abs(x) < 38 && z > 0 && lane < 24);
}

/** 图集里树冠离格子上缘有余量的几株；裁掉这点余量，远处才不会渗进邻格的树根。 */
const IMPOSTOR_CELLS = [0, 2, 3, 4, 5] as const;
const IMPOSTOR_TOP = 0.95;
/** 天井与胡同里的树；近城郊外再补成片的林子。 */
export function placeTrees(yards: readonly Tree[]): Tree[] {
  const rand = seeded(1368);
  const trees = yards.filter(({ x, z, height }) => {
    const r = Math.hypot(x, z);
    return (r < 420 || rand() < 0.55) && !blocksView(x, z, height);
  });
  for (let i = 0; i < 120; i += 1) {
    const angle = rand() * Math.PI * 2, r = 17 + (PAGODA_HILL.radius - 14) * Math.sqrt(rand());
    trees.push({ x: PAGODA_HILL.x + Math.cos(angle) * r, z: PAGODA_HILL.z + Math.sin(angle) * r, height: 7 + rand() * 5 });
  }
  for (let i = 0; i < 9000 && trees.length < 3600; i += 1) {
    const angle = rand() * Math.PI * 2, r = 430 + 760 * Math.pow(rand(), 1.2);
    const [x, z] = [Math.cos(angle) * r, Math.sin(angle) * r];
    if (fbm2(x * 0.009 + 60, z * 0.009, 3) < 0.6 - 0.16 * smoothstep(430, 760, r)) continue;
    trees.push({ x, z, height: 8 + rand() * 7 });
  }
  return trees;
}

export function buildTrees(trees: readonly Tree[], material: THREE.Material, depth: THREE.Material): THREE.Mesh {
  const rand = seeded(1406);
  const plants: number[] = [], looks: number[] = [], hues: number[] = [];
  for (const { x, z, height } of trees) {
    plants.push(x, landHeight(x, z) - height * 0.02, z, height);
    looks.push(1.05 + rand() * 0.45, IMPOSTOR_CELLS[Math.floor(rand() * IMPOSTOR_CELLS.length)], rand() < 0.5 ? -1 : 1, 0.52 + rand() * 0.28);
    const warm = rand() - 0.7;
    hues.push(1 + warm * 0.22, 1, 1 - warm * 0.16);
  }
  const quad = new THREE.PlaneGeometry(0.98, IMPOSTOR_TOP).translate(0, IMPOSTOR_TOP / 2, 0);
  const geometry = new THREE.InstancedBufferGeometry();
  geometry.setIndex(quad.index);
  for (const name of ["position", "normal", "uv"]) geometry.setAttribute(name, quad.getAttribute(name));
  geometry.setAttribute("plant", new THREE.InstancedBufferAttribute(new Float32Array(plants), 4));
  geometry.setAttribute("look", new THREE.InstancedBufferAttribute(new Float32Array(looks), 4));
  geometry.setAttribute("hue", new THREE.InstancedBufferAttribute(new Float32Array(hues), 3));
  geometry.instanceCount = trees.length;
  const mesh = new THREE.Mesh(geometry, material);
  mesh.frustumCulled = false;
  mesh.renderOrder = 2;
  mesh.castShadow = true;
  mesh.customDepthMaterial = depth;
  return mesh;
}

/** 投影时公告板改为正对太阳，落在屋顶与地上的就是整株树的剪影。 */
export function createTreeDepthMaterial(map: THREE.Texture): THREE.MeshDepthMaterial {
  const material = new THREE.MeshDepthMaterial({ map, alphaTest: 0.5, side: THREE.DoubleSide });
  material.onBeforeCompile = (shader) => {
    shader.vertexShader = shader.vertexShader
      .replace("#include <common>", "#include <common>\nattribute vec4 plant;\nattribute vec4 look;")
      .replace("#include <uv_vertex>", /* glsl */ `
        vec2 cell = vec2(mod(look.y, 4.0), floor(look.y / 4.0));
        vMapUv = vec2((cell.x + 0.5 + position.x * look.z * 0.996) / 4.0, 1.0 - (cell.y + 0.998 - position.y * 0.996) / 2.0);
      `)
      .replace("#include <begin_vertex>", /* glsl */ `
        vec2 sunward = normalize(cameraPosition.xz - plant.xz);
        vec3 transformed = plant.xyz + vec3(sunward.y, 0.0, -sunward.x) * position.x * plant.w * look.x + vec3(0.0, position.y * plant.w, 0.0);
      `);
  };
  material.customProgramCacheKey = () => "courtyard-tree-depth";
  return material;
}

/** 西北方的白塔：须弥座、覆钵、相轮与华盖，立在小丘上。 */
export function buildDagoba(): Builder {
  const b = new Builder();
  const white: Rgb = [1.35, 1.33, 1.28];
  b.place(PAGODA_HILL.x, PAGODA_HILL.height - 16, PAGODA_HILL.z, 0.2, () => {
    b.box("brick", 19, 4, 19, 0, 17.6, 0);
    b.box("plaster", 15.6, 3.2, 15.6, 0, 21, 0, white);
    b.lathe("plaster", [[7.2, 22.6], [7.2, 23.6], [6.3, 23.8], [6.6, 25], [7.5, 28], [7.9, 31], [7.6, 33.4], [6.2, 35], [3.2, 35.8]], 0, 0, 0, 28, white);
    b.box("plaster", 4.4, 1.8, 4.4, 0, 36.6, 0, white);
    b.lathe("plaster", [[1.9, 37.4], [1.75, 40], [1.2, 45], [0.9, 47.6]], 0, 0, 0, 16, [0.95, 0.93, 0.88]);
    b.lathe("metal", [[0.4, 47.4], [2.7, 47.5], [2.7, 47.8], [0.7, 48.6], [0.5, 50.2], [0.02, 51.6]], 0, 0, 0, 20);
  });
  return b;
}

