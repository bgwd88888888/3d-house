import { Color, Float32BufferAttribute } from "three";
import { randomSource, type XYZ } from "./geometry";
import { loft } from "./sculpt";

const beds = ["#a5412c", "#dc703e", "#e4894d", "#b64a2c", "#d45e32", "#ef995b"];

// Each bed shares its rim with the next one. Undercut shadows, tilted
// fractures and broken caps carry across the entire silhouette.
export function butte(radius: number, height: number) {
  const random = randomSource(Math.round(height * 12971));
  const count = radius < 12 ? 14 : 11;
  const tiers = 3 + Math.floor(random() * 3);
  const crown = .21 + random() * .41;
  const lean = (random() - .5) * .35;
  const tilt = (random() - .5) * .59;
  const phase = random() * Math.PI * 2;
  const ribs = Array.from({ length: count }, (_, j) => {
    const a = j * 2 * Math.PI / count;
    const x = Math.cos(a), z = Math.sin(a);
    const fracture = Math.max(0, Math.cos(3*a + phase)) ** 5;
    const scale = (.85 + random() * .13 - fracture * .21) / (x**4 + z**4) ** .25;
    return { x: x * scale, z: z * scale, chip: random() ** 3, fracture };
  });
  const rings: XYZ[][] = [], colors: number[] = [];
  function addRing(t: number, width: number, tint: string, light: number) {
    const color = new Color(tint).multiplyScalar(light);
    const exposed = Math.max(0, t - .65) * 2.8;
    rings.push(ribs.map(({ x, z, chip, fracture }, j): XYZ => {
      const crack = .064 * Math.sin(j * 2.5 + t * 11 + phase);
      const r = width * (1 + crack - .37 * chip * exposed);
      const dx = t * lean + .047 * Math.sin(t * 8 + phase);
      const dz = t * .14 * Math.cos(phase + t * 3);
      const slope = tilt * x + .071 * z + .057 * Math.sin(j * 3 + phase) - chip * exposed * .25;
      const shade = 1 - .32 * fracture;
      colors.push(color.r * shade, color.g * shade, color.b * shade);
      return [radius * (r*x + dx), height * t + radius * slope, radius * (r*z*.86 + dz)];
    }));
  }
  addRing(-.17, 1.03, "#853627", .81);
  addRing(.16, .96, "#c25431", .94);
  let previous = .16;
  for (let k = 1; k <= tiers; k++) {
    const last = k === tiers;
    const t = last ? 1 : .16 + .84 * (k + (random() - .5) * .51) / tiers;
    const width = .95 + (crown - .95) * (k / tiers);
    const rim = width * (last ? 1.26 : 1 + random() * .16);
    const tint = beds[Math.floor(random() * beds.length)];
    const depth = Math.min(.105, (t-previous) * (.28 + random() * .22));
    addRing(t - depth, width * (.72 + random() * .14), "#a34027", .77);
    addRing(t - depth * .76, rim, tint, .97);
    addRing(t - depth * .23, rim * .98, last ? "#ffbc75" : tint, 1.07);
    addRing(t, width * .84, last ? "#ffcb89" : "#e88a51", 1);
    previous = t;
  }
  const shape = loft(rings);
  const { uv, position } = shape.attributes;
  const sides = rings.length * count;
  for (let i = 0; i < sides; i++) uv.setY(i, .08 + ((Math.floor(i / count) + 1) % 4) * .27);
  for (let i = sides; i < uv.count; i++) {
    uv.setXY(i, .5 + position.getX(i) * .43 / radius, .5 + position.getZ(i) * .43 / radius);
  }
  colors.push(...colors.slice(0, count * 3), ...colors.slice(-count * 3));
  shape.computeVertexNormals();
  return { shape, colors: new Float32BufferAttribute(colors,3), plateau: crown > .35 && Math.abs(tilt) < .22 };
}
