import { DoubleSide, MeshStandardMaterial, Scene, Vector3 } from "three";
import { Batch, sequence, v } from "./batch";
import { groundY } from "./earth";

function snag(bark: Batch, x: number, z: number, height: number, random: ReturnType<typeof sequence>) {
  const wind = random(-0.17, 0.16);
  const tint = random() > 0.5 ? 0x7a6856 : 0x56483c;
  const burn = height < 4;
  function limb(p: Vector3, angle: number, rise: number, size: number, width: number, level: number) {
    const direction = v(Math.cos(angle), rise, Math.sin(angle)).normalize();
    const middle = p.clone().addScaledVector(direction, 0.57 * size);
    direction.y += random(-0.11, 0.82);
    direction.x += random(-0.29, 0.27);
    const end = middle.clone().addScaledVector(direction.normalize(), 0.43 * size);
    bark.rod(p, middle, width, width * 0.6, tint, 4);
    bark.rod(middle, end, width * 0.6, width * 0.18, tint, 4);
    if (level) {
      limb(middle, angle + random(0.49, 1.6), random(-0.3, 1.5), size * 0.58, width * 0.49, level - 1);
      limb(end, angle + random(-1.06, 0.21), random(0.3, 1.4), size * 0.43, width * 0.37, level - 1);
    }
  }
  let p = v(x, groundY(x, z) - 0.25, z);
  const radius = 0.065 + height * 0.021;
  let angle = random() * 6;
  for (let i = 0; i < 7; i++) {
    const width = radius * (1 - i * 0.124);
    const next = p.clone().add(v(wind + random(-0.15, 0.17), 1, random(-0.19, 0.23)).multiplyScalar(height / 7));
    bark.rod(p, next, i ? width : radius * 1.5, width - radius * 0.1, tint, 7, i === 6);
    if (i > 1) {
      angle += random(1.65, 3.22);
      const reach = height * random(0.12, 0.32) * (burn ? 0.56 : 1);
      limb(p, angle, random(0.1, 1.32), reach, width * 0.72, burn ? 0 : 2);
    }
    p = next;
  }
}

function gravel(stone: Batch, x: number, z: number, size: number, random: ReturnType<typeof sequence>) {
  const y = groundY(x, z) - size * 0.08;
  const height = random(0.32, 0.82);
  const tint = random() > 0.67 ? 0xd2be9c : 0x84705b;
  const top = stone.vertex(v(x + size * 0.16, y + size * height, z), 0.5, 0.5, tint);
  for (let i = 0; i < 5; i++) {
    const theta = -i / 5 * Math.PI * 2;
    const dx = Math.cos(theta) * size * random(0.7, 1.41);
    const dz = Math.sin(theta) * size * random(0.48, 1.14);
    const j = stone.vertex(v(x + dx, y - size * 0.23, z + dz), 0.5 + dx, 0.5 + dz, tint, 0.36);
    if (i) stone.tri(top, j - 1, j);
  }
  stone.tri(top, top + 5, top + 1);
}

function tuft(grass: Batch, x: number, z: number, size: number, random: ReturnType<typeof sequence>) {
  const y = groundY(x, z);
  if (y < -z * 0.008 - 0.05) return;
  const colors = [0xc4a565, 0xa88146, 0x908455, 0x84653f, 0x645740];
  const color = colors[Math.floor(random(0, colors.length))];
  for (let i = 0; i < 8; i++) {
    const theta = random(0, Math.PI * 2);
    const dx = Math.cos(theta);
    const dz = Math.sin(theta);
    const height = random(0.52, 1.21) * size;
    const width = Math.max(0.009, size * 0.055);
    const a = v(x + dx * size * 0.13, y - 0.038, z + dz * size * 0.13);
    const offset = v(-dz * width, 0, dx * width);
    const tip = a.clone().add(v(dx * 0.75, 1.03, dz * 0.75).multiplyScalar(height));
    const j = grass.vertex(a.clone().sub(offset), 0, 0, color, 0.23);
    grass.vertex(a.add(offset), 1, 0, color, 0.23);
    grass.vertex(tip, 0.5, 1, color, random(0.65, 1.27));
    grass.tri(j, j + 1, j + 2);
  }
}

export function desolation(stone: Batch, bark: Batch, grass: Batch) {
  const random = sequence(1980);
  for (const [x, z, h] of [[-7.8, -10.5, 4.3], [11.2, -14.4, 8.2], [-9.9, -16.9, 7.4], [13.4, -22.4, 5.9]]) {
    snag(bark, x, z, h, random);
  }
  for (let i = 0; i < 42; i++) {
    const d = random(18, 82);
    const x = d > 59 ? random(-53, 53) : (d * 0.49 + random(3.6, 13)) * (i % 2 ? 1 : -1);
    snag(bark, x, -d, random(1.9, 9.2), random);
  }
  for (let i = 0; i < 1850; i++) {
    const d = random(2.05, 36);
    const x = random(-1, 1) * (d + 3);
    const edge = Math.abs(x) > d * 0.48 + 1.3;
    const size = random(0.038, edge ? 0.57 : 0.157);
    gravel(stone, x, -d, size, random);
  }
  for (let i = 0; i < 520; i++) {
    const d = random(2.22, 35);
    const x = random(-1, 1) * (d + 4);
    const edge = Math.abs(x) > d * 0.49 + 1;
    const size = random(0.11, edge ? 0.74 : 0.33);
    for (let j = 0; j < 5; j++) tuft(grass, x + random(-0.4, 0.4), -d + random(-0.38, 0.38), size, random);
  }
}

export function addStubble(scene: Scene, grass: Batch) {
  const material = new MeshStandardMaterial({ vertexColors: true, side: DoubleSide, roughness: 1 });
  const wind = { value: 0 };
  material.onBeforeCompile = shader => {
    shader.uniforms.fieldWind = wind;
    shader.vertexShader = "uniform float fieldWind;\n" +
      shader.vertexShader.replace("#include <begin_vertex>", `
        #include <begin_vertex>
        float gust = sin(position.x * .7 + position.z * .3 - fieldWind * 2.);
        transformed.x += uv.y * (.028 * gust + .009 * sin(position.z * 3.3 - fieldWind * 5.1));
      `);
  };
  grass.add(scene, "Stubble", material, false);
  return (time: number) => { wind.value = time; };
}
