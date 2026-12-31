import { ClampToEdgeWrapping, Color, DoubleSide, MeshBasicMaterial, Texture } from "three";
import { randomSource } from "./geometry";
import { quad, type Scenery } from "./scenery";
import { surfaceMap } from "./surfaceMap";
import { nightRace } from "./themes";

// Each strip ends just inside the waistline. Leave the transparent space
// above the flags so the neighbouring row stays out of the mip levels.
const groups = [[5, 315], [335, 657], [674, 1003]].map(([top, bottom]) => {
  const face = quad.clone();
  const { uv } = face.attributes;
  for (let i = 0; i < uv.count; i++) {
    uv.setY(i, 1 - (uv.getY(i) ? top : bottom) / 1024);
  }
  return face;
});

export function spectators({ parts, id }: Scenery) {
  // A transparent placeholder keeps the stands visible during the first load.
  const map = surfaceMap("spectators", new Texture(new ImageData(1, 1)));
  map.wrapS = map.wrapT = ClampToEdgeWrapping;
  map.anisotropy = 4;
  const material = new MeshBasicMaterial({ map, alphaTest: .4, side: DoubleSide, vertexColors: true });
  const light = new Color(nightRace(id) ? "#c3cbfa" : "#fffaff");
  const random = randomSource(174);

  return (x: number, y: number, tier: number, section: number) => {
    const shade = light.clone().multiplyScalar(1 - tier * .095);
    let start = -14;
    for (let i = 0; i < 4; i++) {
      const index = (section + tier + (section % 2 ? 3 - i : i)) % groups.length;
      const end = i === 3 ? 14 : (i - 1) * 7 + random() - .5;
      const h = 1.5 + .18 * random();
      const facing = random() < .5 ? Math.PI / 2 : -Math.PI / 2;
      parts.add(groups[index], shade, [x, y + .23 + h / 2, (start + end) / 2],
        [end - start + .02, h, 1], [0, facing, 0], material);
      start = end;
    }
  };
}
