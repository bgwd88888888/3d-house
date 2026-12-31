import { Color, Float32BufferAttribute, IcosahedronGeometry } from "three";
import type { XYZ } from "./geometry";
import type { Scenery } from "./scenery";
import { loft } from "./sculpt";

const blossom = new IcosahedronGeometry();
const greens = ["#389960", "#347866", "#6fab46", "#358b64"];
type Rib = [x: number, y: number, radius: number, tilt: number];

function stem(rows: Rib[], green: string) {
  const colors: number[] = [];
  const base = new Color(green);
  const shape = loft(rows.map(([x, y, r, tilt], k) =>
    Array.from({ length: 12 }, (_, i): XYZ => {
      const a = Math.PI * i / 6;
      const ridge = i % 2 === 0;
      const radius = ridge ? r : r * .79;
      const u = radius * Math.cos(a);
      const shade = (ridge ? 1.28 : .59) * (.68 + .46 * k / rows.length);
      colors.push(base.r * shade, base.g * shade, base.b * shade);
      return [x + u * Math.cos(tilt), y - u * Math.sin(tilt), Math.sin(a) * radius];
    })));
  colors.push(...colors.slice(0,36),...colors.slice(-36));
  return { shape, colors: new Float32BufferAttribute(colors,3) };
}

// Curved elbows grow from different heights. Each crown tapers to a
// rounded tip with occasional clusters of red fruit along its sunny rim.
export function saguaro({ parts, random }: Scenery) {
  const h = 4.1 + random() * 3.5;
  const green = greens[Math.floor(random() * greens.length)];
  const r = .32 + random() * .19;
  const lean = (random() - .5) * .56;
  const main = stem([[0,-.6,r*.8,0], [0,h*.25,r,0], [lean*.65,h*.72,r*.94,0],
    [lean,h,r*.81,0], [lean,h+.26,r*.57,0], [lean,h+.38,r*.13,0]], green);
  parts.add(main.shape, main.colors);
  const side = random() < .5 ? -1 : 1;
  const arms = random() < .34 ? 1 : 2;
  for (let j = 0; j < arms; j++) {
    const s = j ? -side : side;
    const y = h * (.29 + random() * .24 + .11 * j);
    const x = s * (.92 + random() * .92);
    const tip = y + 1.26 + random() * h * .29;
    const w = r * (.57 + random() * .25);
    const angle = (.45 - random()) * .84;
    const arm = stem([[0,y,w,s*1.43], [x*.51,y+.08,w,s*1.24], [x*.85,y+.29,w,s*.77],
      [x,y+.71,w,0], [x,tip,w*.97,0], [x,tip+.21,w*.72,0], [x,tip+.32,w*.12,0]], green);
    parts.add(arm.shape,arm.colors,undefined,undefined,[0,angle,0]);
    if (random() < .67) {
      for (let k = 0; k < 3; k++) {
        parts.add(blossom, k === 1 ? "#ff9057" : "#f13d45",
          [x*Math.cos(angle) + (k-1)*.14,tip+.32,-x*Math.sin(angle)], [.11,.2,.11], [0,0,(1-k)*.61]);
      }
    }
  }
}
