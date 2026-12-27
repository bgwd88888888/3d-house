import type { MeshStandardMaterial, Texture } from "three";
import { Batch, sequence, v } from "./batch";

export function distressedLinen(linen: MeshStandardMaterial, soil: Texture | null) {
  linen.roughness = 0.96;
  linen.onBeforeCompile = shader => {
    shader.uniforms.soilPattern = { value: soil };
    shader.fragmentShader = "uniform sampler2D soilPattern;\n" +
      shader.fragmentShader.replace("#include <color_fragment>", `
        #include <color_fragment>
        vec3 stains = texture2D(soilPattern, vMapUv * .147).rgb;
        vec3 grit = texture2D(soilPattern, vMapUv * .58).rgb;
        float buildup = 1. - smoothstep(.048,.19,stains.r + grit.g * .43);
        diffuseColor.rgb *= .77 + 2.25 * grit.r;
        diffuseColor.rgb = mix(diffuseColor.rgb, grit * vec3(.67,.69,.72), buildup * .56);
      `);
  };
  return linen;
}

function rounded(t: number, power: number) {
  return Math.sign(t) * Math.pow(Math.abs(t), power);
}

function sandbag(cloth: Batch, x: number, y: number, z: number, random: ReturnType<typeof sequence>) {
  const yaw = random(-0.1, 0.1);
  const roll = random(-0.05, 0.05);
  const half = random(0.41, 0.46);
  const height = random(0.119, 0.135);
  const width = random(0.214, 0.244);
  const shade = random(0.8, 1.11);
  const tint = random() < 0.5 ? 0xebbd88 : 0xd2b985;
  const phase = random(0, Math.PI * 2);
  const stitches = [];
  const close = Math.abs(x) < 6;
  const near = close && y > 0.79;
  const sides = near ? 22 : close ? 14 : 8;
  const edge = near ? [-1, -.98, -.94, -.9, -.84, -.78, -.72, -.64, -.53, -.44, -.37, -.27, -.16, -.08,
    0, .09, .18, .26, .37, .49, .58, .66, .73, .81, .89, .94, .97, 1]
    : close ? [-1, -0.97, -0.9, -0.8, -0.64, -0.42, -0.22, 0, 0.28, 0.5, 0.72, 0.86, 0.95, 1]
    : [-1, -0.92, -0.6, 0, 0.6, 0.92, 1];
  for (let k = 0; k < edge.length; k++) {
    const t = edge[k];
    const squeeze = Math.pow(1 - t ** 6, 0.45);
    const seam = 0.012 * Math.cos(phase + 5 * t);
    for (let j = 0; j <= sides; j++) {
      const a = j / sides * Math.PI * 2;
      const fold = Math.sin(t * 14 + Math.sin(a * 2 + phase) * 2.3 + phase);
      const crease = Math.max(0, fold) ** 5;
      const pinch = Math.cos(a * 6 + t * 3 + phase) * t ** 4;
      const wrinkle = (0.006 * fold - 0.014 * crease + pinch * 0.021 + 0.005 * Math.sin(a * 3 + t * 25)) * squeeze;
      const vertical = rounded(Math.sin(a), 0.7);
      const front = rounded(Math.cos(a), 0.66);
      const dx = t * half * (1 - 0.045 * Math.sin(a * 2) * squeeze);
      const dy = vertical * (height * squeeze + wrinkle) + seam + roll * t * half;
      const dz = front * (width * (0.7 + 0.3 * squeeze) + wrinkle * 1.28);
      const point = v(x + dx + dz * yaw, y + dy, z + dz - dx * yaw);
      const contact = (0.58 + 0.42 * squeeze) * (0.71 + vertical * 0.29);
      const ao = contact * (1 - 0.37 * crease + 0.21 * pinch);
      const i = cloth.vertex(point, phase + t * 0.46, j / sides + phase * 0.3, tint, shade * ao);
      if (k && j) cloth.face(i - sides - 2, i - 1, i, i - sides - 1);
      if (!j && close) stitches.push(point);
    }
  }
  for (let i = 1; i < stitches.length; i++) {
    cloth.rod(stitches[i - 1], stitches[i], 0.005, 0.005, 0xc89159, 4);
  }
}

function chest(wood: Batch, steel: Batch, x: number, y: number, z: number) {
  const plank = (h: number, offset: number, depth: number, dy: number) =>
    wood.beam(v(x - 0.4, y + h, z + offset), v(x + 0.4, y + h, z + offset), dy, depth, 0xadac7d);
  plank(0.18, 0, 0.44, 0.36);
  plank(0.39, 0, 0.46, 0.048);
  for (const sign of [-1, 1]) {
    plank(0.11, 0.222 * sign, 0.023, 0.08);
    const end = x + sign * 0.292;
    steel.beam(v(end, y + 0.42, z - 0.22), v(end, y + 0.42, z + 0.22), 0.015, 0.04, 0x463b30);
    steel.beam(v(end, y + 0.05, z + 0.24), v(end, y + 0.417, z + 0.24), 0.04, 0.015, 0x39352c);
    steel.beam(v(end, y + 0.26, z + 0.25), v(end, y + 0.34, z + 0.25), 0.064, 0.025, 0x9a8057);
  }
}

export function parapet(cloth: Batch, wood: Batch, steel: Batch) {
  const random = sequence(76308);
  for (let i = -13; i <= 13; i++) {
    for (let row = 0; row < 3; row++) {
      const x = i * 0.796 + (row % 2) * 0.398;
      const y = 0.48 + row * 0.192 + random(-0.026, 0.023) + 0.027 * Math.sin(x * 2.5);
      sandbag(cloth, x, y, -1.58 + random(-0.07, 0.07), random);
    }
  }
  for (let i = -8; i <= 8; i++) {
    const x = i * 1.34;
    for (let row = 0; row < 5; row++) {
      const y = row * 0.16 - 0.29;
      wood.beam(v(x - 0.66, y, -1.39), v(x + 0.66, y, -1.39), 0.154, 0.128, 0xb7a288);
    }
    wood.rod(v(x + 0.68, -0.5, -1.26), v(x + 0.64, random(0.45, 0.73), -1.29), 0.092, 0.082, 0xbcb4a0, 9, true);
  }
  for (let i = -39; i < 39; i++) {
    const x = i * 0.274;
    wood.beam(v(x, -0.32, 1.2), v(x, -0.32, -1.4), 0.07, 0.26, 0x978474, random(-0.05, 0.05));
  }
  for (const sign of [-1, 1]) {
    for (let i = 0; i < 4; i++) {
      const z = -0.32 - i * 0.27;
      wood.beam(v(sign * 3.37, -0.23, z), v(sign * 10, -0.23, z), 0.12, 0.26, 0xb49985);
    }
    for (const x of [4.61, 6.03, 7.45]) {
      chest(wood, steel, x * sign, -0.17, -0.93);
      if (x !== 6.03) chest(wood, steel, x * sign, 0.26, -0.91);
    }
    for (let j = 0; j < 10; j++) {
      const y = j * 0.18 - 0.21;
      wood.beam(v(sign * 10.1, y, 1.4), v(sign * 10.1, y, -1.65), 0.18, 0.16, 0x977f68);
    }
  }
}
